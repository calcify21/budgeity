import admin from "firebase-admin";
import crypto from "crypto";
import { initFirebaseAdmin } from "./controller.js";
import {
  DEFAULT_AI_CONFIG,
  ALLOWED_KEY_ENVS,
  getKeyEnvStatus,
  getLiveAiConfig,
  normalizeAiConfig,
  setCachedAiConfig,
  fetchProviderModels,
  testSingleModel,
} from "../config/fallbackMatrix.js";

function sendJson(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(data));
}

function findDuplicateTransactionIds(transactions = []) {
  if (!Array.isArray(transactions)) return [];
  const counts = {};
  for (const t of transactions) {
    const id = t?.id || "(missing)";
    counts[id] = (counts[id] || 0) + 1;
  }
  return Object.entries(counts)
    .filter(([, c]) => c > 1)
    .map(([id, count]) => ({ id, count }));
}

function isValidDocPath(docPath) {
  if (!docPath || typeof docPath !== "string") return false;
  const parts = docPath.split("/").filter(Boolean);
  // Firestore document paths always have an even number of segments >= 2
  return parts.length >= 2 && parts.length % 2 === 0 && !parts.some((p) => p.includes(".."));
}

async function verifyAdmin(req) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;
  if (!token) {
    const err = new Error("Missing Authorization Bearer token");
    err.status = 401;
    throw err;
  }

  const db = initFirebaseAdmin();
  const decoded = await admin.auth().verifyIdToken(token);
  const uid = decoded.uid;

  const userDoc = await db.collection("users").doc(uid).get();
  const role = userDoc.exists ? userDoc.data()?._meta?.role : null;
  if (role !== "admin") {
    const err = new Error("Forbidden: Admin access required");
    err.status = 403;
    throw err;
  }

  return { uid, email: decoded.email || "", db };
}

