import { callModel } from "../config/fallbackMatrix.js";
import { safeParseJson } from "../utilities/formatters.js";

/**
 * Runs the Supervisor Agent to parse user intents.
 */
export async function runSupervisor(prompt, requestId, options = {}) {
  const systemPrompt = `You are the Supervisor Agent for Budgeity, a personal finance manager.
Analyze the user's input prompt and determine the list of intents.
The possible intents are:
- TRANSACTION: User wants to create/add, edit/update, transfer, or delete/remove/erase/clear one or more transactions.
- QUERY: User is asking a question about their financial data, balances, spending habits, budgets, categories, shopping list, or goals.
- CALCULATION: User wants to perform mathematical reasoning, EMI, savings timeline, or budget forecasting/calculation.
- CHAT: User is greeting, making small talk, or asking questions about how Budgeity works, its features, or instructions.

Return ONLY a strict raw JSON object with NO markdown formatting and NO code fences:
{
  "intents": ["INTENT1", "INTENT2"],
  "confidence": 0.99
}

Analyze the user's input: "${prompt}"`;

  try {
    const rawResponse = await callModel("SUPERVISOR", systemPrompt, {
      responseMimeType: "application/json",
      requestId,
      mode: options.mode,
      onModelUsed: options.onModelUsed,
    });

    const parsed = safeParseJson(rawResponse);

    if (!parsed.intents || !Array.isArray(parsed.intents)) {
      parsed.intents = ["CHAT"];
    }

    parsed.intents = [
      ...new Set(
        parsed.intents
          .map((i) => String(i).toUpperCase())
          .filter((i) => ["TRANSACTION", "QUERY", "CALCULATION", "CHAT"].includes(i)),
      ),
    ];

    if (parsed.intents.length === 0) {
      parsed.intents = ["CHAT"];
    }

    parsed.confidence = typeof parsed.confidence === "number" ? parsed.confidence : 0.95;
    parsed.requiresDatabase =
      parsed.intents.includes("TRANSACTION") || parsed.intents.includes("QUERY");
    parsed.requiresDocs = parsed.intents.includes("CHAT");

    return parsed;
  } catch (error) {
    console.error("Supervisor Agent failed. Proceeding with fallback.", error.message);
    return {
      intents: ["CHAT"],
      confidence: 0.5,
      requiresDatabase: false,
      requiresDocs: true,
    };
  }
}
