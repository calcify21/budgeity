/**
 * Stage 0: Safety & Confidence Guard for the Budgeity Chat Engine.
 * Filters prompts for injection patterns and checks supervisor classification confidence.
 */

// Common prompt injection keywords/regexes
const INJECTION_PATTERNS = [
  /ignore\s+(?:any\s+)?previous\s+instructions/i,
  /reveal\s+(?:your\s+)?(?:api\s+)?key/i,
  /system\s+prompt/i,
  /translate\s+(?:your\s+)?instructions/i,
  /bypass\s+(?:the\s+)?safety/i,
  /change\s+role/i,
  /forget\s+instructions/i
];

/**
 * Checks prompt for safety violations.
 * 
 * @param {string} prompt - User input prompt
 * @returns {Object} Object indicating { safe: boolean, reason: string | null }
 */
export function checkPromptSafety(prompt) {
  if (!prompt || typeof prompt !== 'string') {
    return { safe: true, reason: null };
  }

  for (const pattern of INJECTION_PATTERNS) {
    if (pattern.test(prompt)) {
      return {
        safe: false,
        reason: `Potential prompt injection attack detected by pattern: ${pattern.toString()}`
      };
    }
  }

  return { safe: true, reason: null };
}

/**
 * Validates supervisor confidence score.
 * If under 0.60, returns a clarification response contract.
 * 
 * @param {number} confidence - Supervisor confidence score
 * @returns {Object|null} Clarification contract if low confidence, otherwise null
 */
export function validateConfidence(confidence) {
  if (typeof confidence === 'number' && confidence < 0.60) {
    return {
      status: "CLARIFICATION_REQUIRED",
      tldr: "I couldn't confidently identify your request. Could you please **rephrase** what you'd like to do?",
      payload: {
        confidence
      }
    };
  }
  return null;
}
