import { callModel } from '../config/fallbackMatrix.js';

/**
 * Runs the Transaction Agent to convert user prompt into a structured transaction payload.
 * The AI only outputs raw strings for category and wallet names, preventing ID fabrication.
 * 
 * @param {string} prompt - User chat input
 * @param {Object} userContext - Current user data (wallets, categories, recentTransactions)
 * @returns {Promise<Object>} Object containing action (CREATE/UPDATE/DELETE) and transaction payload with raw names
 */
export async function runTransactionAgent(prompt, userContext, requestId) {
  // Extract context names to limit token usage while presenting options
  const categoryNames = (userContext?.categories || []).map(c => c.name);
  const walletNames = (userContext?.wallets || []).map(w => w.name);
  const recentTransactionsContext = (userContext?.recentTransactions || []).slice(0, 15).map(t => ({
    id: t.id,
    type: t.type,
    amount: t.amount,
    note: t.note,
    date: t.date,
    categoryName: t.categoryName || t.categoryId
  }));

  const systemPrompt = `You are the Transaction Parser Agent for Budgeity.
Your goal is to parse user transaction requests and output a strict raw JSON schema mapping the intent.
Do NOT attempt to guess, generate, or fabricate database document IDs. Only output human-readable names as strings.

Supported Actions:
- CREATE: Add a new transaction (e.g. "spent $12 on lunch", "earned 500 dollars today").
- UPDATE: Modify an existing transaction (e.g. "change the $12 lunch to $15", "change date of coffee to yesterday").
- DELETE: Remove a transaction (e.g. "delete the $15 lunch transaction", "remove coffee transaction").

Here is the user's database context:
- Available Categories (Use exact names): ${JSON.stringify(categoryNames)}
- Available Wallets (Use exact names): ${JSON.stringify(walletNames)}
- Recent Transactions (for matching UPDATE or DELETE): ${JSON.stringify(recentTransactionsContext)}
- Current Date (Local): ${new Date().toISOString().split('T')[0]}

Guidelines for parsing:
1. Determine the action: CREATE, UPDATE, or DELETE.
2. Determine the type: "expense", "income", or "transfer".
3. Find the amount.
4. Set the category name (e.g., "Food", "Coffee") as a raw string based on the available categories list. Do NOT output IDs.
5. Set the wallet names (e.g., "Cash", "Savings") as raw strings under "wallet", "fromWallet", or "toWallet". Do NOT output IDs.
6. For UPDATE or DELETE: Look at the "Recent Transactions" list. Find the transaction that best matches the amount, date, category, or note mentioned, and extract its "id".
7. Output format: You must return a strict raw JSON object with NO markdown formatting and NO \`\`\`json or \`\`\` wrappers.

Output JSON Structure:
{
  "action": "CREATE" | "UPDATE" | "DELETE",
  "transaction": {
    "id": "MATCHED_TRANSACTION_ID_FOR_UPDATE_OR_DELETE_ONLY",
    "type": "expense" | "income" | "transfer",
    "amount": number,
    "category": "Food" | "Coffee" | "Salary" | null,
    "wallet": "Cash" | "Savings" | null,
    "fromWallet": "Cash" | "Savings" | null,
    "toWallet": "Cash" | "Savings" | null,
    "note": "CLEANSED_NOTE",
    "date": "YYYY-MM-DD",
    "spendingNature": "must" | "need" | "want"
  }
}

Analyze prompt: "${prompt}"`;

  try {
    const rawResponse = await callModel('TRANSACTION', systemPrompt, {
      responseMimeType: 'application/json',
      requestId
    });

    let cleaned = rawResponse.trim();
    const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      cleaned = jsonMatch[0];
    }

    const parsed = JSON.parse(cleaned);
    return parsed;
  } catch (error) {
    console.error("Transaction Agent failed:", error.message);
    throw error;
  }
}
