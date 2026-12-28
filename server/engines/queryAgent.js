import { callModel } from "../config/fallbackMatrix.js";
import { safeParseJson, getUserLocalDate } from "../utilities/formatters.js";

/**
 * Runs the Query Fact Agent to extract structured metrics, calculations, and matching transactions.
 * Uses pre-computed monthly/category aggregates from compressTransactions so math is exact.
 */
export async function runQueryAgent(prompt, userContext, compressedData, requestId, options = {}) {
  const categoryNames = {};
  (userContext?.categories || []).forEach((c) => {
    categoryNames[c.id] = c.name;
  });

  const walletMap = {};
  (userContext?.wallets || []).forEach((w) => {
    walletMap[w.id] = w.name;
  });

  const defaultWallet = (userContext?.wallets || []).find(
    (w) => w.id === userContext?.defaultWalletId,
  );

  const walletsFriendly = (userContext?.wallets || []).map((w, i) => ({
    position: i + 1,
    id: w.id,
    name: w.name,
    balance: w.balance,
    isDefault: w.id === userContext?.defaultWalletId,
  }));

  const recentTransactionsFriendly = (compressedData.recentTransactions || []).map((t) => ({
    id: t.id,
    type: t.type,
    amount: t.amount,
    categoryName: categoryNames[t.categoryId] || t.categoryId || "uncategorized",
    note: t.note || "",
    date: t.date,
    fromWallet: walletMap[t.fromWalletId] || null,
    toWallet: walletMap[t.toWalletId] || null,
  }));

  const shoppingListFriendly = (userContext?.shoppingList || []).map((item) => ({
    id: item.id,
    name: item.name,
    estimatedAmount: item.estimatedAmount,
    quantity: item.quantity,
    categoryName: categoryNames[item.categoryId] || item.categoryId || "uncategorized",
    status: item.status,
    priority: item.priority,
  }));

  const currency = userContext?.settings?.currency || userContext?.currency || "INR";
  const localDate = getUserLocalDate(userContext?.settings || {});

  const systemPrompt = `You are the Query Fact Agent for Budgeity.
Analyze the user's question and return a strict raw JSON fact block using the EXACT database context below.
Do NOT write conversational text. Return ONLY a strict JSON object with no markdown fences.

User Settings:
- Currency: ${currency}
- Default Wallet: ${defaultWallet ? defaultWallet.name : "None"}
- Current Local Date: ${localDate}

Context:
- All-Time Totals: ${JSON.stringify(compressedData.metrics)}
- Monthly Totals (YYYY-MM exact aggregates): ${JSON.stringify(compressedData.monthlyTotals || {})}
- Category Spending Totals (exact aggregates): ${JSON.stringify(compressedData.categoryTotals || {})}
- Wallet & Category Breakdown (exact pre-grouped aggregates): ${JSON.stringify(compressedData.walletBreakdown || {})}
- Recent & Matched Transactions: ${JSON.stringify(recentTransactionsFriendly)}
- Active Budgets: ${JSON.stringify(userContext?.budgets || [])}
- Savings Goals: ${JSON.stringify(userContext?.goals || [])}
- Wallets (exact canonical order): ${JSON.stringify(walletsFriendly)}
- Shopping List: ${JSON.stringify(shoppingListFriendly)}

User query: "${prompt}"

Output Schema:
{
  "showOverviewCards": boolean,
  "showCategoryBreakdown": boolean,
  "targetMetrics": {
    "totalIncome": number | null,
    "totalSpending": number | null,
    "netCashFlow": number | null,
    "categorySpending": { "CategoryName": number }
  },
  "calculations": [
    { "label": "description of calculation", "value": number }
  ],
  "matchingTransactions": [
    { "id": "transaction-id", "amount": number, "categoryName": "Food", "note": "lunch", "date": "YYYY-MM-DD", "wallet": "Cash" }
  ],
  "matchingShoppingItems": [
    { "id": "item-id", "name": "milk", "estimatedAmount": 50, "quantity": 1, "categoryName": "Food", "status": "active" }
  ]
}

RULES:
- Set "showOverviewCards": true ONLY when the user asks for an overall/monthly spending or income summary/overview. Set it to FALSE for calculations, forecasts, balance-only checks, or single-transaction lookups.
- Set "showCategoryBreakdown": true ONLY when the user asks for a category breakdown.
- When answering for a specific month (e.g. December 2026), use the exact value from Monthly Totals ("2026-12") and Category/Wallet Breakdowns.
- For EVERY transaction in "matchingTransactions", copy its EXACT "id" and exact "fromWallet"/"toWallet" name from Recent & Matched Transactions — NEVER guess a wallet name or reuse another transaction's ID.
- NEVER invent, guess, or fabricate numbers not present in the context.`;

  try {
    const rawResponse = await callModel("QUERY", systemPrompt, {
      responseMimeType: "application/json",
      requestId,
      mode: options.mode,
      onModelUsed: options.onModelUsed,
    });

    return safeParseJson(rawResponse);
  } catch (error) {
    console.error("Query Agent failed to parse structured JSON facts:", error.message);
    return {
      showOverviewCards: false,
      showCategoryBreakdown: false,
      targetMetrics: null,
      calculations: [],
      matchingTransactions: [],
      matchingShoppingItems: [],
    };
  }
}
