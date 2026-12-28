import fs from "fs";
import path from "path";

// Parse and load environment variables from the workspace root .env if not already present
function loadEnv() {
  try {
    const envPath = path.resolve(process.cwd(), ".env");
    if (fs.existsSync(envPath)) {
      const content = fs.readFileSync(envPath, "utf-8");
      content.split(/\r?\n/).forEach((line) => {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#")) return;
        const match = trimmed.match(/^([^=]+)=(.*)$/);
        if (match) {
          const key = match[1].trim();
          let val = match[2].trim();
          // Remove quotes if present
          if (
            (val.startsWith('"') && val.endsWith('"')) ||
            (val.startsWith("'") && val.endsWith("'"))
          ) {
            val = val.substring(1, val.length - 1);
          }
          if (!process.env[key]) {
            process.env[key] = val;
          }
        }
      });
    }
  } catch (err) {
    console.error("Failed to load environment variables:", err.message);
  }
}

loadEnv();

export const ALLOWED_KEY_ENVS = [
  "GOOGLE_SUPERVISOR_KEY",
  "GOOGLE_AGENT_KEY",
  "GROQ_API_KEY",
];

export const DEFAULT_MODEL_MAPPINGS = {
  SUPERVISOR: [
    {
      provider: "google",
      model: "gemini-3.5-flash-lite",
      thinkingLevel: "minimal",
      keyEnv: "GOOGLE_SUPERVISOR_KEY",
      enabled: true,
    },
    {
      provider: "groq",
      model: "qwen/qwen3.8-27b",
      reasoningEffort: "none",
      keyEnv: "GROQ_API_KEY",
      enabled: true,
    },
    {
      provider: "google",
      model: "gemini-3.1-flash-lite",
      thinkingLevel: "minimal",
      keyEnv: "GOOGLE_SUPERVISOR_KEY",
      enabled: true,
    },
  ],
  TRANSACTION: [
    {
      provider: "google",
      model: "gemini-3.5-flash-lite",
      thinkingLevel: "minimal",
      keyEnv: "GOOGLE_AGENT_KEY",
      enabled: true,
    },
    {
      provider: "google",
      model: "gemini-3.1-flash-lite",
      thinkingLevel: "minimal",
      keyEnv: "GOOGLE_AGENT_KEY",
      enabled: true,
    },
    {
      provider: "groq",
      model: "openai/gpt-oss-120b",
      reasoningEffort: "low",
      keyEnv: "GROQ_API_KEY",
      enabled: true,
    },
  ],
  QUERY: [
    {
      provider: "google",
      model: "gemini-3.5-flash-lite",
      thinkingLevel: "minimal",
      keyEnv: "GOOGLE_AGENT_KEY",
      enabled: true,
    },
    {
      provider: "groq",
      model: "openai/gpt-oss-120b",
      reasoningEffort: "low",
      keyEnv: "GROQ_API_KEY",
      enabled: true,
    },
    {
      provider: "google",
      model: "gemini-3.1-flash-lite",
      thinkingLevel: "minimal",
      keyEnv: "GOOGLE_AGENT_KEY",
      enabled: true,
    },
  ],
  RESPONSE_GENERATOR: [
    {
      provider: "groq",
      model: "openai/gpt-oss-120b",
      reasoningEffort: "low",
      keyEnv: "GROQ_API_KEY",
      enabled: true,
    },
    {
      provider: "groq",
      model: "qwen/qwen3.8-27b",
      reasoningEffort: "none",
      keyEnv: "GROQ_API_KEY",
      enabled: true,
    },
    {
      provider: "google",
      model: "gemini-3.5-flash-lite",
      thinkingLevel: "minimal",
      keyEnv: "GOOGLE_AGENT_KEY",
      enabled: true,
    },
    {
      provider: "google",
      model: "gemini-3.1-flash-lite",
      thinkingLevel: "minimal",
      keyEnv: "GOOGLE_AGENT_KEY",
      enabled: true,
    },
  ],
};

// Backwards-compatible alias
export const MODEL_MAPPINGS = DEFAULT_MODEL_MAPPINGS;

const DEFAULT_TIMEOUT_MS = 18000;
const CONFIG_CACHE_TTL_MS = 30000;

export const DEFAULT_AI_CONFIG = {
  providerEnabled: { google: true, groq: true },
  requestTimeoutMs: DEFAULT_TIMEOUT_MS,
  historyLimit: 24,
  models: DEFAULT_MODEL_MAPPINGS,
};

let cachedConfig = null;
let cachedAt = 0;

export function getKeyEnvStatus() {
  const status = {};
  for (const name of ALLOWED_KEY_ENVS) {
    status[name] = Boolean(process.env[name]);
  }
  return status;
}

