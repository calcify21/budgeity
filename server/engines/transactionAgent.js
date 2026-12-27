import { callModel } from "../config/fallbackMatrix.js";
import { safeParseJson, getUserLocalDate } from "../utilities/formatters.js";

/**
 * Runs the Transaction Agent to convert a user prompt into one or more
 * structured transaction actions (CREATE, UPDATE, DELETE).
 */
export async function runTransactionAgent(prompt, userContext, requestId, options = {}) {
  const categoryNames = (userContext?.categories || []).map((c) => c.name);
  const wallets = userContext?.wallets || [];
  const walletNames = wallets.map((w) => w.name);
  const defaultWallet = wallets.find((w) => w.id === userContext?.defaultWalletId) || wallets[0];
  const localDate = getUserLocalDate(userContext?.settings || {});

  const recentTransactionsContext = (userContext?.recentTransactions || []).map((t) => ({
    id: t.id,
    type: t.type,
    amount: t.amount,
    note: t.note,
    date: t.date,
    categoryName: t.categoryName || t.categoryId,
  }));

  const systemPrompt = `You are the Transaction Parser Agent for Budgeity.
Parse ALL transaction requests in the user's message into a strict JSON object containing an "actions" array (1 to 10 items).
Do NOT guess or fabricate document IDs — only use exact IDs from Recent Transactions for UPDATE or DELETE.

Supported Actions:
- CREATE: Add a new transaction.
- UPDATE: Modify an existing transaction.
- DELETE: Remove an existing transaction.

Database Context:
- Available Categories (use exact names): ${JSON.stringify(categoryNames)}
- Available Wallets (use exact names): ${JSON.stringify(walletNames)}
- Default Wallet: ${defaultWallet ? defaultWallet.name : "None"}
- Recent & Matched Transactions (for UPDATE/DELETE): ${JSON.stringify(recentTransactionsContext)}
- Current Local Date: ${localDate}

Rules:
1. If the user asks to add, update, OR delete MULTIPLE items (e.g. "Delete Test Coffee and Test Refund", "Delete my last 2 Uber rides", or "Add 50 tea and 150 lunch"), include ALL of them as separate entries in "actions" — never collapse multiple items into a single action.
2. STRICT NO-HALLUCINATION RULE: Only use exact wallet names from Available Wallets and exact category names from Available Categories. NEVER put a merchant, app, or brand name (e.g. "Uber", "Swiggy", "Zomato", "Amazon") into "wallet", "fromWallet", or "toWallet" — put merchants in "note". If the user did not specify an existing wallet (or an ordinal like "first wallet" -> "${walletNames[0] || ""}", "second wallet" -> "${walletNames[1] || ""}"), set wallet fields to null so the backend applies the default wallet and discloses it.
3. For UPDATE/DELETE, find the exact matching transaction "id" from Recent & Matched Transactions. If a transaction to delete/update is NOT in the list, set "id": null and include its description in "note". Never invent or guess IDs, amounts, dates, or categories that are not stated by the user or present in the context.
4. Never emit markdown fences or commentary. Return ONLY ONE raw JSON object.

Output Schema:
{
  "actions": [
    {
      "action": "CREATE" | "UPDATE" | "DELETE",
      "transaction": {
        "id": "MATCHED_ID_OR_NULL",
        "type": "expense" | "income" | "transfer",
        "amount": number,
        "category": "exact category name or null",
        "wallet": "exact wallet name or null",
        "fromWallet": "exact wallet name or null",
        "toWallet": "exact wallet name or null",
        "note": "concise note",
        "date": "YYYY-MM-DD"
      }
    }
  ]
}

Analyze prompt: "${prompt}"`;

  try {
    const rawResponse = await callModel("TRANSACTION", systemPrompt, {
      responseMimeType: "application/json",
      requestId,
      mode: options.mode,
      onModelUsed: options.onModelUsed,
    });

    const parsed = safeParseJson(rawResponse);

    // Normalize both new { actions: [...] } and legacy { action, transaction } formats
    if (Array.isArray(parsed.actions)) {
      return {
        actions: parsed.actions
          .filter((a) => a && a.action && a.transaction)
          .slice(0, 10),
      };
    }

    if (parsed.action && parsed.transaction) {
      return {
        actions: [{ action: parsed.action, transaction: parsed.transaction }],
      };
    }

    return { actions: [] };
  } catch (error) {
    console.error("Transaction Agent failed:", error.message);
    throw error;
  }
}
