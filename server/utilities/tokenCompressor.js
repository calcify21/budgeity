/**
 * Compresses raw transaction arrays from Firestore and computes deterministic
 * financial metrics, monthly totals, category totals, wallet/category groupings,
 * and keyword-matched transactions in JS so the AI is both fast and exact.
 */
export function compressTransactions(
  transactions,
  categories = [],
  searchHint = "",
  wallets = [],
) {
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
      walletBreakdown: {},
      recentTransactions: [],
    };
  }

  const categoryMap = {};
  (categories || []).forEach((c) => {
    categoryMap[c.id] = c.name;
  });

  const walletMap = {};
  (wallets || []).forEach((w) => {
    walletMap[w.id] = w.name;
  });

  let totalIncome = 0;
  let totalSpending = 0;
  let incomeCount = 0;
  let expenseCount = 0;
  const monthlyTotals = {};
  const categoryTotals = {};
  const walletBreakdown = {};

  const ensureWalletGroup = (walletName) => {
    if (!walletBreakdown[walletName]) {
      walletBreakdown[walletName] = {
        income: 0,
        spending: 0,
        net: 0,
        count: 0,
        byCategory: {},
      };
    }
    return walletBreakdown[walletName];
  };

  transactions.forEach((t) => {
    const amt = parseFloat(t.amount) || 0;
    const monthKey =
      typeof t.date === "string" && /^\d{4}-\d{2}/.test(t.date)
        ? t.date.slice(0, 7)
        : "unknown";
    const catName = categoryMap[t.categoryId] || t.categoryId || "Uncategorized";

    if (!monthlyTotals[monthKey]) {
      monthlyTotals[monthKey] = { income: 0, spending: 0, net: 0, count: 0 };
    }
    monthlyTotals[monthKey].count++;

    const primaryWalletId =
      t.type === "income" ? t.toWalletId : t.fromWalletId || t.toWalletId;
    const walletName = walletMap[primaryWalletId] || primaryWalletId || "Unassigned";
    const wg = ensureWalletGroup(walletName);
    wg.count++;
    if (!wg.byCategory[catName]) {
      wg.byCategory[catName] = { income: 0, spending: 0, count: 0 };
    }
    wg.byCategory[catName].count++;

    if (t.type === "income") {
      totalIncome += amt;
      incomeCount++;
      monthlyTotals[monthKey].income += amt;
      wg.income += amt;
      wg.byCategory[catName].income += amt;
    } else if (t.type === "expense") {
      totalSpending += amt;
      expenseCount++;
      monthlyTotals[monthKey].spending += amt;
      categoryTotals[catName] = (categoryTotals[catName] || 0) + amt;
      wg.spending += amt;
      wg.byCategory[catName].spending += amt;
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

  Object.keys(walletBreakdown).forEach((wn) => {
    const wg = walletBreakdown[wn];
    wg.income = Number(wg.income.toFixed(2));
    wg.spending = Number(wg.spending.toFixed(2));
    wg.net = Number((wg.income - wg.spending).toFixed(2));
    Object.keys(wg.byCategory).forEach((cn) => {
      wg.byCategory[cn].income = Number(wg.byCategory[cn].income.toFixed(2));
      wg.byCategory[cn].spending = Number(wg.byCategory[cn].spending.toFixed(2));
    });
  });

  const netCashFlow = totalIncome - totalSpending;
  const averageIncome = incomeCount > 0 ? totalIncome / incomeCount : 0;
  const averageExpense = expenseCount > 0 ? totalSpending / expenseCount : 0;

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
    categoryName: categoryMap[t.categoryId] || t.categoryId || "Uncategorized",
    subCategoryId: t.subCategoryId || null,
    note: t.note || "",
    date: t.date,
    fromWalletId: t.fromWalletId || null,
    toWalletId: t.toWalletId || null,
  });

  const recent = sorted.slice(0, 20);
  const includedIds = new Set(recent.map((t) => t.id));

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
        if (extraCount >= 15) break;
        const haystack =
          `${t.note || ""} ${categoryMap[t.categoryId] || ""} ${t.amount || ""} ${t.date || ""} ${t.type || ""}`.toLowerCase();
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
    walletBreakdown,
    recentTransactions: recent.map(formatTx),
  };
}

const STOP_WORDS = new Set([
  "the", "and", "for", "from", "with", "that", "this", "what", "how", "much",
  "did", "spend", "spent", "have", "add", "delete", "remove", "erase", "clear",
  "update", "edit", "change", "wallet", "account", "expense", "income", "transfer",
  "today", "yesterday", "month", "year", "all", "my", "please", "can", "you",
]);
