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

export const MODEL_MAPPINGS = {
  SUPERVISOR: [
    {
      provider: "google",
      model: "gemini-3.5-flash-lite",
      thinkingLevel: "minimal",
      key: process.env.GOOGLE_SUPERVISOR_KEY,
    },
    {
      provider: "groq",
      model: "qwen/qwen3.8-27b",
      reasoningEffort: "none",
      key: process.env.GROQ_API_KEY,
    },
    {
      provider: "google",
      model: "gemini-3.1-flash-lite",
      thinkingLevel: "minimal",
      key: process.env.GOOGLE_SUPERVISOR_KEY,
    },
  ],
  TRANSACTION: [
    {
      provider: "google",
      model: "gemini-3.5-flash-lite",
      thinkingLevel: "minimal",
      key: process.env.GOOGLE_AGENT_KEY,
    },
    {
      provider: "google",
      model: "gemini-3.1-flash-lite",
      thinkingLevel: "minimal",
      key: process.env.GOOGLE_AGENT_KEY,
    },
    {
      provider: "groq",
      model: "openai/gpt-oss-120b",
      reasoningEffort: "low",
      key: process.env.GROQ_API_KEY,
    },
  ],
  QUERY: [
    {
      provider: "google",
      model: "gemini-3.5-flash-lite",
      thinkingLevel: "minimal",
      key: process.env.GOOGLE_AGENT_KEY,
    },
    {
      provider: "groq",
      model: "openai/gpt-oss-120b",
      reasoningEffort: "low",
      key: process.env.GROQ_API_KEY,
    },
    {
      provider: "google",
      model: "gemini-3.1-flash-lite",
      thinkingLevel: "minimal",
      key: process.env.GOOGLE_AGENT_KEY,
    },
  ],
  RESPONSE_GENERATOR: [
    {
      provider: "groq",
      model: "openai/gpt-oss-120b",
      reasoningEffort: "low",
      key: process.env.GROQ_API_KEY,
    },
    {
      provider: "groq",
      model: "qwen/qwen3.8-27b",
      reasoningEffort: "none",
      key: process.env.GROQ_API_KEY,
    },
    {
      provider: "google",
      model: "gemini-3.5-flash-lite",
      thinkingLevel: "minimal",
      key: process.env.GOOGLE_AGENT_KEY,
    },
    {
      provider: "google",
      model: "gemini-3.1-flash-lite",
      thinkingLevel: "minimal",
      key: process.env.GOOGLE_AGENT_KEY,
    },
  ],
};

const REQUEST_TIMEOUT_MS = 18000;

/**
 * Sends a generateContent request to Google AI Studio.
 */
async function sendGoogleRequest(cfg, prompt, options = {}) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${cfg.model}:generateContent?key=${cfg.key}`;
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
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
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
async function sendGroqRequest(cfg, prompt, options = {}) {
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
      Authorization: `Bearer ${cfg.key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(reqBody),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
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
async function executeRequest(cfg, prompt, options = {}) {
  if (!cfg.key) {
    throw new Error(`API Key for ${cfg.provider} is missing.`);
  }

  if (cfg.provider === "google") {
    return await sendGoogleRequest(cfg, prompt, options);
  } else if (cfg.provider === "groq") {
    return await sendGroqRequest(cfg, prompt, options);
  } else {
    throw new Error(`Unsupported provider: ${cfg.provider}`);
  }
}

/**
 * High-level LLM call executor with timeout and benchmarked Google + Groq fallback chain.
 */
export async function callModel(role, prompt, options = {}) {
  const candidates = MODEL_MAPPINGS[role];
  const reqId = options.requestId || "N/A";
  if (!Array.isArray(candidates) || candidates.length === 0) {
    throw new Error(`[${reqId}] Unknown model role configured: ${role}`);
  }

  // Skip providers whose API key isn't configured so e.g. missing GROQ_API_KEY falls back cleanly
  const available = candidates.filter((c) => Boolean(c.key));
  if (available.length === 0) {
    throw new Error(
      `[${reqId}] No API keys configured for role '${role}'. Check environment variables.`,
    );
  }

  const errors = [];
  for (let i = 0; i < available.length; i++) {
    const cfg = available[i];
    const attemptStart = Date.now();
    try {
      const result = await executeRequest(cfg, prompt, options);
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
          ? `Timed out after ${REQUEST_TIMEOUT_MS}ms`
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