export async function handleAdminRequest(req, res, readJsonBody) {
  const urlObj = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const pathname = urlObj.pathname;

  try {
    const { uid: adminUid, db } = await verifyAdmin(req);

    // ─── AI Config ───────────────────────────────────────────────
    if (pathname === "/api/admin/ai-config" && req.method === "GET") {
      const config = await getLiveAiConfig(db);
      return sendJson(res, 200, {
        config,
        defaults: DEFAULT_AI_CONFIG,
        keyStatus: getKeyEnvStatus(),
        allowedKeyEnvs: ALLOWED_KEY_ENVS,
      });
    }

    if (pathname === "/api/admin/ai-config" && req.method === "PUT") {
      const body = await readJsonBody(req);
      const normalized = normalizeAiConfig(body?.config || body);
      await db
        .collection("systemConfig")
        .doc("ai")
        .set(
          {
            ...normalized,
            updatedAt: new Date().toISOString(),
            updatedBy: adminUid,
          },
          { merge: false },
        );
      setCachedAiConfig(normalized);
      return sendJson(res, 200, { ok: true, config: normalized });
    }

    if (pathname === "/api/admin/ai-config/reset" && req.method === "POST") {
      const normalized = normalizeAiConfig(DEFAULT_AI_CONFIG);
      await db.collection("systemConfig").doc("ai").set({
        ...normalized,
        updatedAt: new Date().toISOString(),
        updatedBy: adminUid,
      });
      setCachedAiConfig(normalized);
      return sendJson(res, 200, { ok: true, config: normalized });
    }

    if (pathname === "/api/admin/providers/models" && req.method === "GET") {
      const models = await fetchProviderModels();
      return sendJson(res, 200, models);
    }

    if (pathname === "/api/admin/ai-test" && req.method === "POST") {
      const body = await readJsonBody(req);
      const cfg = body?.modelConfig;
      if (!cfg?.provider || !cfg?.model) {
        return sendJson(res, 400, { error: "Missing provider or model" });
      }
      const prompt = String(body?.prompt || "Reply with exactly: Budgeity OK").slice(0, 1000);
      const result = await testSingleModel(cfg, prompt, {
        timeoutMs: Number(body?.timeoutMs) || 18000,
      });
      return sendJson(res, 200, result);
    }

    // ─── Auth Users ──────────────────────────────────────────────
    if (pathname === "/api/admin/auth/users" && req.method === "GET") {
      const listed = await admin.auth().listUsers(200);
      const rolesSnap = await db.collection("users").get();
      const roleMap = {};
      rolesSnap.forEach((doc) => {
        const d = doc.data();
        roleMap[doc.id] = {
          role: d?._meta?.role || "user",
          txCount: Array.isArray(d?.transactions) ? d.transactions.length : 0,
          walletCount: Array.isArray(d?.wallets) ? d.wallets.length : 0,
          currency: d?.currency || null,
          duplicateTxIds: findDuplicateTransactionIds(d?.transactions),
        };
      });

      const users = listed.users.map((u) => ({
        uid: u.uid,
        email: u.email || "",
        displayName: u.displayName || "",
        photoURL: u.photoURL || "",
        emailVerified: Boolean(u.emailVerified),
        disabled: Boolean(u.disabled),
        providers: (u.providerData || []).map((p) => p.providerId),
        createdAt: u.metadata?.creationTime || null,
        lastSignInAt: u.metadata?.lastSignInTime || null,
        role: roleMap[u.uid]?.role || "user",
        txCount: roleMap[u.uid]?.txCount ?? 0,
        walletCount: roleMap[u.uid]?.walletCount ?? 0,
        currency: roleMap[u.uid]?.currency || null,
        duplicateTxIds: roleMap[u.uid]?.duplicateTxIds || [],
      }));
      return sendJson(res, 200, { users });
    }

    const userMatch = pathname.match(/^\/api\/admin\/auth\/users\/([^/]+)$/);
    if (userMatch && req.method === "PATCH") {
      const targetUid = decodeURIComponent(userMatch[1]);
      const body = await readJsonBody(req);

      if (typeof body?.disabled === "boolean") {
        if (targetUid === adminUid && body.disabled) {
          return sendJson(res, 400, { error: "You cannot disable your own admin account." });
        }
        await admin.auth().updateUser(targetUid, { disabled: body.disabled });
      }

      if (body?.role === "admin" || body?.role === "user") {
        if (targetUid === adminUid && body.role !== "admin") {
          return sendJson(res, 400, { error: "You cannot remove your own admin role." });
        }
        await db
          .collection("users")
          .doc(targetUid)
          .set({ _meta: { role: body.role } }, { merge: true });
      }

      return sendJson(res, 200, { ok: true, uid: targetUid });
    }

    // ─── Firestore Database Explorer ─────────────────────────────
    if (pathname === "/api/admin/db/collections" && req.method === "GET") {
      const cols = await db.listCollections();
      const summary = await Promise.all(
        cols.map(async (c) => {
          try {
            const countSnap = await c.count().get();
            return { id: c.id, count: countSnap.data().count };
          } catch {
            const snap = await c.limit(200).get();
            return { id: c.id, count: snap.size };
          }
        }),
      );
      return sendJson(res, 200, { collections: summary });
    }

    if (pathname === "/api/admin/db/collection" && req.method === "GET") {
      const name = urlObj.searchParams.get("name") || "";
      if (!name || name.includes("..")) {
        return sendJson(res, 400, { error: "Invalid collection name" });
      }
      const snap = await db.collection(name).limit(100).get();
      const docs = snap.docs.map((doc) => {
        const d = doc.data() || {};
        const dups = findDuplicateTransactionIds(d.transactions);
        return {
          id: doc.id,
          path: doc.ref.path,
          keys: Object.keys(d),
          preview:
            d?._meta?.email ||
            d?.name ||
            d?.email ||
            d?.subject ||
            d?.message ||
            d?.invitedEmail ||
            d?.source ||
            "",
          role: d?._meta?.role || null,
          txCount: Array.isArray(d?.transactions) ? d.transactions.length : null,
          duplicateTxIds: dups,
          updatedAt: d?._meta?.lastUpdated || d?.updatedAt || d?.createdAt || null,
        };
      });
      return sendJson(res, 200, { collection: name, docs });
    }

    if (pathname === "/api/admin/db/doc" && req.method === "GET") {
      const docPath = urlObj.searchParams.get("path") || "";
      if (!isValidDocPath(docPath)) {
        return sendJson(res, 400, { error: "Invalid document path" });
      }
      const ref = db.doc(docPath);
      const snap = await ref.get();
      if (!snap.exists) {
        return sendJson(res, 404, { error: "Document not found" });
      }
      const subcols = await ref.listCollections();
      return sendJson(res, 200, {
        path: docPath,
        id: snap.id,
        data: snap.data(),
        subcollections: subcols.map((s) => s.id),
      });
    }

    if (pathname === "/api/admin/db/doc" && req.method === "PUT") {
      const body = await readJsonBody(req);
      const docPath = body?.path;
      if (!isValidDocPath(docPath) || !body?.data || typeof body.data !== "object") {
        return sendJson(res, 400, { error: "Invalid path or JSON data" });
      }
      await db.doc(docPath).set(body.data, { merge: false });
      return sendJson(res, 200, { ok: true, path: docPath });
    }

    if (pathname === "/api/admin/db/doc" && req.method === "DELETE") {
      const docPath = urlObj.searchParams.get("path") || "";
      if (!isValidDocPath(docPath)) {
        return sendJson(res, 400, { error: "Invalid document path" });
      }
      if (docPath === "systemConfig/ai") {
        return sendJson(res, 400, { error: "Use Reset Defaults instead of deleting systemConfig/ai." });
      }
      await db.doc(docPath).delete();
      return sendJson(res, 200, { ok: true, path: docPath });
    }

    // ─── Health Check: Fix Duplicate Transaction IDs ─────────────
    if (pathname === "/api/admin/health/fix-duplicate-ids" && req.method === "POST") {
      const fixedDocs = [];
      const usersSnap = await db.collection("users").get();
      for (const doc of usersSnap.docs) {
        const d = doc.data() || {};
        if (!Array.isArray(d.transactions)) continue;
        const seen = new Set();
        let count = 0;
        const nextTxs = d.transactions.map((t) => {
          if (!t?.id || seen.has(t.id)) {
            count++;
            const newId = crypto.randomUUID();
            seen.add(newId);
            return { ...t, id: newId };
          }
          seen.add(t.id);
          return t;
        });
        if (count > 0) {
          await doc.ref.update({ transactions: nextTxs });
          fixedDocs.push({ path: doc.ref.path, fixed: count });
        }
      }

      const householdsSnap = await db.collection("households").get();
      for (const hh of householdsSnap.docs) {
        const finRef = hh.ref.collection("data").doc("finance");
        const finSnap = await finRef.get();
        if (!finSnap.exists) continue;
        const d = finSnap.data() || {};
        if (!Array.isArray(d.transactions)) continue;
        const seen = new Set();
        let count = 0;
        const nextTxs = d.transactions.map((t) => {
          if (!t?.id || seen.has(t.id)) {
            count++;
            const newId = crypto.randomUUID();
            seen.add(newId);
            return { ...t, id: newId };
          }
          seen.add(t.id);
          return t;
        });
        if (count > 0) {
          await finRef.update({ transactions: nextTxs });
          fixedDocs.push({ path: finRef.path, fixed: count });
        }
      }

      return sendJson(res, 200, { ok: true, fixedDocs });
    }

    return sendJson(res, 404, { error: "Admin endpoint not found" });
  } catch (err) {
    const status = err.status || (err.code?.startsWith?.("auth/") ? 401 : 500);
    return sendJson(res, status, { error: err.message || "Admin request failed" });
  }
}
