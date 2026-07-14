import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

/**
 * Stage: Audit Log & Cost Tracking
 * Logs execution metrics of chat engine workflows to a local file.
 */

const LOG_DIR = path.resolve(process.cwd(), 'server/logs');
const LOG_FILE = path.join(LOG_DIR, 'audit.jsonl');

/**
 * Appends a log entry asynchronously with requestId correlation support.
 * 
 * @param {Object} logParams - Log metrics
 * @returns {Promise<void>} Resolves when logging completes
 */
export async function logAuditEvent({ requestId, prompt, intents, modelsCalled, latencyMs, success, tokenCounts = {}, costEst = 0 }) {
  try {
    // Ensure logs directory exists
    if (!fs.existsSync(LOG_DIR)) {
      fs.mkdirSync(LOG_DIR, { recursive: true });
    }

    // Generate SHA-256 prompt hash
    const hash = crypto.createHash('sha256').update(prompt || '').digest('hex');

    const entry = {
      requestId: requestId || 'N/A',
      timestamp: new Date().toISOString(),
      userPromptHash: hash,
      intents: intents || [],
      modelsCalled: modelsCalled || [],
      latencyMs: latencyMs || 0,
      success: success !== undefined ? success : true,
      tokenCounts: {
        input: tokenCounts.input || 0,
        output: tokenCounts.output || 0
      },
      costEst: costEst || 0
    };

    // Append JSON line
    fs.appendFileSync(LOG_FILE, JSON.stringify(entry) + '\n', 'utf8');
  } catch (err) {
    console.error('[AuditLogger] Failed to write audit log:', err.message);
  }
}
