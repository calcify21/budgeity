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
  const numberedWallets = wallets
    .map((w, i) => `${i + 1}. "${w.name}"${w.id === defaultWallet?.id ? " [DEFAULT]" : ""}`)
    .join("\n");
  const historyBlock = userContext?.formattedHistory || "";

  const recentTransactionsContext = (userContext?.recentTransactions || []).map((t) => ({
    id: t.id,
    type: t.type,
    amount: t.amount,
    note: t.note,
    date: t.date,
    categoryName: t.categoryName || t.categoryId,
    walletName: t.walletName || null,
  }));

  const systemPrompt = `You are the Transaction Parser Agent for Budgeity.
Parse ALL transaction requests in the user's LATEST message into a strict JSON object containing an "actions" array (1 to 10 items).
Do NOT guess or fabricate document IDs — only use exact IDs from Recent & Matched Transactions for UPDATE or DELETE.

Supported Actions:
- CREATE: Add a new transaction.
- UPDATE: Modify an existing transaction.
- DELETE: Remove an existing transaction.

Database Context:
- Available Categories (use exact names): ${JSON.stringify(categoryNames)}
- Available Wallets (exact 1-based canonical order — NEVER guess or swap):
${numberedWallets || "(none)"}
- Default Wallet: ${defaultWallet ? defaultWallet.name : "None"}
- Recent & Matched Transactions (for UPDATE/DELETE): ${JSON.stringify(recentTransactionsContext)}
- Current Local Date: ${localDate}
${historyBlock ? `\n${historyBlock}` : ""}
Rules:
1. MULTI-ITEM COMPLETENESS: If the user asks to add, update, OR delete MULTIPLE items (e.g. "Delete the Swiggy lunch 250 and the Uber ride 120", "Delete my last 2 Uber rides", or "Add 50 tea and 150 lunch"), you MUST emit ALL of them as SEPARATE entries in "actions" — NEVER drop or collapse items. Double-check the count matches the user's request before returning!
2. STRICT NO-HALLUCINATION RULE: Only use exact wallet names from Available Wallets and exact category names from Available Categories. NEVER put a merchant, app, or brand name (e.g. "Uber", "Swiggy", "Zomato", "Amazon") into "wallet", "fromWallet", or "toWallet" — put merchants in "note".
   - For ordinal references, strictly follow the numbered Available Wallets list above:
     "first wallet" -> "${walletNames[0] || ""}", "second wallet" -> "${walletNames[1] || ""}", "third wallet" -> "${walletNames[2] || ""}".
   - If the user did not specify any wallet, set wallet fields to null so the backend applies the default wallet and discloses it.
3. For UPDATE/DELETE, match transactions by note, amount, category, AND date from Recent & Matched Transactions, and copy the exact "id". If a requested transaction is NOT in the list, set "id": null and include its description in "note". Never invent or guess IDs, amounts, dates, or categories.
4. For CREATE actions, ALWAYS set "id": null (the backend generates unique IDs).
5. Use conversation history to resolve references like "that one", "both", "what I just added", or "change it to 200".
6. Never emit markdown fences or commentary. Return ONLY ONE raw JSON object.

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

Analyze latest user message: "${prompt}"`;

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
