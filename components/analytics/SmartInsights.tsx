import React, { useMemo } from "react";
import { Transaction } from "../../types";
import { useData } from "../../context/DataContext";
import { generateSmartInsights } from "../../utils/analyticsEngine";
import {
  Lightbulb,
  TrendingUp,
  TrendingDown,
  CalendarCheck2,
  PiggyBank,
  AlertTriangle,
  Target,
  Zap,
  Star,
  BarChart3,
} from "lucide-react";
import Tooltip from "../Tooltip";

interface Props {
  transactions: Transaction[];
}

// Assign an icon and accent colour to each insight based on keywords
const classifyInsight = (text: string): { icon: React.FC<any>; accentColor: string; bgColor: string } => {
  const lower = text.toLowerCase();

  if (lower.includes("sav") && (lower.includes("great") || lower.includes("improv") || lower.includes("rate"))) {
    return { icon: PiggyBank, accentColor: "text-emerald-500", bgColor: "bg-emerald-500/10" };
  }
  if (lower.includes("increas") || lower.includes("up ") || lower.includes("spike")) {
    return { icon: TrendingUp, accentColor: "text-rose-500", bgColor: "bg-rose-500/10" };
  }
  if (lower.includes("decreas") || lower.includes("less") || lower.includes("down")) {
    return { icon: TrendingDown, accentColor: "text-emerald-500", bgColor: "bg-emerald-500/10" };
  }
  if (lower.includes("no-spend") || lower.includes("no spend")) {
    return { icon: CalendarCheck2, accentColor: "text-sky-500", bgColor: "bg-sky-500/10" };
  }
  if (lower.includes("budget") && lower.includes("used")) {
    return { icon: AlertTriangle, accentColor: "text-amber-500", bgColor: "bg-amber-500/10" };
  }
  if (lower.includes("goal")) {
    return { icon: Target, accentColor: "text-violet-500", bgColor: "bg-violet-500/10" };
  }
  if (lower.includes("friday") || lower.includes("saturday") || lower.includes("sunday") || lower.includes("monday")) {
    return { icon: Zap, accentColor: "text-indigo-500", bgColor: "bg-indigo-500/10" };
  }
  if (lower.includes("top") || lower.includes("most")) {
    return { icon: Star, accentColor: "text-amber-500", bgColor: "bg-amber-500/10" };
  }
  if (lower.includes("spend")) {
    return { icon: BarChart3, accentColor: "text-brand-500", bgColor: "bg-brand-500/10" };
  }
  return { icon: Lightbulb, accentColor: "text-amber-500", bgColor: "bg-amber-500/10" };
};

export const SmartInsights: React.FC<Props> = ({ transactions }) => {
  const { categories, budgets, wallets } = useData();

  const insights = useMemo(
    () => generateSmartInsights(transactions, categories, budgets, wallets),
    [transactions, categories, budgets, wallets],
  );

  const isEmpty = transactions.filter((t) => t.type === "expense").length === 0;

  return (
    <Tooltip content="Automated financial insights generated from your transaction patterns">
      <div className="glass-card flex flex-col h-full rounded-[2rem] p-6">
        {/* Header */}
        <div className="flex items-center gap-2 mb-5">
          <div className="w-8 h-8 rounded-xl bg-amber-500/10 flex items-center justify-center">
            <Lightbulb size={16} className="text-amber-500" />
          </div>
          <h3 className="text-sm font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">
            Smart Insights
          </h3>
          <span className="ml-auto text-[10px] font-bold text-slate-400 dark:text-zinc-500 bg-slate-100 dark:bg-white/5 px-2 py-0.5 rounded-full">
            {insights.length} insight{insights.length !== 1 ? "s" : ""}
          </span>
        </div>

        {isEmpty ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-8 space-y-3">
            <div className="w-14 h-14 rounded-full bg-slate-100 dark:bg-white/5 flex items-center justify-center">
              <Lightbulb size={24} className="text-slate-300 dark:text-white/20" />
            </div>
            <p className="text-sm font-semibold text-slate-500 dark:text-zinc-400 max-w-[200px]">
              No transactions yet. Start adding expenses to see smart insights.
            </p>
          </div>
        ) : (
          <div className="flex-1 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 content-start">
            {insights.map((insight, i) => {
              const { icon: Icon, accentColor, bgColor } = classifyInsight(insight);
              return (
                <div
                  key={i}
                  className="flex items-start gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/50 dark:border-white/5 hover:border-slate-300 dark:hover:border-white/10 hover:shadow-sm transition-all duration-200 group"
                >
                  <div className={`w-8 h-8 rounded-xl ${bgColor} flex items-center justify-center shrink-0 mt-0.5 group-hover:scale-110 transition-transform`}>
                    <Icon size={15} className={accentColor} />
                  </div>
                  <p className="text-sm font-medium text-slate-700 dark:text-zinc-200 leading-relaxed">
                    {insight}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Tooltip>
  );
};
