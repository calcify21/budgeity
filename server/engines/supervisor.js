import { callModel } from '../config/fallbackMatrix.js';

/**
 * Runs the Supervisor Agent to parse user intents.
 * Enforces a simplified strict raw JSON response.
 * 
 * @param {string} prompt - User chat input
 * @returns {Promise<Object>} Object containing intents, confidence, and computed requiresDatabase/requiresDocs flags
 */
export async function runSupervisor(prompt, requestId) {
  const systemPrompt = `You are the Supervisor Agent for Budgeity, a personal finance manager.
Analyze the user's input prompt and determine the list of intents.
The possible intents are:
- TRANSACTION: User wants to create/add, edit/update, or delete/remove/erase/clear a transaction or database entry.
- QUERY: User is asking a question about their financial data, balances, spending habits, budgets, categories, or goals.
- CALCULATION: User wants to perform mathematical reasoning or budget forecasting/calculation.
- CHAT: User is greeting, making small talk, or asking questions about how Budgeity works, its features, or instructions.

You must return a strict raw JSON object with NO markdown formatting, NO formatting wrappers, and NO \`\`\`json or \`\`\` code blocks.
The JSON object must match this schema:
{
  "intents": ["INTENT1", "INTENT2"],
  "confidence": 0.99
}

Analyze the user's input: "${prompt}"`;

  try {
    const rawResponse = await callModel('SUPERVISOR', systemPrompt, {
      responseMimeType: 'application/json',
      requestId
    });

    let cleaned = rawResponse.trim();
    
    // Robust JSON extraction using regex
    const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      cleaned = jsonMatch[0];
    }

    const parsed = JSON.parse(cleaned);

    // Validate and sanitize parsed output
    if (!parsed.intents || !Array.isArray(parsed.intents)) {
      parsed.intents = ['CHAT'];
    }

    // Normalize intents to uppercase and ensure they match known keys
    parsed.intents = parsed.intents
      .map(i => i.toUpperCase())
      .filter(i => ['TRANSACTION', 'QUERY', 'CALCULATION', 'CHAT'].includes(i));

    if (parsed.intents.length === 0) {
      parsed.intents = ['CHAT'];
    }

    parsed.confidence = typeof parsed.confidence === 'number' ? parsed.confidence : 1.0;
    
    // Enforce database/docs flags deterministically in Node code based on intents
    parsed.requiresDatabase = parsed.intents.includes('TRANSACTION') || parsed.intents.includes('QUERY');
    parsed.requiresDocs = parsed.intents.includes('CHAT');

    return parsed;
  } catch (error) {
    console.error("Supervisor Agent failed. Proceeding with fallback.", error.message);
    // Safe standard fallback
    return {
      intents: ['CHAT'],
      confidence: 0.5,
      requiresDatabase: false,
      requiresDocs: true
    };
  }
}
