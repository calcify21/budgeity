import crypto from "crypto";

/**
 * Structured Audit Logger.
 * Emits single-line JSON logs to stdout so Render captures and indexes them reliably.
 */
export async function logAuditEvent({
  requestId,
  prompt,
  intents,
  modelsCalled,
  latencyMs,
  success,
  tokenCounts = {},
  costEst = 0,
}) {
  try {
    const hash = crypto
      .createHash("sha256")
      .update(prompt || "")
      .digest("hex")
      .slice(0, 16);

    const entry = {
      type: "AI_AUDIT",
      requestId: requestId || "N/A",
      timestamp: new Date().toISOString(),
      userPromptHash: hash,
      intents: intents || [],
      modelsCalled: modelsCalled || [],
      latencyMs: latencyMs || 0,
      success: success !== undefined ? success : true,
      tokenCounts: {
        input: tokenCounts.input || 0,
        output: tokenCounts.output || 0,
      },
      costEst: costEst || 0,
    };

    console.log(JSON.stringify(entry));
  } catch (err) {
    console.error("[AuditLogger] Failed to emit audit log:", err.message);
  }
}