export function normalizeAiConfig(raw = {}) {
  const providerEnabled = {
    google: raw?.providerEnabled?.google !== false,
    groq: raw?.providerEnabled?.groq !== false,
  };
  const timeout = Number(raw?.requestTimeoutMs);
  const requestTimeoutMs =
    Number.isFinite(timeout) && timeout >= 3000 && timeout <= 60000
      ? Math.round(timeout)
      : DEFAULT_TIMEOUT_MS;
  const hist = Number(raw?.historyLimit);
  const historyLimit =
    Number.isFinite(hist) && hist >= 2 && hist <= 60 ? Math.round(hist) : 24;

  const models = {};
  for (const role of Object.keys(DEFAULT_MODEL_MAPPINGS)) {
    const src = raw?.models?.[role];
    if (Array.isArray(src)) {
      models[role] = src
        .filter((m) => m && (m.provider === "google" || m.provider === "groq") && m.model)
        .map((m) => {
          const fallbackKeyEnv =
            m.provider === "groq"
              ? "GROQ_API_KEY"
              : role === "SUPERVISOR"
                ? "GOOGLE_SUPERVISOR_KEY"
                : "GOOGLE_AGENT_KEY";
          const keyEnv = ALLOWED_KEY_ENVS.includes(m.keyEnv) ? m.keyEnv : fallbackKeyEnv;
          const entry = {
            provider: m.provider,
            model: String(m.model).trim(),
            keyEnv,
            enabled: m.enabled !== false,
          };
          if (m.thinkingLevel) entry.thinkingLevel = String(m.thinkingLevel).trim();
          if (m.reasoningEffort) entry.reasoningEffort = String(m.reasoningEffort).trim();
          return entry;
        });
    } else {
      models[role] = DEFAULT_MODEL_MAPPINGS[role].map((m) => ({ ...m }));
    }
  }

  return { providerEnabled, requestTimeoutMs, historyLimit, models };
}

export function setCachedAiConfig(cfg) {
  cachedConfig = normalizeAiConfig(cfg);
  cachedAt = Date.now();
  return cachedConfig;
}

export function clearAiConfigCache() {
  cachedConfig = null;
  cachedAt = 0;
}

export async function getLiveAiConfig(db) {
  if (cachedConfig && Date.now() - cachedAt < CONFIG_CACHE_TTL_MS) {
    return cachedConfig;
  }
  if (db) {
    try {
      const snap = await db.collection("systemConfig").doc("ai").get();
      if (snap.exists) {
        return setCachedAiConfig(snap.data());
      }
    } catch {
      // Fall back to defaults cleanly if Firestore isn't reachable yet
    }
  }
  return setCachedAiConfig(cachedConfig || DEFAULT_AI_CONFIG);
}

function resolveKey(cfg) {
  if (cfg.key) return cfg.key;
  if (cfg.keyEnv && process.env[cfg.keyEnv]) return process.env[cfg.keyEnv];
  if (cfg.provider === "groq") return process.env.GROQ_API_KEY || "";
  return process.env.GOOGLE_AGENT_KEY || process.env.GOOGLE_SUPERVISOR_KEY || "";
}

/**
 * Sends a generateContent request to Google AI Studio.
 */
async function sendGoogleRequest(cfg, prompt, options = {}, timeoutMs = DEFAULT_TIMEOUT_MS) {
  const apiKey = resolveKey(cfg);
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${cfg.model}:generateContent?key=${apiKey}`;
  const generationConfig = {};

  if (cfg.thinkingLevel) {
    generationConfig.thinkingConfig = { thinkingLevel: cfg.thinkingLevel };
  }
  if (options.responseMimeType) {
    generationConfig.responseMimeType = options.responseMimeType;
  }

  const reqBody = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig,
  };

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(reqBody),
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Google API error (${response.status}): ${errText}`);
  }

  const data = await response.json();
  const parts = data.candidates?.[0]?.content?.parts || [];
  // Skip any thought parts if present and grab the actual text output
  const textPart =
    parts.find((p) => !p.thought && typeof p.text === "string" && p.text.trim()) ||
    parts[0];
  const content = textPart?.text;
  if (!content) {
    throw new Error(
      "Google API returned an empty or invalid content structure.",
    );
  }
  return content;
}

/**
 * Sends an OpenAI-compatible chat/completions request to Groq.
 * Uses reasoning_format: "parsed" so thinking traces never leak into JSON/content.
 */
