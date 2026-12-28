import { callModel } from "../config/fallbackMatrix.js";
import { safeParseJson } from "../utilities/formatters.js";

/**
 * Runs the Supervisor Agent to parse user intents.
 */
export async function runSupervisor(prompt, requestId, options = {}) {
  const systemPrompt = `You are the Supervisor Agent for Budgeity, a personal finance manager.
Analyze the user's LATEST input (using conversation history only to resolve follow-ups like "that one", "delete both", "are it is there", "change it to 200", "how is it 830?") and determine the list of intents.
The possible intents are:
- TRANSACTION: User wants to create/add, edit/update, transfer, or delete/remove/erase/clear one or more transactions (including follow-ups contesting a missing transaction or correcting a previous transaction).
- QUERY: User is asking a question about their financial data, balances, spending habits, totals, budgets, categories, shopping list, goals, OR disputing/checking a previous number or transaction lookup (e.g. "How is it 830?", "Are it is there?", "it exists", "what all transactions were created in this chat?").
- CALCULATION: User wants to perform mathematical reasoning, EMI, savings timeline, or budget forecasting/calculation.
- CHAT: User is greeting, making small talk, or asking questions about how Budgeity works, its features, or instructions.

NOTE: Users may occasionally mix casual Indian English / Hinglish (e.g. "are" / "arey" = "hey/wait", "it is there" = insisting an item exists). Interpret their intent naturally using the conversation history.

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
