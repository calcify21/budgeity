import React, { useMemo, useEffect, useState } from "react";
import { useData } from "../../context/DataContext";
import {
  computeFinancialHealthScore,
  HealthScoreBreakdown,
} from "../../utils/analyticsEngine";
import Tooltip from "../Tooltip";
import { ShieldCheck, TrendingUp, Target, Zap, PiggyBank, BarChart3 } from "lucide-react";

interface Props {
  transactions: any[];
}

const scoreColors: Record<string, { text: string; bg: string; badge: string; hex: string }> = {
  Poor:      { text: "text-rose-500",    bg: "bg-rose-500/10",    badge: "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-400",    hex: "#ef4444" },
  Fair:      { text: "text-amber-500",   bg: "bg-amber-500/10",   badge: "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400",   hex: "#f59e0b" },
  Good:      { text: "text-blue-500",    bg: "bg-blue-500/10",    badge: "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400",    hex: "#3b82f6" },
  Excellent: { text: "text-emerald-500", bg: "bg-emerald-500/10", badge: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400", hex: "#10b981" },
};

const breakdownIcons: Record<string, React.ElementType> = {
  "Savings Rate":      PiggyBank,
  "Budget Compliance": Target,
  "Spending Stability": Zap,
  "Goal Progress":     TrendingUp,
  "Expense Ratio":     BarChart3,
};

const ScoreRing: React.FC<{ score: number; color: string; size?: number }> = ({
  score,
  color,
  size = 144,
}) => {
  const [animatedScore, setAnimatedScore] = useState(0);
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (animatedScore / 100) * circumference;

  useEffect(() => {
    const timer = setTimeout(() => {
      setAnimatedScore(score);
    }, 100);
    return () => clearTimeout(timer);
  }, [score]);

  return (
    <svg width={size} height={size} className="transform -rotate-90" style={{ filter: `drop-shadow(0 0 12px ${color}44)` }}>
      {/* Track */}
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke="currentColor"
        className="text-slate-200 dark:text-white/8"
        strokeWidth={strokeWidth}
        fill="none"
      />
      {/* Progress */}
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke={color}
        strokeWidth={strokeWidth}
        fill="none"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        style={{ transition: "stroke-dashoffset 1.2s cubic-bezier(0.4, 0, 0.2, 1)" }}
      />
    </svg>
  );
};

export const FinancialHealthScore: React.FC<Props> = ({ transactions }) => {
  const { budgets, goals, categories } = useData();

  const score: HealthScoreBreakdown = useMemo(
    () => computeFinancialHealthScore(transactions, budgets, goals, categories),
    [transactions, budgets, goals, categories],
  );

  const colors = scoreColors[score.label] || scoreColors.Fair;

  if (transactions.length === 0) {
    return (
      <div className="glass-card flex flex-col items-center justify-center min-h-[220px] h-full rounded-[2rem] p-8 text-center">
        <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-white/5 flex items-center justify-center mb-4">
          <ShieldCheck size={28} className="text-slate-300 dark:text-white/20" />
        </div>
        <p className="text-sm font-semibold text-slate-500 dark:text-zinc-400">
          Add transactions to see your Financial Health Score.
        </p>
      </div>
    );
  }

  const breakdown = [
    { label: "Savings Rate",      value: score.savingsRate,     max: 30 },
    { label: "Budget Compliance", value: score.budgetCompliance, max: 25 },
    { label: "Spending Stability",value: score.spendingStability,max: 15 },
    { label: "Goal Progress",     value: score.goalProgress,    max: 15 },
    { label: "Expense Ratio",     value: score.expenseRatio,    max: 15 },
  ];

  return (
    <Tooltip content="A composite score (0–100) based on savings rate, budget compliance, spending stability, goal progress, and expense ratio.">
      <div className="glass-card flex flex-col h-full rounded-[2rem] p-6 overflow-hidden relative">
        {/* Ambient glow */}
        <div
          className="absolute -top-12 -right-12 w-40 h-40 rounded-full opacity-10 blur-3xl pointer-events-none"
          style={{ backgroundColor: colors.hex }}
        />

        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <ShieldCheck size={18} className={colors.text} />
            <h3 className="text-sm font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">
              Financial Health
            </h3>
          </div>
          <span className={`text-xs font-bold px-3 py-1 rounded-full ${colors.badge}`}>
            {score.label}
          </span>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex flex-col sm:flex-row items-center gap-6 w-full">
          {/* Score Ring */}
          <div className="relative shrink-0">
            <ScoreRing score={score.total} color={colors.hex} size={144} />
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-4xl font-extrabold" style={{ color: colors.hex }}>
                {score.total}
              </span>
              <span className="text-[11px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">
                / 100
              </span>
            </div>
          </div>

          {/* Breakdown Bars */}
          <div className="flex-1 space-y-2.5 w-full">
            {breakdown.map((item) => {
              const Icon = breakdownIcons[item.label];
              const pct = Math.round((item.value / item.max) * 100);
              return (
                <div key={item.label} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      {Icon && <Icon size={11} className="text-slate-400" />}
                      <span className="text-[11px] font-semibold text-slate-500 dark:text-zinc-400">
                        {item.label}
                      </span>
                    </div>
                    <span className="text-[11px] font-bold" style={{ color: colors.hex }}>
                      {item.value}/{item.max}
                    </span>
                  </div>
                  <div className="h-1.5 bg-slate-200 dark:bg-white/10 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: colors.hex,
                        opacity: 0.85,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Tooltip>
  );
};
