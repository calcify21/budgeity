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

/**
 * Sends a generateContent request to Google AI Studio.
 */
async function sendGoogleRequest(model, key, prompt, options = {}) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`;
  const reqBody = {
    contents: [{ parts: [{ text: prompt }] }],
  };

  if (options.responseMimeType) {
    reqBody.generationConfig = {
      responseMimeType: options.responseMimeType,
    };
  }

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(reqBody),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Google API error (${response.status}): ${errText}`);
  }

  const data = await response.json();
  const content = data.candidates?.[0]?.content?.parts?.[0]?.text;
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
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`OpenRouter API error (${response.status}): ${errText}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error("OpenRouter API returned an empty response.");
    }
    return content;
  } else {
    throw new Error(`Unsupported provider: ${cfg.provider}`);
  }
}

function isTransientError(err) {
  const msg = String(err?.message || "");
  return /\((429|500|502|503|504)\)/.test(msg);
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
 * High-level LLM call executor with Fast/Deep routing, 1 transient retry, and automatic fallback.
 */
export async function callModel(role, prompt, options = {}) {
  const mapping = MODEL_MAPPINGS[role];
  const reqId = options.requestId || "N/A";
  if (!mapping) {
    throw new Error(`[${reqId}] Unknown model role configured: ${role}`);
  }

  const primaryCfg = getPrimaryConfig(role, mapping, options.mode);

  try {
    try {
      const result = await executeRequest(primaryCfg, prompt, options);
      options.onModelUsed?.(primaryCfg.model);
      return result;
    } catch (firstErr) {
      if (isTransientError(firstErr)) {
        await new Promise((resolve) => setTimeout(resolve, 400));
        const retryResult = await executeRequest(primaryCfg, prompt, options);
        options.onModelUsed?.(primaryCfg.model);
        return retryResult;
      }
      throw firstErr;
    }
  } catch (primaryErr) {
    console.warn(
      `[${reqId}] Primary agent call failed for role '${role}' (${primaryCfg.model}):`,
      primaryErr.message,
    );
    if (mapping.fallback) {
      console.log(
        `[${reqId}] Switching to fallback model for role '${role}' (${mapping.fallback.model})...`,
      );
      try {
        const fbResult = await executeRequest(mapping.fallback, prompt, options);
        options.onModelUsed?.(`${mapping.fallback.model} (fallback)`);
        return fbResult;
      } catch (fallbackErr) {
        throw new Error(
          `[${reqId}] Both primary and fallback models failed for role '${role}'. Primary: ${primaryErr.message} | Fallback: ${fallbackErr.message}`,
        );
      }
    }
    throw primaryErr;
  }
}
