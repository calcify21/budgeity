import React, { useMemo } from "react";
import { Transaction, Category } from "../../types";
import { useData } from "../../context/DataContext";
import { excludeTransfers } from "../../utils/analyticsEngine";
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  PiggyBank,
  Percent,
  BarChart3,
  CalendarDays,
  Crown,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
} from "lucide-react";
import Tooltip from "../Tooltip";

interface Props {
  transactions: Transaction[];
  onDrillDown?: (filters: { category?: string; type?: string; wallet?: string }) => void;
}

const computeStats = (txs: Transaction[], categories: Category[]) => {
  const real = excludeTransfers(txs);
  const expenses = real.filter((t) => t.type === "expense");
  const incomes = real.filter((t) => t.type === "income");

  const totalIncome = incomes.reduce((s, t) => s + t.amount, 0);
  const totalExpense = expenses.reduce((s, t) => s + t.amount, 0);
  const netSavings = totalIncome - totalExpense;
  const savingsRate = totalIncome > 0 ? (netSavings / totalIncome) * 100 : 0;
  const expenseRatio = totalIncome > 0 ? (totalExpense / totalIncome) * 100 : 0;

  // Top category
  const catTotals: Record<string, number> = {};
  expenses.forEach((t) => {
    catTotals[t.categoryId] = (catTotals[t.categoryId] || 0) + t.amount;
  });
  let topCatId = "";
  let maxCatAmount = 0;
  Object.entries(catTotals).forEach(([id, amount]) => {
    if (amount > maxCatAmount) { maxCatAmount = amount; topCatId = id; }
  });
  const topCategory = categories.find((c) => c.id === topCatId)?.name || "—";

  // Peak spending day
  const dayTotals: Record<string, number> = {};
  expenses.forEach((t) => {
    const key = new Date(t.date).toISOString().slice(0, 10);
    dayTotals[key] = (dayTotals[key] || 0) + t.amount;
  });
  let peakDay = "—";
  let peakAmount = 0;
  Object.entries(dayTotals).forEach(([dateStr, amount]) => {
    if (amount > peakAmount) {
      peakAmount = amount;
      peakDay = new Date(dateStr).toLocaleDateString("en-US", { month: "short", day: "numeric" });
    }
  });

  return { totalIncome, totalExpense, netSavings, savingsRate: Math.round(savingsRate * 10) / 10, expenseRatio: Math.round(expenseRatio * 10) / 10, topCategory, topCategoryId: topCatId, peakDay, peakAmount };
};

const TrendPill: React.FC<{ pct: number; inverse?: boolean }> = ({ pct, inverse = false }) => {
  if (pct === 0) return <span className="flex items-center gap-0.5 text-[10px] font-bold text-slate-400"><Minus size={10} />0%</span>;
  const positive = inverse ? pct < 0 : pct > 0;
  return (
    <span className={`flex items-center gap-0.5 text-[10px] font-bold ${positive ? "text-emerald-500" : "text-rose-500"}`}>
      {positive ? <ArrowUpRight size={10} /> : <ArrowDownRight size={10} />}
      {Math.abs(pct).toFixed(1)}%
    </span>
  );
};

