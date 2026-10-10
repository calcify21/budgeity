import React, { useMemo } from "react";
import { Transaction } from "../../types";
import { useData } from "../../context/DataContext";
import { computeSpendingPersonality, excludeTransfers, computeBudgetComplianceScore } from "../../utils/analyticsEngine";
import { Sparkles, PiggyBank, PartyPopper, Zap, ClipboardList, Scale, Compass, type LucideIcon } from "lucide-react";
import Tooltip from "../Tooltip";

interface Props {
  transactions: Transaction[];
}

const personalityIcons: Record<string, LucideIcon> = {
  "The Saver": PiggyBank,
  "The Weekend Spender": PartyPopper,
  "The Impulse Buyer": Zap,
  "The Planner": ClipboardList,
  "The Balanced Spender": Scale,
  "The Explorer": Compass,
};

const personalityGradients: Record<string, { from: string; to: string; text: string; badge: string }> = {
  "The Saver":           { from: "from-emerald-500/10", to: "to-teal-500/5",  text: "text-emerald-600 dark:text-emerald-400", badge: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300" },
  "The Weekend Spender": { from: "from-amber-500/10",   to: "to-orange-500/5", text: "text-amber-600 dark:text-amber-400",   badge: "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300" },
  "The Impulse Buyer":   { from: "from-rose-500/10",    to: "to-pink-500/5",  text: "text-rose-600 dark:text-rose-400",    badge: "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300" },
  "The Planner":         { from: "from-blue-500/10",    to: "to-indigo-500/5", text: "text-blue-600 dark:text-blue-400",   badge: "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300" },
  "The Balanced Spender":{ from: "from-violet-500/10",  to: "to-purple-500/5", text: "text-violet-600 dark:text-violet-400", badge: "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300" },
  "The Explorer":        { from: "from-slate-500/10",   to: "to-zinc-500/5",  text: "text-slate-600 dark:text-slate-400",  badge: "bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-300" },
};

export const SpendingPersonality: React.FC<Props> = ({ transactions }) => {
  const { categories, budgets } = useData();

  const personality = useMemo(
    () => computeSpendingPersonality(transactions, categories, budgets),
    [transactions, categories, budgets],
  );

  // Compute trait scores for bars
  const traits = useMemo(() => {
    const real = excludeTransfers(transactions);
    const income = real.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
    const expense = real.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
    const savingsRate = income > 0 ? Math.max(0, Math.min(100, Math.round(((income - expense) / income) * 100))) : 0;

    const expenseTxs = real.filter((t) => t.type === "expense");
    const weekendSpend = expenseTxs.filter((t) => { const d = new Date(t.date).getDay(); return d === 0 || d === 6; }).reduce((s, t) => s + t.amount, 0);
    const weekendPct = expense > 0 ? Math.round((weekendSpend / expense) * 100) : 0;

    const smallTxs = expenseTxs.filter((t) => t.amount <= 200);
    const impulsePct = expenseTxs.length > 0 ? Math.round((smallTxs.length / expenseTxs.length) * 100) : 0;

    const complianceVal = computeBudgetComplianceScore(real, budgets, categories);

    return [
      { label: "Savings Rate",      value: savingsRate, color: "bg-emerald-500", good: true },
      { label: "Budget Compliance", value: Math.round(complianceVal), color: "bg-blue-500", good: true },
      { label: "Weekend Spending",  value: weekendPct, color: "bg-amber-500", good: false },
      { label: "Impulse Purchases", value: impulsePct, color: "bg-rose-500", good: false },
    ];
  }, [transactions, categories]);

  const gradients = personalityGradients[personality.type] || personalityGradients["The Explorer"];
  const PersonalityIcon = personalityIcons[personality.type] || Compass;

  if (transactions.filter((t) => t.type === "expense").length < 5) {
    return (
      <div className="glass-card flex flex-col items-center justify-center min-h-[220px] h-full rounded-[2rem] p-8 text-center">
        <div className="w-14 h-14 rounded-full bg-slate-100 dark:bg-white/5 flex items-center justify-center mb-4">
          <Sparkles size={24} className="text-slate-300 dark:text-white/20" />
        </div>
        <p className="text-sm font-semibold text-slate-500 dark:text-zinc-400 max-w-[200px]">
          Add at least 5 expense transactions to discover your spending personality.
        </p>
      </div>
    );
  }

  return (
    <Tooltip content="Your spending personality is calculated from savings rate, weekend spending patterns, impulse purchase frequency, and budget compliance.">
      <div className={`glass-card rounded-[2rem] p-6 bg-gradient-to-br ${gradients.from} ${gradients.to}`}>
        {/* Header */}
        <div className="flex items-center gap-2 mb-5">
          <Sparkles size={18} className="text-violet-500" />
          <h3 className="text-sm font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">
            Spending Personality
          </h3>
        </div>

        {/* Personality Display */}
        <div className="flex items-center gap-4 mb-6">
          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${gradients.badge}`}>
            <PersonalityIcon size={28} />
          </div>
          <div className="flex-1 min-w-0">
            <span className={`inline-block text-xs font-bold px-2.5 py-1 rounded-full mb-2 ${gradients.badge}`}>
              {personality.type}
            </span>
            <p className="text-sm text-slate-600 dark:text-zinc-300 leading-relaxed">
              {personality.description}
            </p>
          </div>
        </div>

        {/* Trait Bars */}
        <div className="space-y-2.5">
          {traits.map((trait) => (
            <div key={trait.label}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-zinc-400">{trait.label}</span>
                <span className={`text-[11px] font-bold ${trait.good ? (trait.value >= 50 ? "text-emerald-500" : "text-slate-400") : (trait.value >= 50 ? "text-rose-500" : "text-slate-400")}`}>
                  {trait.value}%
                </span>
              </div>
              <div className="h-1.5 bg-slate-200 dark:bg-white/10 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${trait.color}`}
                  style={{ width: `${trait.value}%`, opacity: 0.8 }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </Tooltip>
  );
};
