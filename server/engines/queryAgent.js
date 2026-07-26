import { callModel } from '../config/fallbackMatrix.js';

/**
 * Runs the Query Fact Agent to extract structured metrics, calculations, and matching transaction IDs.
 * The model does NOT generate user-facing text, only structured facts.
 * 
 * @param {string} prompt - User chat query
 * @param {Object} userContext - User categories, wallets, goals, budgets
 * @param {Object} compressedData - Local compressed metrics and recent transactions
 * @returns {Promise<Object>} Structured fact payload
 */
export async function runQueryAgent(prompt, userContext, compressedData, requestId) {
  // Map category IDs to names for LLM reasoning
  const categoryNames = {};
  (userContext?.categories || []).forEach(c => {
    categoryNames[c.id] = c.name;
  });

  const recentTransactionsFriendly = (compressedData.recentTransactions || []).map(t => ({
    id: t.id,
    type: t.type,
    amount: t.amount,
    categoryName: categoryNames[t.categoryId] || t.categoryId || 'uncategorized',
    note: t.note || '',
    date: t.date,
    fromWalletId: t.fromWalletId,
    toWalletId: t.toWalletId
  }));

  const shoppingListFriendly = (userContext.shoppingList || []).map(item => ({
    id: item.id,
    name: item.name,
    estimatedAmount: item.estimatedAmount,
    quantity: item.quantity,
    categoryName: categoryNames[item.categoryId] || item.categoryId || 'uncategorized',
    status: item.status,
    priority: item.priority
  }));

  const systemPrompt = `You are the Query Fact Agent for Budgeity.
Your job is to analyze the user's question and map it to a raw structured JSON fact block using the database context.
Do NOT write conversational English text, explanations, or introductory fluff. Return ONLY a strict JSON payload.

Context:
- Computed Metrics: ${JSON.stringify(compressedData.metrics)}
- Recent Transactions: ${JSON.stringify(recentTransactionsFriendly)}
- Active Budgets: ${JSON.stringify(userContext.budgets || [])}
- Savings Goals: ${JSON.stringify(userContext.goals || [])}
- Wallets: ${JSON.stringify(userContext.wallets || [])}
- Shopping List: ${JSON.stringify(shoppingListFriendly)}
- Current Date (Local): ${new Date().toISOString().split('T')[0]}

User query: "${prompt}"

Output Schema:
{
  "targetMetrics": {
    "totalIncome": number,
    "totalSpending": number,
    "netCashFlow": number,
    "categorySpending": {
      "Food": number
    }
  },
  "calculations": [
    { "label": "description of calculation", "value": number }
  ],
  "matchingTransactions": [
    { "id": "transaction-id", "amount": number, "categoryName": "Food", "note": "lunch", "date": "YYYY-MM-DD" }
  ],
  "matchingShoppingItems": [
    { "id": "item-id", "name": "milk", "estimatedAmount": 3.50, "quantity": 1, "categoryName": "Food", "status": "active" }
  ]
}

Fill in only metrics, transactions, and shopping items relevant to answering the query. Never invent, hallucinate, or guess metrics, transactions, or shopping items that are not explicitly present in the provided context. If no data matches or is found, return empty structures or 0. Ensure the output has no markdown code blocks.`;

  try {
    const rawResponse = await callModel('QUERY', systemPrompt, {
      responseMimeType: 'application/json',
      requestId
    });

    let cleaned = rawResponse.trim();
    const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      cleaned = jsonMatch[0];
    }
    
    return JSON.parse(cleaned);
  } catch (error) {
    console.error("Query Agent failed to parse structured JSON facts:", error.message);
    return {
      targetMetrics: {
        totalIncome: compressedData.metrics.totalIncome,
        totalSpending: compressedData.metrics.totalSpending,
        netCashFlow: compressedData.metrics.netCashFlow
      },
      calculations: [],
      matchingTransactions: []
    };
  }
}