export const SummaryCards: React.FC<Props> = ({ transactions, onDrillDown }) => {
  const { categories, formatAmount, transactions: allTransactions } = useData();

  const stats = useMemo(() => computeStats(transactions, categories), [transactions, categories]);

  // Compute previous period for trend (rough: use all transactions before the current set)
  const prevStats = useMemo(() => {
    if (!allTransactions || allTransactions.length === 0) return null;
    // Determine date range of current filtered set
    if (transactions.length === 0) return null;
    const dates = transactions.map((t) => new Date(t.date).getTime()).sort((a, b) => a - b);
    const rangeStart = dates[0];
    const rangeEnd = dates[dates.length - 1];
    const duration = rangeEnd - rangeStart;
    const prevStart = rangeStart - duration - 86400000;
    const prevEnd = rangeStart - 1;
    const prevTxs = allTransactions.filter((t) => {
      const ts = new Date(t.date).getTime();
      return ts >= prevStart && ts <= prevEnd;
    });
    if (prevTxs.length === 0) return null;
    return computeStats(prevTxs, categories);
  }, [transactions, allTransactions, categories]);

  const trendPct = (curr: number, prev: number | undefined) => {
    if (!prev || prev === 0) return 0;
    return Math.round(((curr - prev) / prev) * 100 * 10) / 10;
  };

  const cards = [
    {
      label: "Total Income",
      value: formatAmount(stats.totalIncome),
      icon: TrendingUp,
      color: "text-emerald-500",
      bg: "bg-emerald-500/10",
      border: "border-emerald-500/20",
      tooltip: "Sum of all income transactions in the selected period",
      trend: trendPct(stats.totalIncome, prevStats?.totalIncome),
      trendInverse: false,
      action: () => onDrillDown?.({ type: "income" }),
    },
    {
      label: "Total Expense",
      value: formatAmount(stats.totalExpense),
      icon: TrendingDown,
      color: "text-rose-500",
      bg: "bg-rose-500/10",
      border: "border-rose-500/20",
      tooltip: "Sum of all expense transactions (excludes transfers)",
      trend: trendPct(stats.totalExpense, prevStats?.totalExpense),
      trendInverse: true,
      action: () => onDrillDown?.({ type: "expense" }),
    },
    {
      label: "Net Savings",
      value: formatAmount(stats.netSavings),
      icon: PiggyBank,
      color: stats.netSavings >= 0 ? "text-emerald-500" : "text-rose-500",
      bg: stats.netSavings >= 0 ? "bg-emerald-500/10" : "bg-rose-500/10",
      border: stats.netSavings >= 0 ? "border-emerald-500/20" : "border-rose-500/20",
      tooltip: "Income minus Expenses for the selected period",
      trend: trendPct(stats.netSavings, prevStats?.netSavings),
      trendInverse: false,
      action: () => onDrillDown?.({}),
    },
    {
      label: "Savings Rate",
      value: `${stats.savingsRate}%`,
      icon: Percent,
      color: stats.savingsRate >= 20 ? "text-emerald-500" : stats.savingsRate >= 10 ? "text-amber-500" : "text-rose-500",
      bg: stats.savingsRate >= 20 ? "bg-emerald-500/10" : stats.savingsRate >= 10 ? "bg-amber-500/10" : "bg-rose-500/10",
      border: stats.savingsRate >= 20 ? "border-emerald-500/20" : stats.savingsRate >= 10 ? "border-amber-500/20" : "border-rose-500/20",
      tooltip: "Percentage of income saved (target: >20%)",
      trend: trendPct(stats.savingsRate, prevStats?.savingsRate),
      trendInverse: false,
      action: () => onDrillDown?.({ type: "income" }),
    },
    {
      label: "Expense Ratio",
      value: `${stats.expenseRatio}%`,
      icon: BarChart3,
      color: stats.expenseRatio <= 70 ? "text-emerald-500" : stats.expenseRatio <= 90 ? "text-amber-500" : "text-rose-500",
      bg: stats.expenseRatio <= 70 ? "bg-emerald-500/10" : stats.expenseRatio <= 90 ? "bg-amber-500/10" : "bg-rose-500/10",
      border: stats.expenseRatio <= 70 ? "border-emerald-500/20" : stats.expenseRatio <= 90 ? "border-amber-500/20" : "border-rose-500/20",
      tooltip: "Expenses as a percentage of income (lower is better)",
      trend: trendPct(stats.expenseRatio, prevStats?.expenseRatio),
      trendInverse: true,
      action: () => onDrillDown?.({ type: "expense" }),
    },
    {
      label: "Top Category",
      value: stats.topCategory,
      icon: Crown,
      color: "text-violet-500",
      bg: "bg-violet-500/10",
      border: "border-violet-500/20",
      tooltip: "Category with the highest total spending this period",
      trend: 0,
      trendInverse: false,
      action: () => stats.topCategoryId && onDrillDown?.({ category: stats.topCategoryId, type: "expense" }),
    },
    {
      label: "Peak Day",
      value: stats.peakDay,
      icon: CalendarDays,
      color: "text-sky-500",
      bg: "bg-sky-500/10",
      border: "border-sky-500/20",
      tooltip: `Highest single-day spending: ${formatAmount(stats.peakAmount)}`,
      trend: 0,
      trendInverse: false,
      action: () => onDrillDown?.({ type: "expense" }),
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3">
      {cards.map((card) => (
        <Tooltip key={card.label} content={card.tooltip} side="bottom">
          <div
            onClick={card.action}
            className={`glass-card rounded-2xl p-4 flex flex-col gap-3 border ${card.border} hover:scale-[1.03] hover:shadow-lg transition-all duration-200 ${onDrillDown ? "cursor-pointer" : "cursor-default"}`}
          >
            <div className="flex items-center justify-between">
              <div className={`w-8 h-8 rounded-xl ${card.bg} flex items-center justify-center`}>
                <card.icon size={15} className={card.color} />
              </div>
              {card.trend !== 0 && prevStats && (
                <TrendPill pct={card.trend} inverse={card.trendInverse} />
              )}
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wide mb-1">
                {card.label}
              </p>
              <p className={`text-base font-extrabold tracking-tight truncate ${card.color}`}>
                {card.value}
              </p>
            </div>
          </div>
        </Tooltip>
      ))}
    </div>
  );
};
