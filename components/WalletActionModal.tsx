import React, { useState } from "react";
import { useData } from "../context/DataContext";
import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, Trash2, X, AlertCircle } from "lucide-react";
import CustomSelect from "./CustomSelect";
import { cn } from "../utils";
import { useEscapeKey } from "../hooks/useEscapeKey";

// Cast motion component to avoid type issues in some environments
const MotionDiv = motion.div as any;

interface Props {
  isOpen: boolean;
  walletId: string;
  onClose: () => void;
}

type ActionOption = "move" | "delete" | "archive";

const WalletActionModal: React.FC<Props> = ({ isOpen, walletId, onClose }) => {
  const {
    wallets,
    transactions,
    recurringTransactions,
    deleteWalletWithTransactions,
    moveWalletTransactions,
    archiveWallet,
    formatAmount,
  } = useData();
  const [action, setAction] = useState<ActionOption>("move");
  const [targetWalletId, setTargetWalletId] = useState("");
  const [fallbackWalletId, setFallbackWalletId] = useState("");

  useEscapeKey(true, onClose);

  const wallet = wallets.find((w) => w.id === walletId);
  if (!wallet) return null;

  // Check if wallet is tied to standard automated isAutoPay / autoAdd records
  const autoPaySubscriptions = recurringTransactions.filter(
    (r) => r.walletId === walletId && r.isActive && r.autoAdd
  );
  const hasAutoPay = autoPaySubscriptions.length > 0;

  // Count linked transactions
  const linkedTxs = transactions.filter(
    (t) => t.fromWalletId === walletId || t.toWalletId === walletId,
  );
  const txCount = linkedTxs.length;

  // Filter wallets for move target / fallback (exclude current)
  const otherWallets = wallets.filter((w) => w.id !== walletId && !w.archived);

  const handleConfirm = () => {
    if (action === "move") {
      if (!targetWalletId) return;
      moveWalletTransactions(walletId, targetWalletId);
    } else if (action === "delete") {
      if (hasAutoPay && !fallbackWalletId) return;
      deleteWalletWithTransactions(walletId, fallbackWalletId || undefined);
    } else if (action === "archive") {
      archiveWallet(walletId, true);
    }
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[60] overflow-y-auto">
          <div className="flex min-h-full items-end justify-center p-0 sm:items-center sm:p-4">
            <MotionDiv
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-md"
              onClick={onClose}
            />
            <MotionDiv
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="relative w-full sm:max-w-lg bg-white dark:bg-zinc-900 sm:rounded-[2.5rem] rounded-t-[2.5rem] shadow-2xl overflow-hidden border border-slate-200 dark:border-white/10 flex flex-col max-h-[90vh] z-10 p-8"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold flex items-center gap-2">
                  <AlertTriangle className="text-amber-500" /> Manage Wallet
                  Deletion
                </h2>
                <button
                  onClick={onClose}
                  className="p-2 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-full transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="overflow-y-auto flex-1 custom-scrollbar">
                <div className="mb-6">
                  <p className="text-slate-600 dark:text-slate-300 font-medium text-lg">
                    This wallet contains{" "}
                    <strong className="text-brand-600 dark:text-brand-400">
                      {txCount} transaction{txCount !== 1 ? "s" : ""}
                    </strong>
                    .
                  </p>
                  <p className="text-slate-500 text-sm mt-1">
                    What would you like to do with them?
                  </p>
                </div>

                <div className="space-y-4 mb-8">
                  {/* Option A: Move */}
                  <div
                    onClick={() => otherWallets.length > 0 && setAction("move")}
                    className={cn(
                      "w-full text-left p-4 rounded-2xl border-2 transition-all relative cursor-pointer",
                      action === "move"
                        ? "border-brand-500 bg-brand-50 dark:bg-brand-900/10 ring-1 ring-brand-500"
                        : "border-slate-100 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-800",
                      otherWallets.length === 0 &&
                        "opacity-50 cursor-not-allowed",
                    )}
                  >
                    <div className="flex items-center gap-3 mb-1">
                      <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-600 flex items-center justify-center font-bold text-sm">
                        A
                      </div>
                      <span className="font-bold">Move transactions</span>
                      {action === "move" && (
                        <span className="ml-auto text-xs bg-brand-200 text-brand-800 px-2 py-0.5 rounded-full">
                          Recommended
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 pl-11">
                      Move history to another wallet, then delete this one.
                    </p>

                    {action === "move" && (
                      <div
                        className="mt-4 pl-11"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <CustomSelect
                          value={targetWalletId}
                          onChange={setTargetWalletId}
                          options={otherWallets.map((w) => ({
                            value: w.id,
                            label: w.name,
                            subLabel: formatAmount(w.balance),
                            color: w.color,
                          }))}
                          placeholder="Select destination wallet"
                        />
                      </div>
                    )}
                  </div>

                  {/* Option B: Delete */}
                  <div
                    onClick={() => setAction("delete")}
                    className={cn(
                      "w-full text-left p-4 rounded-2xl border-2 transition-all relative cursor-pointer",
                      action === "delete"
                        ? "border-rose-500 bg-rose-50 dark:bg-rose-900/10 ring-1 ring-rose-500"
                        : "border-slate-100 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-800",
                    )}
                  >
                    <div className="flex items-center gap-3 mb-1">
                      <div className="w-8 h-8 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center font-bold text-sm">
                        B
                      </div>
                      <span className="font-bold text-rose-600">
                        Permanently Delete
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 pl-11">
                      Delete wallet and all its {txCount} transactions. Cannot
                      be undone.
                    </p>

                    {action === "delete" && (
                      <div
                        className="mt-4 pl-11 animate-fade-in"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="bg-rose-100 dark:bg-rose-900/30 p-3 rounded-xl flex items-start gap-2 text-rose-700 dark:text-rose-300 text-xs mb-3">
                          <AlertCircle size={16} className="shrink-0 mt-0.5" />
                          <span>
                            Warning: This will remove all income, expense, and
                            transfer records associated with{" "}
                            <strong>{wallet.name}</strong>.
                          </span>
                        </div>

                        {hasAutoPay && (
                          <div className="space-y-3">
                            <div className="bg-amber-100 dark:bg-amber-900/30 p-3 rounded-xl flex items-start gap-2 text-amber-700 dark:text-amber-300 text-xs">
                              <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                              <span>
                                This wallet is tied to <strong>{autoPaySubscriptions.length} Auto-Pay subscription(s)</strong>.
                                Please select a fallback wallet to migrate these subscriptions to.
                              </span>
                            </div>
                            <CustomSelect
                              value={fallbackWalletId}
                              onChange={setFallbackWalletId}
                              options={otherWallets.map((w) => ({
                                value: w.id,
                                label: w.name,
                                subLabel: formatAmount(w.balance),
                                color: w.color,
                              }))}
                              placeholder="Select fallback wallet for subscriptions"
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Option C: Archive */}
                  <div
                    onClick={() => setAction("archive")}
                    className={cn(
                      "w-full text-left p-4 rounded-2xl border-2 transition-all relative cursor-pointer",
                      action === "archive"
                        ? "border-slate-500 bg-slate-50 dark:bg-slate-800 ring-1 ring-slate-500"
                        : "border-slate-100 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-800",
                    )}
                  >
                    <div className="flex items-center gap-3 mb-1">
                      <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-sm">
                        C
                      </div>
                      <span className="font-bold">Archive Wallet</span>
                    </div>
                    <p className="text-xs text-slate-500 pl-11">
                      Hide from new transactions but keep history and reports.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-4 border-t border-slate-100 dark:border-white/10">
                <button
                  onClick={onClose}
                  className="flex-1 py-3 font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirm}
                  disabled={
                    (action === "move" && !targetWalletId) ||
                    (action === "delete" && hasAutoPay && !fallbackWalletId)
                  }
                  className={cn(
                    "flex-1 py-3 font-bold text-white rounded-xl shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed",
                    action === "delete"
                      ? "bg-rose-600 hover:bg-rose-700"
                      : "bg-brand-600 hover:bg-brand-700",
                  )}
                >
                  {action === "move" && "Move & Delete"}
                  {action === "delete" && "Delete Everything"}
                  {action === "archive" && "Archive Wallet"}
                </button>
              </div>
            </MotionDiv>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default WalletActionModal;
