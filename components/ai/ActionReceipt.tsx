import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  ChevronRight,
  Trash2,
  Check,
  AlertTriangle,
} from "lucide-react";
import { cn } from "../../utils";
import Tooltip from "../Tooltip";
import type { ActionReceiptData, DeleteTarget } from "./types";

interface ActionReceiptProps {
  receipts: ActionReceiptData[];
  formatAmount: (amount: number) => string;
}

export const ActionReceipts: React.FC<ActionReceiptProps> = ({
  receipts,
  formatAmount,
}) => {
  const navigate = useNavigate();
  if (!receipts.length) return null;

  return (
    <div className="mt-2.5 space-y-1.5">
      {receipts.map((r, idx) => {
        const isIncome = r.type === "income";
        const isTransfer = r.type === "transfer";
        const Icon = isIncome
          ? ArrowDownLeft
          : isTransfer
            ? ArrowLeftRight
            : ArrowUpRight;
        const canOpen = Boolean(r.id);

        const rowContent = (
          <>
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={cn(
                  "w-7 h-7 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover/receipt:scale-105",
                  isIncome
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    : isTransfer
                      ? "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
                      : "bg-rose-500/10 text-rose-600 dark:text-rose-400",
                )}
              >
                <Icon size={14} />
              </span>
              <div className="min-w-0 text-left">
                <div className="font-semibold text-slate-800 dark:text-zinc-100 truncate">
                  {r.note || (r.action === "UPDATE" ? "Updated entry" : r.type)}
                </div>
                <div className="text-slate-400 dark:text-zinc-500 text-[11px] truncate">
                  {[r.categoryName, r.walletName, r.date].filter(Boolean).join(" · ")}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span
                className={cn(
                  "font-bold tabular-nums",
                  isIncome
                    ? "text-emerald-600 dark:text-emerald-400"
                    : isTransfer
                      ? "text-indigo-600 dark:text-indigo-400"
                      : "text-rose-600 dark:text-rose-400",
                )}
              >
                {isIncome ? "+" : isTransfer ? "" : "-"}
                {formatAmount(r.amount)}
              </span>
              {canOpen && (
                <ChevronRight
                  size={14}
                  className="text-slate-400 group-hover/receipt:text-brand-500 group-hover/receipt:translate-x-0.5 transition-all"
                />
              )}
            </div>
          </>
        );

        const rowClasses =
          "group/receipt w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl bg-slate-100/75 dark:bg-zinc-900/75 border border-transparent hover:border-slate-200/80 dark:hover:border-zinc-700/80 hover:bg-white dark:hover:bg-zinc-900 text-xs transition-all";

        return (
          <motion.div
            key={r.id || idx}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.04, duration: 0.2, ease: "easeOut" }}
          >
            {canOpen ? (
              <Tooltip content="Open transaction" side="top" className="w-full block">
                <button
                  type="button"
                  onClick={() => navigate(`/transactions?tx=${encodeURIComponent(r.id!)}`)}
                  className={cn(rowClasses, "cursor-pointer")}
                >
                  {rowContent}
                </button>
              </Tooltip>
            ) : (
              <div className={rowClasses}>{rowContent}</div>
            )}
          </motion.div>
        );
      })}
    </div>
  );
};

interface BatchDeleteCardProps {
  targets: DeleteTarget[];
  formatAmount: (amount: number) => string;
  onConfirm: (selectedIds: string[]) => void;
  onCancel: () => void;
  disabled?: boolean;
}

export const BatchDeleteCard: React.FC<BatchDeleteCardProps> = ({
  targets,
  formatAmount,
  onConfirm,
  onCancel,
  disabled,
}) => {
  const [selected, setSelected] = useState<string[]>(() => targets.map((t) => t.id));

  const toggle = (id: string) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -4, scale: 0.985 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      className="mt-3 p-3.5 rounded-2xl bg-rose-500/5 dark:bg-rose-500/10 border border-rose-500/20 space-y-2.5"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400">
          <AlertTriangle size={14} />
          <span>
            Confirm deletion ({selected.length}/{targets.length})
          </span>
        </div>
      </div>

      <div className="space-y-1.5">
        {targets.map((t) => {
          const checked = selected.includes(t.id);
          const isIncome = t.type === "income";
          const isTransfer = t.type === "transfer";
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => toggle(t.id)}
              className={cn(
                "w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-left text-xs transition-all cursor-pointer active:scale-[0.99]",
                checked
                  ? "bg-white/90 dark:bg-zinc-900/90 text-slate-800 dark:text-zinc-100"
                  : "bg-transparent opacity-55 text-slate-500 dark:text-zinc-400",
              )}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={cn(
                    "w-4 h-4 rounded-md border flex items-center justify-center shrink-0 transition-colors",
                    checked
                      ? "bg-rose-500 border-rose-500 text-white"
                      : "border-slate-300 dark:border-zinc-700",
                  )}
                >
                  {checked && <Check size={11} strokeWidth={3} />}
                </span>
                <div className="min-w-0">
                  <div className="font-semibold truncate">
                    {t.note || "Untitled transaction"}
                  </div>
                  <div className="text-[11px] text-slate-400 dark:text-zinc-500 truncate">
                    {[t.type, t.categoryName, t.walletName, t.date]
                      .filter(Boolean)
                      .join(" · ")}
                  </div>
                </div>
              </div>
              <span
                className={cn(
                  "font-bold tabular-nums shrink-0",
                  isIncome
                    ? "text-emerald-600 dark:text-emerald-400"
                    : isTransfer
                      ? "text-indigo-600 dark:text-indigo-400"
                      : "text-rose-600 dark:text-rose-400",
                )}
              >
                {isIncome ? "+" : isTransfer ? "" : "-"}
                {formatAmount(t.amount)}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex gap-2 pt-1">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 py-2 text-xs font-semibold rounded-xl bg-white/80 dark:bg-zinc-900 text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={disabled || selected.length === 0}
          onClick={() => onConfirm(selected)}
          className="flex-1 py-2 text-xs font-semibold rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-40 disabled:cursor-not-allowed text-white flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <Trash2 size={13} />
          <span>
            Delete {selected.length === 1 ? "1 item" : `${selected.length} items`}
          </span>
        </button>
      </div>
    </motion.div>
  );
};