async function sendGroqRequest(cfg, prompt, options = {}, timeoutMs = DEFAULT_TIMEOUT_MS) {
  const apiKey = resolveKey(cfg);
  const url = "https://api.groq.com/openai/v1/chat/completions";
  const reqBody = {
    model: cfg.model,
    messages: [{ role: "user", content: prompt }],
    reasoning_format: "parsed",
  };

  if (cfg.reasoningEffort) {
    reqBody.reasoning_effort = cfg.reasoningEffort;
  }
  if (options.responseMimeType === "application/json") {
    reqBody.response_format = { type: "json_object" };
  }

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(reqBody),
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Groq API error (${response.status}): ${errText}`);
  }

  const data = await response.json();
  const message = data.choices?.[0]?.message;
  const content =
    typeof message?.content === "string" && message.content.trim()
      ? message.content
      : "";
  if (!content) {
    throw new Error(
      `Groq API returned an empty response (model: ${data.model || cfg.model}).`,
    );
  }
  return content;
}

/**
 * Execute request to the specified model provider.
 */
async function executeRequest(cfg, prompt, options = {}, timeoutMs = DEFAULT_TIMEOUT_MS) {
  if (!resolveKey(cfg)) {
    throw new Error(`API Key for ${cfg.provider} (${cfg.keyEnv || "missing"}) is missing.`);
  }

  if (cfg.provider === "google") {
    return await sendGoogleRequest(cfg, prompt, options, timeoutMs);
  } else if (cfg.provider === "groq") {
    return await sendGroqRequest(cfg, prompt, options, timeoutMs);
  } else {
    throw new Error(`Unsupported provider: ${cfg.provider}`);
  }
}

export async function testSingleModel(cfg, prompt = "Reply with exactly: OK", options = {}) {
  const timeoutMs = options.timeoutMs || DEFAULT_TIMEOUT_MS;
  const start = Date.now();
  const output = await executeRequest(cfg, prompt, options, timeoutMs);
  return {
    provider: cfg.provider,
    model: cfg.model,
    latencyMs: Date.now() - start,
    output: String(output).slice(0, 2000),
  };
}

export async function fetchProviderModels() {
  const result = { google: [], groq: [], errors: {} };
  const googleKey = process.env.GOOGLE_AGENT_KEY || process.env.GOOGLE_SUPERVISOR_KEY;
  if (googleKey) {
    try {
      const r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${googleKey}`,
        { signal: AbortSignal.timeout(12000) },
      );
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const d = await r.json();
      result.google = (d.models || [])
        .filter((m) => (m.supportedGenerationMethods || []).includes("generateContent"))
        .map((m) => ({
          id: String(m.name || "").replace(/^models\//, ""),
          displayName: m.displayName || m.name,
          thinking: Boolean(m.thinking),
        }))
        .filter((m) => m.id);
    } catch (e) {
      result.errors.google = e.message;
    }
  } else {
    result.errors.google = "No Google API key configured on server";
  }

  if (process.env.GROQ_API_KEY) {
    try {
      const r = await fetch("https://api.groq.com/openai/v1/models", {
        headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
        signal: AbortSignal.timeout(12000),
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const d = await r.json();
      result.groq = (d.data || [])
        .map((m) => ({
          id: m.id,
          displayName: m.id,
          ownedBy: m.owned_by,
        }))
        .sort((a, b) => a.id.localeCompare(b.id));
    } catch (e) {
      result.errors.groq = e.message;
    }
  } else {
    result.errors.groq = "GROQ_API_KEY not configured on server";
  }

  return result;
}

/**
 * High-level LLM call executor with timeout and live Google + Groq fallback chain.
 */
export async function callModel(role, prompt, options = {}) {
  const liveCfg = cachedConfig || DEFAULT_AI_CONFIG;
  const timeoutMs = liveCfg.requestTimeoutMs || DEFAULT_TIMEOUT_MS;
  const candidates = liveCfg.models?.[role] || DEFAULT_MODEL_MAPPINGS[role];
  const reqId = options.requestId || "N/A";
  if (!Array.isArray(candidates) || candidates.length === 0) {
    throw new Error(`[${reqId}] Unknown model role configured: ${role}`);
  }

  // Filter disabled models, disabled providers, and providers missing API keys
  const available = candidates.filter(
    (c) =>
      c.enabled !== false &&
      liveCfg.providerEnabled?.[c.provider] !== false &&
      Boolean(resolveKey(c)),
  );
  if (available.length === 0) {
    throw new Error(
      `[${reqId}] No enabled models with configured API keys for role '${role}'. Check Admin Hub & environment variables.`,
    );
  }

  const errors = [];
  for (let i = 0; i < available.length; i++) {
    const cfg = available[i];
    const attemptStart = Date.now();
    try {
      const result = await executeRequest(cfg, prompt, options, timeoutMs);
      const attemptMs = Date.now() - attemptStart;
      options.onModelUsed?.(cfg.model);
      options.onModelTrace?.({
        role,
        provider: cfg.provider,
        model: cfg.model,
        latencyMs: attemptMs,
        ok: true,
        attempt: i + 1,
      });
      return result;
    } catch (err) {
      const attemptMs = Date.now() - attemptStart;
      const msg =
        err?.name === "TimeoutError"
          ? `Timed out after ${timeoutMs}ms`
          : err.message;
      errors.push(`${cfg.model}: ${msg}`);
      options.onModelTrace?.({
        role,
        provider: cfg.provider,
        model: cfg.model,
        latencyMs: attemptMs,
        ok: false,
        attempt: i + 1,
        error: msg.slice(0, 400),
      });
      if (i < available.length - 1) {
        console.warn(
          `[${reqId}] Model '${cfg.model}' failed for '${role}': ${msg}. Trying next fallback (${available[i + 1].model})...`,
        );
      }
    }
  }

  throw new Error(
    `[${reqId}] All models failed for role '${role}'. ${errors.join(" | ")}`,
  );
}
