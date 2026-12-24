import React, { useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  Trash2,
  Check,
  AlertTriangle,
} from "lucide-react";
import { cn } from "../../utils";
import type { ActionReceiptData, DeleteTarget } from "./types";

interface ActionReceiptProps {
  receipts: ActionReceiptData[];
  formatAmount: (amount: number) => string;
}

export const ActionReceipts: React.FC<ActionReceiptProps> = ({
  receipts,
  formatAmount,
}) => {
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

        return (
          <div
            key={r.id || idx}
            className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-100/70 dark:bg-zinc-900/70 text-xs"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={cn(
                  "w-6 h-6 rounded-lg flex items-center justify-center shrink-0",
                  isIncome
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    : isTransfer
                      ? "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
                      : "bg-rose-500/10 text-rose-600 dark:text-rose-400",
                )}
              >
                <Icon size={13} />
              </span>
              <div className="min-w-0">
                <span className="font-semibold text-slate-800 dark:text-zinc-100 truncate">
                  {r.note || (r.action === "UPDATE" ? "Updated entry" : r.type)}
                </span>
                <span className="text-slate-400 dark:text-zinc-500 ml-1.5 text-[11px]">
                  {[r.categoryName, r.walletName, r.date].filter(Boolean).join(" · ")}
                </span>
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
              {formatAmount(r.amount)}
            </span>
          </div>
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
    <div className="mt-3 p-3.5 rounded-2xl bg-rose-500/5 dark:bg-rose-500/10 border border-rose-500/20 space-y-2.5">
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
                "w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-left text-xs transition-colors cursor-pointer",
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
    </div>
  );
};
