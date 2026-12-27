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
  SUPERVISOR: {
    primary: {
      provider: "google",
      model: "gemini-3.5-flash-lite",
      key: process.env.GOOGLE_SUPERVISOR_KEY,
    },
    fallback: {
      provider: "openrouter",
      model: "openrouter/free",
      key: process.env.OPENROUTER_API_KEY,
    },
  },
  TRANSACTION: {
    primary: {
      provider: "google",
      model: "gemini-3.5-flash-lite",
      key: process.env.GOOGLE_AGENT_KEY,
    },
    fallback: {
      provider: "openrouter",
      model: "openrouter/free",
      key: process.env.OPENROUTER_API_KEY,
    },
  },
  QUERY: {
    primary: {
      provider: "google",
      model: "gemini-3.5-flash",
      key: process.env.GOOGLE_AGENT_KEY,
    },
    fallback: {
      provider: "openrouter",
      model: "openrouter/free",
      key: process.env.OPENROUTER_API_KEY,
    },
  },
  RESPONSE_GENERATOR: {
    primary: {
      provider: "google",
      model: "gemini-3.5-flash-lite",
      key: process.env.GOOGLE_AGENT_KEY,
    },
    fallback: {
      provider: "openrouter",
      model: "openrouter/free",
      key: process.env.OPENROUTER_API_KEY,
    },
  },
};

const REQUEST_TIMEOUT_MS = 18000;

/**
 * Sends a generateContent request to Google AI Studio.
 */
async function sendGoogleRequest(model, key, prompt, options = {}) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`;
  const generationConfig = {
    // Keep Gemini fast and avoid burning time/quota on deep thinking
    thinkingConfig: { thinkingBudget: 0 },
  };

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
  const textPart = parts.find((p) => !p.thought && typeof p.text === "string" && p.text.trim()) || parts[0];
  const content = textPart?.text;
  if (!content) {
    throw new Error(
      "Google API returned an empty or invalid content structure.",
    );
  }
  return content;
}

/**
 * Execute request to the specified model provider.
 */
async function executeRequest(cfg, prompt, options = {}) {
  if (!cfg.key) {
    throw new Error(
      `API Key for ${cfg.provider} is missing. Make sure your .env file is set up correctly.`,
    );
  }

  if (cfg.provider === "google") {
    return await sendGoogleRequest(cfg.model, cfg.key, prompt, options);
  } else if (cfg.provider === "openrouter") {
    const url = "https://openrouter.ai/api/v1/chat/completions";
    const reqBody = {
      model: cfg.model,
      messages: [{ role: "user", content: prompt }],
    };

    if (options.responseMimeType === "application/json") {
      reqBody.response_format = { type: "json_object" };
    }

    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.key}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://github.com/calcify21/budgeity",
        "X-Title": "Budgeity",
      },
      body: JSON.stringify(reqBody),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`OpenRouter API error (${response.status}): ${errText}`);
    }

    const data = await response.json();
    const message = data.choices?.[0]?.message;
    const content =
      typeof message?.content === "string" && message.content.trim()
        ? message.content
        : "";
    if (!content) {
      throw new Error(
        `OpenRouter API returned an empty response (model: ${data.model || cfg.model}).`,
      );
    }
    return content;
  } else {
    throw new Error(`Unsupported provider: ${cfg.provider}`);
  }
}

function getPrimaryConfig(role, mapping, mode) {
  if (mode === "deep" && mapping.primary.provider === "google") {
    return {
      ...mapping.primary,
      model: "gemini-3.5-flash",
    };
  }
  return mapping.primary;
}

/**
 * High-level LLM call executor with timeout, thinking disabled for speed,
 * Flash -> Flash Lite -> OpenRouter fallback chain.
 */
export async function callModel(role, prompt, options = {}) {
  const mapping = MODEL_MAPPINGS[role];
  const reqId = options.requestId || "N/A";
  if (!mapping) {
    throw new Error(`[${reqId}] Unknown model role configured: ${role}`);
  }

  const primaryCfg = getPrimaryConfig(role, mapping, options.mode);

  const candidates = [primaryCfg];
  // If primary is gemini-3.5-flash, fall back to faster gemini-3.5-flash-lite before OpenRouter
  if (
    primaryCfg.provider === "google" &&
    primaryCfg.model !== "gemini-3.5-flash-lite"
  ) {
    candidates.push({
      ...primaryCfg,
      model: "gemini-3.5-flash-lite",
    });
  }
  if (mapping.fallback) {
    candidates.push(mapping.fallback);
  }

  const errors = [];
  for (let i = 0; i < candidates.length; i++) {
    const cfg = candidates[i];
    try {
      const result = await executeRequest(cfg, prompt, options);
      const label = cfg.provider === "openrouter" ? `${cfg.model} (fallback)` : cfg.model;
      options.onModelUsed?.(label);
      return result;
    } catch (err) {
      const msg = err?.name === "TimeoutError" ? `Timed out after ${REQUEST_TIMEOUT_MS}ms` : err.message;
      errors.push(`${cfg.model}: ${msg}`);
      if (i < candidates.length - 1) {
        console.warn(
          `[${reqId}] Model '${cfg.model}' failed for '${role}': ${msg}. Trying next fallback (${candidates[i + 1].model})...`,
        );
      }
    }
  }

  throw new Error(
    `[${reqId}] All models failed for role '${role}'. ${errors.join(" | ")}`,
  );
}
