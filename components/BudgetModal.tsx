import React, { useState, useEffect, useRef } from "react";
import CustomDatePicker from "./CustomDatePicker";
import { useData } from "../context/DataContext";
import { Budget } from "../types";
import {
  X,
  Calendar,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
} from "lucide-react";
import { useToast } from "../context/ToastContext";
import { motion, AnimatePresence } from "framer-motion";
import CustomSelect from "./CustomSelect";
import { cn, parseAmountWithSuffix } from "../utils";
import WalletModal from "./WalletModal";
import CategoryModal from "./CategoryModal";
import { useScrollToError } from "../hooks/useScrollToError";
import { useEscapeKey } from "../hooks/useEscapeKey";
import { useTranslation } from "react-i18next";

// Fix motion type
const MotionDiv = motion.div as any;

interface Props {
  onClose: () => void;
  budgetToEdit?: Budget;
}

import { COLORS } from "../constants";

const BudgetModal: React.FC<Props> = ({ onClose, budgetToEdit }) => {
  const {
    addBudget,
    updateBudget,
    categories,
    wallets,
    currency,
    numberSystem,
  } = useData();
  const { t } = useTranslation();

  // Detect numbering system preference
  const isIndianSystem =
    numberSystem === "IN" ||
    (numberSystem === "AUTO" &&
      ["INR", "PKR", "BDT", "NPR", "LKR"].includes(currency));
  const suffixes = isIndianSystem ? ["k", "L", "Cr"] : ["K", "M", "B"];

  // Wizard state
  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(0);

  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [subCategoryId, setSubCategoryId] = useState("");
  const [walletId, setWalletId] = useState<string | null>(null); // null means all wallets
  const [period, setPeriod] = useState<"weekly" | "monthly" | "custom">(
    "monthly",
  );
  const [color, setColor] = useState(COLORS[0]);
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");

  const [showAddWallet, setShowAddWallet] = useState(false);
  const [showAddCategory, setShowAddCategory] = useState(false);

  useEffect(() => {
    setStep(1);
    setDirection(0);
    if (budgetToEdit) {
      setName(budgetToEdit.name);
      setAmount(budgetToEdit.amount.toString());
      setCategoryId(budgetToEdit.categoryId);
      setSubCategoryId(budgetToEdit.subCategoryId || "");
      setWalletId(budgetToEdit.walletId);
      setPeriod(budgetToEdit.period);
      setColor(budgetToEdit.color);
      setCustomStartDate(budgetToEdit.customStartDate || "");
      setCustomEndDate(budgetToEdit.customEndDate || "");
    } else {
      // Default category
      const expenseCat = categories.find((c) => c.type === "expense");
      if (expenseCat) setCategoryId(expenseCat.id);
    }
  }, [budgetToEdit, categories]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const { success, error: toastError } = useToast();
  const [error, setError] = useState("");

  useScrollToError(error, scrollRef);
  useEscapeKey(true, onClose);

  const handleNext = () => {
    setError("");
    if (step === 1) {
      if (!name.trim()) {
        setError(t("budgetModal.errNoName"));
        return;
      }
      const parsedAmount = parseAmountWithSuffix(amount);
      if (parsedAmount <= 0) {
        setError(t("budgetModal.errInvalidAmount"));
        return;
      }
      if (period === "custom" && (!customStartDate || !customEndDate)) {
        setError(t("budgetModal.errNoDates"));
        return;
      }
      setDirection(1);
      setStep(2);
    } else if (step === 2) {
      if (!categoryId) {
        setError(t("budgetModal.errNoCategory"));
        return;
      }
      setDirection(1);
      setStep(3);
    }
  };

  const handleBack = () => {
    setError("");
    setDirection(-1);
    setStep((prev) => prev - 1);
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError("");

    if (step < 3) {
      handleNext();
      return;
    }

    if (!name.trim()) {
      setError(t("budgetModal.errNoName"));
      return;
    }
    const parsedAmount = parseAmountWithSuffix(amount);
    if (parsedAmount <= 0) {
      setError(t("budgetModal.errInvalidAmount"));
      return;
    }
    if (!categoryId) {
      setError(t("budgetModal.errNoCategory"));
      return;
    }
    if (period === "custom" && (!customStartDate || !customEndDate)) {
      setError(t("budgetModal.errNoDates"));
      return;
    }

    const budgetData = {
      name,
      amount: parsedAmount,
      categoryId,
      subCategoryId: subCategoryId || undefined,
      walletId,
      period,
      color,
      customStartDate: period === "custom" ? customStartDate : undefined,
      customEndDate: period === "custom" ? customEndDate : undefined,
    };

    try {
      if (budgetToEdit) {
        updateBudget({
          ...budgetData,
          id: budgetToEdit.id,
          createdAt: budgetToEdit.createdAt,
        });
        success(t("budgetModal.budgetUpdated"));
      } else {
        addBudget(budgetData);
        success(t("budgetModal.budgetCreated"));
      }
      onClose();
    } catch (err: any) {
      toastError(err.message || t("budgetModal.errSave"));
    }
  };

  const periodOptions = [
    { value: "weekly", label: t("budgetModal.weekly") },
    { value: "monthly", label: t("budgetModal.monthly") },
    { value: "custom", label: t("budgetModal.customRange") },
  ];

  const categoryOptions = categories
    .filter((c) => c.type === "expense")
    .map((c) => ({ value: c.id, label: c.name, color: c.color }));

  const selectedCategory = categories.find((c) => c.id === categoryId);
  const subCategoryOptions = [
    { value: "", label: t("budgetModal.allSubCategories") },
    ...(selectedCategory?.subCategories?.map((s) => ({
      value: s.id,
      label: s.name,
    })) || []),
  ];

  const walletOptions = [
    { value: "all", label: t("budgetModal.allWallets") },
    ...wallets
      .filter((w) => !w.archived && w.type !== "savings")
      .map((w) => ({ value: w.id, label: w.name, color: w.color })),
  ];

  const renderStepContent = () => {
    switch (step) {
      case 1:
        return (
          <div className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                Budget Name
              </label>
              <input
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError("");
                }}
                placeholder={t("budgetModal.budgetNamePlaceholder")}
                className={cn(
                  "w-full p-4 bg-slate-50 dark:bg-black border rounded-2xl outline-none focus:ring-2 focus:ring-brand-500 font-medium text-slate-900 dark:text-white",
                  error && !name
                    ? "border-rose-300 dark:border-rose-900 focus:ring-rose-500"
                    : "border-slate-200 dark:border-zinc-800",
                  "tour-budget-name",
                )}
                autoFocus
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                {t("budgetModal.limitAmount")}
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">
                  {currency}
                </span>
                <input
                  type="text"
                  value={amount}
                  onChange={(e) => {
                    setAmount(e.target.value);
                    setError("");
                  }}
                  placeholder="0.00"
                  className={cn(
                    "w-full pl-12 pr-4 py-4 bg-slate-50 dark:bg-black border rounded-2xl outline-none focus:ring-2 focus:ring-brand-500 font-bold text-lg text-slate-900 dark:text-white",
                    error && (!amount || parseFloat(amount) <= 0)
                      ? "border-rose-300 dark:border-rose-900 focus:ring-rose-500"
                      : "border-slate-200 dark:border-zinc-800",
                    "tour-budget-amount",
                  )}
                />
              </div>
              <div className="flex gap-2 mt-2">
                {suffixes.map((suf) => (
                  <button
                    key={suf}
                    type="button"
                    onClick={() => {
                      setAmount((prev) => prev + suf);
                      setError("");
                    }}
                    className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-600 dark:text-zinc-300 text-xs font-bold rounded-lg transition-colors border border-slate-200/50 dark:border-zinc-700/50"
                  >
                    +{suf}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <CustomSelect
                label={t("budgetModal.period")}
                value={period}
                onChange={(v) => setPeriod(v as any)}
                options={periodOptions}
              />
            </div>

            {period === "custom" && (
              <div className="grid grid-cols-2 gap-4 bg-slate-50 dark:bg-zinc-800/50 p-4 rounded-2xl border border-slate-100 dark:border-zinc-800 animate-in fade-in duration-250">
                <div>
                  <CustomDatePicker
                    label={t("budgetModal.startDate")}
                    value={customStartDate}
                    onChange={setCustomStartDate}
                    className="bg-white dark:bg-black border-slate-200 dark:border-zinc-700 h-[42px] py-2"
                  />
                </div>
                <div>
                  <CustomDatePicker
                    label={t("budgetModal.endDate")}
                    value={customEndDate}
                    onChange={setCustomEndDate}
                    className="bg-white dark:bg-black border-slate-200 dark:border-zinc-700 h-[42px] py-2"
                  />
                </div>
              </div>
            )}
          </div>
        );
      case 2:
        return (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4">
              <CustomSelect
                label={t("budgetModal.category")}
                value={categoryId}
                onChange={(v) => {
                  setCategoryId(v);
                  setSubCategoryId("");
                }}
                options={categoryOptions}
                searchable
                onAddNew={() => setShowAddCategory(true)}
              />
              <CustomSelect
                label={t("budgetModal.subCategory")}
                value={subCategoryId}
                onChange={setSubCategoryId}
                options={subCategoryOptions}
                placeholder={t("budgetModal.optional")}
              />
            </div>

            <div>
              <CustomSelect
                label={t("budgetModal.wallet")}
                value={walletId || "all"}
                onChange={(v) => setWalletId(v === "all" ? null : v)}
                options={walletOptions}
                onAddNew={() => setShowAddWallet(true)}
              />
            </div>
          </div>
        );
      case 3:
        return (
          <div className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
                {t("budgetModal.colorTag")}
              </label>
              <div className="flex gap-3 flex-wrap">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={cn(
                      "w-8 h-8 rounded-full border-4 transition-transform hover:scale-110",
                      color === c
                        ? "border-slate-300 dark:border-white scale-110"
                        : "border-transparent",
                    )}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 z-[55] overflow-y-auto">
      <div className="flex min-h-full items-end justify-center p-4 sm:items-center">
        <MotionDiv
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity tour-modal-overlay"
          onClick={onClose}
        />

        <MotionDiv
          initial={{ scale: 0.95, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: 20 }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
          className="relative w-full max-w-md bg-white dark:bg-zinc-900 rounded-[2.5rem] shadow-2xl border border-slate-100 dark:border-white/10 flex flex-col max-h-[90vh] overflow-hidden"
        >
          {/* Header */}
          <div className="flex justify-between items-center p-8 pb-4 shrink-0">
            <div className="flex items-center gap-3">
              {step > 1 && (
                <button
                  onClick={handleBack}
                  className="p-2 -ml-2 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-full transition-colors text-slate-600 dark:text-zinc-300"
                >
                  <ArrowLeft size={20} />
                </button>
              )}
              <div>
                <h2 className="text-xl font-bold leading-tight">
                  {budgetToEdit
                    ? t("budgetModal.editBudget")
                    : t("budgetModal.newBudget")}
                </h2>
                <div className="flex gap-1 mt-1">
                  {[1, 2, 3].map((s) => (
                    <div
                      key={s}
                      className={cn(
                        "h-1 rounded-full transition-all duration-300",
                        step === s
                          ? "w-6 bg-brand-500"
                          : s < step
                            ? "w-3 bg-brand-500/50"
                            : "w-3 bg-slate-200 dark:bg-zinc-800",
                      )}
                    />
                  ))}
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-full transition-colors"
            >
              <X size={20} />
            </button>
          </div>

          {/* Scrollable Content */}
          <div
            ref={scrollRef}
            className="px-8 pb-8 overflow-y-auto custom-scrollbar flex-1"
          >
            {error && (
              <div className="p-3 bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 text-sm font-medium rounded-2xl flex items-center gap-2 animate-in fade-in slide-in-from-top-2 mb-6">
                <AlertCircle size={18} /> {error}
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              className="space-y-5 h-full"
              noValidate
            >
              <AnimatePresence mode="wait" custom={direction}>
                <MotionDiv
                  key={step}
                  custom={direction}
                  initial={{ x: direction * 20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={{ x: direction * -20, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="h-full"
                >
                  {renderStepContent()}
                </MotionDiv>
              </AnimatePresence>
            </form>
          </div>

          {/* Footer */}
          <div className="p-8 border-t border-slate-100 dark:border-white/5 bg-slate-50 dark:bg-black/50 flex justify-end gap-4 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-4 bg-white dark:bg-zinc-850 border border-slate-200 dark:border-zinc-700 text-slate-900 dark:text-white rounded-2xl font-bold hover:bg-slate-50 dark:hover:bg-zinc-850 transition-colors"
            >
              {t("common.cancel")}
            </button>
            {step < 3 ? (
              <button
                type="button"
                onClick={handleNext}
                className="flex-[2] py-4 bg-brand-600 hover:bg-brand-700 text-white rounded-2xl font-bold shadow-xl shadow-brand-500/20 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2"
              >
                {t("transactionModal.next")} <ArrowRight size={20} />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleSubmit()}
                className="flex-[2] py-4 bg-brand-600 hover:bg-brand-700 text-white rounded-2xl font-bold shadow-xl shadow-brand-500/20 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2"
              >
                <Check size={20} />
                {budgetToEdit
                  ? t("budgetModal.saveChanges")
                  : t("budgetModal.createBudget")}
              </button>
            )}
          </div>
        </MotionDiv>

        <AnimatePresence>
          {showAddWallet && (
            <WalletModal onClose={() => setShowAddWallet(false)} />
          )}
        </AnimatePresence>
        <AnimatePresence>
          {showAddCategory && (
            <CategoryModal
              onClose={() => setShowAddCategory(false)}
              initialType="expense"
            />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default BudgetModal;
