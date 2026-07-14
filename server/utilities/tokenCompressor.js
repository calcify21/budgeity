/**
 * Compresses raw transaction arrays from Firestore and computes key financial metrics locally in JS.
 * This reduces prompt size/tokens and provides structured metrics.
 * 
 * @param {Array} transactions - Raw transaction objects array
 * @returns {Object} Compressed result containing metrics and 15 most recent transactions
 */
export function compressTransactions(transactions) {
  if (!Array.isArray(transactions)) {
    return {
      metrics: {
        totalIncome: 0,
        totalSpending: 0,
        netCashFlow: 0,
        averageExpense: 0,
        averageIncome: 0,
        transactionCount: 0
      },
      recentTransactions: []
    };
  }

  let totalIncome = 0;
  let totalSpending = 0;
  let incomeCount = 0;
  let expenseCount = 0;

  transactions.forEach(t => {
    const amt = parseFloat(t.amount) || 0;
    if (t.type === 'income') {
      totalIncome += amt;
      incomeCount++;
    } else if (t.type === 'expense') {
      totalSpending += amt;
      expenseCount++;
    }
  });

  const netCashFlow = totalIncome - totalSpending;
  const averageIncome = incomeCount > 0 ? (totalIncome / incomeCount) : 0;
  const averageExpense = expenseCount > 0 ? (totalSpending / expenseCount) : 0;

  // Sort by date descending (most recent first)
  const sorted = [...transactions].sort((a, b) => {
    const dateA = new Date(a.date || 0);
    const dateB = new Date(b.date || 0);
    return dateB - dateA;
  });

  // Extract only the 15 most recent transactions
  const recent = sorted.slice(0, 15).map(t => ({
    id: t.id,
    type: t.type,
    amount: parseFloat(t.amount) || 0,
    categoryId: t.categoryId,
    subCategoryId: t.subCategoryId || null,
    note: t.note || '',
    date: t.date,
    fromWalletId: t.fromWalletId || null,
    toWalletId: t.toWalletId || null,
    spendingNature: t.spendingNature || null
  }));

  return {
    metrics: {
      totalIncome: Number(totalIncome.toFixed(2)),
      totalSpending: Number(totalSpending.toFixed(2)),
      netCashFlow: Number(netCashFlow.toFixed(2)),
      averageExpense: Number(averageExpense.toFixed(2)),
      averageIncome: Number(averageIncome.toFixed(2)),
      transactionCount: transactions.length
    },
    recentTransactions: recent
  };
}
