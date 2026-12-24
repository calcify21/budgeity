/**
 * Compresses raw transaction arrays from Firestore and computes deterministic
 * financial metrics, monthly totals, category totals, and keyword-matched
 * transactions in JS so the AI never misses older entries or hallucinates math.
 */
export function compressTransactions(transactions, categories = [], searchHint = "") {
  if (!Array.isArray(transactions)) {
    return {
      metrics: {
        totalIncome: 0,
        totalSpending: 0,
        netCashFlow: 0,
        averageExpense: 0,
        averageIncome: 0,
        transactionCount: 0,
      },
      monthlyTotals: {},
      categoryTotals: {},
      recentTransactions: [],
    };
  }

  const categoryMap = {};
  (categories || []).forEach((c) => {
    categoryMap[c.id] = c.name;
  });

  let totalIncome = 0;
  let totalSpending = 0;
  let incomeCount = 0;
  let expenseCount = 0;
  const monthlyTotals = {};
  const categoryTotals = {};

  transactions.forEach((t) => {
    const amt = parseFloat(t.amount) || 0;
    const monthKey =
      typeof t.date === "string" && /^\d{4}-\d{2}/.test(t.date)
        ? t.date.slice(0, 7)
        : "unknown";
    const catName = categoryMap[t.categoryId] || t.categoryId || "uncategorized";

    if (!monthlyTotals[monthKey]) {
      monthlyTotals[monthKey] = { income: 0, spending: 0, net: 0, count: 0 };
    }
    monthlyTotals[monthKey].count++;

    if (t.type === "income") {
      totalIncome += amt;
      incomeCount++;
      monthlyTotals[monthKey].income += amt;
    } else if (t.type === "expense") {
      totalSpending += amt;
      expenseCount++;
      monthlyTotals[monthKey].spending += amt;
      categoryTotals[catName] = (categoryTotals[catName] || 0) + amt;
    }
  });

  Object.keys(monthlyTotals).forEach((m) => {
    monthlyTotals[m].income = Number(monthlyTotals[m].income.toFixed(2));
    monthlyTotals[m].spending = Number(monthlyTotals[m].spending.toFixed(2));
    monthlyTotals[m].net = Number(
      (monthlyTotals[m].income - monthlyTotals[m].spending).toFixed(2),
    );
  });

  Object.keys(categoryTotals).forEach((c) => {
    categoryTotals[c] = Number(categoryTotals[c].toFixed(2));
  });

  const netCashFlow = totalIncome - totalSpending;
  const averageIncome = incomeCount > 0 ? totalIncome / incomeCount : 0;
  const averageExpense = expenseCount > 0 ? totalSpending / expenseCount : 0;

  // Sort by date descending (most recent first)
  const sorted = [...transactions].sort((a, b) => {
    const dateA = new Date(a.date || 0).getTime() || 0;
    const dateB = new Date(b.date || 0).getTime() || 0;
    return dateB - dateA;
  });

  const formatTx = (t) => ({
    id: t.id,
    type: t.type,
    amount: parseFloat(t.amount) || 0,
    categoryId: t.categoryId,
    categoryName: categoryMap[t.categoryId] || t.categoryId || "uncategorized",
    subCategoryId: t.subCategoryId || null,
    note: t.note || "",
    date: t.date,
    fromWalletId: t.fromWalletId || null,
    toWalletId: t.toWalletId || null,
  });

  // Always include top 25 most recent transactions
  const recent = sorted.slice(0, 25);
  const includedIds = new Set(recent.map((t) => t.id));

  // Also include up to 20 older transactions matching words from the user prompt
  if (searchHint && typeof searchHint === "string") {
    const keywords = searchHint
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));

    if (keywords.length > 0) {
      let extraCount = 0;
      for (const t of sorted) {
        if (includedIds.has(t.id)) continue;
        if (extraCount >= 20) break;
        const haystack = `${t.note || ""} ${categoryMap[t.categoryId] || ""} ${t.amount || ""} ${t.date || ""} ${t.type || ""}`.toLowerCase();
        if (keywords.some((kw) => haystack.includes(kw))) {
          recent.push(t);
          includedIds.add(t.id);
          extraCount++;
        }
      }
    }
  }

  return {
    metrics: {
      totalIncome: Number(totalIncome.toFixed(2)),
      totalSpending: Number(totalSpending.toFixed(2)),
      netCashFlow: Number(netCashFlow.toFixed(2)),
      averageExpense: Number(averageExpense.toFixed(2)),
      averageIncome: Number(averageIncome.toFixed(2)),
      transactionCount: transactions.length,
    },
    monthlyTotals,
    categoryTotals,
    recentTransactions: recent.map(formatTx),
  };
}

const STOP_WORDS = new Set([
  "the", "and", "for", "from", "with", "that", "this", "what", "how", "much",
  "did", "spend", "spent", "have", "add", "delete", "remove", "erase", "clear",
  "update", "edit", "change", "wallet", "account", "expense", "income", "transfer",
  "today", "yesterday", "month", "year", "all", "my", "please", "can", "you",
]);
