import http from "http";
import fs from "fs";
import path from "path";
import admin from "firebase-admin";
import {
  executeChatWorkflow,
  executeConfirmedDelete,
  initFirebaseAdmin,
} from "./engines/controller.js";
import { handleAdminRequest } from "./engines/adminRoutes.js";
import { getLiveAiConfig } from "./config/fallbackMatrix.js";

// Dependency-free .env loader
try {
  const loadEnv = (filePath) => {
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, "utf8");
      content.split("\n").forEach((line) => {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#")) return;
        const index = trimmed.indexOf("=");
        if (index !== -1) {
          const key = trimmed.slice(0, index).trim();
          let val = trimmed.slice(index + 1).trim();
          if (val.startsWith('"') && val.endsWith('"')) val = val.slice(1, -1);
          if (val.startsWith("'") && val.endsWith("'")) val = val.slice(1, -1);
          process.env[key] = val;
        }
      });
    }
  };
  loadEnv(path.resolve(process.cwd(), ".env"));
  loadEnv(path.resolve(process.cwd(), ".env.local"));
  loadEnv(path.resolve(process.cwd(), ".env.development.local"));
} catch (e) {
  console.warn("[API Server] Env loader warning:", e.message);
}

const PORT = process.env.PORT || 5001;

const EXTRA_ORIGINS = (process.env.ALLOWED_ORIGINS || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

const STATIC_ALLOWED_ORIGINS = new Set([
  "https://budgeity.web.app",
  "https://budgeity.firebaseapp.com",
  ...EXTRA_ORIGINS,
]);

function isOriginAllowed(origin) {
  if (!origin) return true; // server-to-server / curl / keep-alive
  if (STATIC_ALLOWED_ORIGINS.has(origin)) return true;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return true;
  if (/^https:\/\/([a-z0-9-]+\.)*hostingersite\.com$/i.test(origin)) return true;
  if (process.env.HOSTINGER_ORIGIN && origin === process.env.HOSTINGER_ORIGIN) {
    return true;
  }
  return false;
}

function setCorsHeaders(req, res) {
  const origin = req.headers.origin;
  if (origin && isOriginAllowed(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Methods", "POST, GET, PUT, PATCH, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 5 * 1024 * 1024) {
        reject(new Error("Payload too large"));
        req.destroy();
      }
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(body || "{}"));
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

async function verifyAuthToken(req, fallbackUid) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : null;

  const isEmulator = process.env.VITE_USE_FIREBASE_EMULATOR === "true";
  const hasServiceAccount = Boolean(process.env.FIREBASE_SERVICE_ACCOUNT);

  if (token && (hasServiceAccount || isEmulator)) {
    initFirebaseAdmin();
    const decoded = await admin.auth().verifyIdToken(token);
    return decoded.uid;
  }

  // If service account is configured in production, require a valid Firebase ID token
  if (hasServiceAccount && !isEmulator) {
    throw new Error("UNAUTHORIZED: Missing or invalid Authorization Bearer token");
  }

  // Local dev fallback without service account
  return fallbackUid || null;
}

const server = http.createServer(async (req, res) => {
  setCorsHeaders(req, res);

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  const origin = req.headers.origin;
  if (origin && !isOriginAllowed(origin)) {
    res.writeHead(403, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Origin not allowed" }));
    return;
  }

  if (req.url?.startsWith("/api/admin/")) {
    await handleAdminRequest(req, res, readJsonBody);
    return;
  }

  if (req.url === "/api/chat/stream" && req.method === "POST") {
    try {
      const { prompt, userContext, options = {} } = await readJsonBody(req);
      if (!prompt || !userContext) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "Missing prompt or userContext" }));
        return;
      }

      const verifiedUid = await verifyAuthToken(req, userContext.uid);
      await getLiveAiConfig(initFirebaseAdmin());

      res.writeHead(200, {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      });

      const sendEvent = (event, data) => {
        if (res.writableEnded) return;
        res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
      };

      // Flush initial comment so proxies open the stream immediately
      res.write(": connected\n\n");

      const result = await executeChatWorkflow(prompt, userContext, {
        ...options,
        verifiedUid,
        onStep: (payload) => sendEvent("step", payload),
      });

      sendEvent("result", result);
      res.end();
    } catch (err) {
      const isUnauth = String(err.message).startsWith("UNAUTHORIZED:");
      console.error("[API Server] Stream chat error:", err.message);
      if (!res.headersSent) {
        res.writeHead(isUnauth ? 401 : 500, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: err.message }));
      } else if (!res.writableEnded) {
        res.write(`event: error\ndata: ${JSON.stringify({ error: err.message })}\n\n`);
        res.end();
      }
    }
  } else if (req.url === "/api/chat" && req.method === "POST") {
    try {
      const { prompt, userContext, options = {} } = await readJsonBody(req);
      if (!prompt || !userContext) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "Missing prompt or userContext" }));
        return;
      }

      const verifiedUid = await verifyAuthToken(req, userContext.uid);
      await getLiveAiConfig(initFirebaseAdmin());
      const result = await executeChatWorkflow(prompt, userContext, {
        ...options,
        verifiedUid,
      });
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify(result));
    } catch (err) {
      const status = String(err.message).startsWith("UNAUTHORIZED:") ? 401 : 500;
      console.error("[API Server] Chat execution error:", err.message);
      res.writeHead(status, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: err.message }));
    }
  } else if (req.url === "/api/delete" && req.method === "POST") {
    try {
      const { transactionId, transactionIds, userContext, options = {} } =
        await readJsonBody(req);
      const target = transactionIds || transactionId;
      if (!target || !userContext) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(
          JSON.stringify({ error: "Missing transactionId(s) or userContext" }),
        );
        return;
      }

      const verifiedUid = await verifyAuthToken(req, userContext.uid);
      const result = await executeConfirmedDelete(target, userContext, {
        ...options,
        verifiedUid,
      });
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify(result));
    } catch (err) {
      const status = String(err.message).startsWith("UNAUTHORIZED:") ? 401 : 500;
      console.error("[API Server] Delete execution error:", err.message);
      res.writeHead(status, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: err.message }));
    }
  } else if (req.url === "/ping" && req.method === "GET") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ status: "ok", ts: Date.now() }));
  } else {
    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Not Found" }));
  }
});

server.listen(PORT, () => {
  console.log(`[API Server] Budgeity AI Backend Server running on port ${PORT}`);
});
