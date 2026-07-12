import React, { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { X, Calendar, FileText, ArrowLeft, ArrowRight, Check, AlertCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import CustomSelect from "./CustomSelect";
import CustomDatePicker from "./CustomDatePicker";
import { useEscapeKey } from "../hooks/useEscapeKey";
import { useData } from "../context/DataContext";
import CustomCheckbox from "./CustomCheckbox";
import { cn, parseAmountWithSuffix } from "../utils";

const MotionDiv = motion.div as any;

interface SubscriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingSub: any;
  onSubmit: (payload: any) => void;
  wallets: any[];
  categories: any[];
  formatAmount: (v: number) => string;
  onAddWalletRequested: () => void;
  onAddCategoryRequested: () => void;
}

export const SubscriptionModal: React.FC<SubscriptionModalProps> = ({
  isOpen,
  onClose,
  editingSub,
  onSubmit,
  wallets,
  categories,
  formatAmount,
  onAddWalletRequested,
  onAddCategoryRequested,
}) => {
  const { t } = useTranslation();
  const { numberSystem, currency } = useData();

  // Detect numbering system preference
  const isIndianSystem =
    numberSystem === "IN" ||
    (numberSystem === "AUTO" &&
      ["INR", "PKR", "BDT", "NPR", "LKR"].includes(currency));
  const suffixes = isIndianSystem ? ["k", "L", "Cr"] : ["K", "M", "B"];

  // Wizard State
  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(0);

  // Form State
  const [type, setType] = useState<"income" | "expense">("expense");
  const [amount, setAmount] = useState("");
  const [frequency, setFrequency] = useState("monthly");
  const [startDate, setStartDate] = useState(
    new Date().toISOString().split("T")[0],
  );
  const [walletId, setWalletId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [subcategoryId, setSubcategoryId] = useState("");
  const [autoAdd, setAutoAdd] = useState(true);
  const [error, setError] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  // Sync state with editing sub or defaults
  useEffect(() => {
    if (isOpen) {
      setStep(1);
      setDirection(0);
      setError("");
      if (editingSub) {
        setType(editingSub.type || "expense");
        setAmount(editingSub.amount?.toString() || "");
        setFrequency(editingSub.frequency || "monthly");
        setStartDate(
          editingSub.startDate
            ? new Date(editingSub.startDate).toISOString().split("T")[0]
            : new Date().toISOString().split("T")[0],
        );
        setWalletId(editingSub.walletId || wallets[0]?.id || "");
        setCategoryId(editingSub.categoryId || "");
        setName(editingSub.name || "");
        setNote(editingSub.note || "");
        setSubcategoryId(editingSub.subCategoryId || "");
        setAutoAdd(editingSub.autoAdd);
      } else {
        setType("expense");
        setAmount("");
        setFrequency("monthly");
        setStartDate(new Date().toISOString().split("T")[0]);
        setWalletId(wallets[0]?.id || "");
        setCategoryId(
          categories.filter((c) => c.type === "expense")[0]?.id || "",
        );
        setName("");
        setNote("");
        setSubcategoryId("");
        setAutoAdd(true);
      }
    }
  }, [isOpen, editingSub, wallets, categories]);

  // Escape key dismissal
  useEscapeKey(isOpen, onClose);

  const handleNext = () => {
    setError("");
    if (step === 1) {
      if (!name.trim()) {
        setError(t("subscriptions.serviceNamePlaceholder")); // fallback
        return;
      }
      const parsedAmount = parseAmountWithSuffix(amount);
      if (parsedAmount <= 0) {
        setError(t("walletModal.errNegativeCash")); // fallback error for invalid amount
        return;
      }
      setDirection(1);
      setStep(2);
    } else if (step === 2) {
      if (!categoryId) {
        setError("Category is required.");
        return;
      }
      if (!walletId) {
        setError("Wallet is required.");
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

  const handleSubmitForm = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError("");
    if (step < 3) {
      handleNext();
      return;
    }

    const parsedAmount = parseAmountWithSuffix(amount);
    if (parsedAmount <= 0 || !startDate || !walletId || !categoryId || !name.trim()) {
      setError("Please fill all required fields correctly.");
      return;
    }

    const payload = {
      type,
      amount: parsedAmount,
      name: name.trim() || undefined,
      note: note.trim() || undefined,
      walletId,
      categoryId,
      subCategoryId: subcategoryId || undefined,
      frequency,
      startDate: new Date(startDate + "T12:00:00").toISOString(),
      nextDueDate: new Date(startDate + "T12:00:00").toISOString(),
      isActive: true,
      autoAdd,
    };

    onSubmit(payload);
  };

  const renderStepContent = () => {
    switch (step) {
      case 1:
        return (
          <div className="space-y-5">
            {/* Type Switcher */}
            <div className="bg-slate-100 dark:bg-zinc-800 p-1.5 rounded-2xl flex">
              {(["expense", "income"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    if (type !== t) {
                      setType(t);
                      setCategoryId(categories.filter((c) => c.type === t)[0]?.id || "");
                      setSubcategoryId("");
                    }
                  }}
                  className={cn(
                    "flex-1 py-2.5 rounded-xl text-sm font-bold transition-all capitalize",
                    type === t
                      ? "bg-white dark:bg-black shadow-md text-slate-900 dark:text-white"
                      : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300",
                  )}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-700 dark:text-zinc-300">
                {t("subscriptions.serviceName")}
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError("");
                }}
                placeholder={t("subscriptions.serviceNamePlaceholder")}
                className="w-full bg-slate-100 dark:bg-zinc-800 text-slate-900 dark:text-white px-4 py-3 rounded-xl focus:ring-2 focus:ring-brand-500 font-medium outline-none"
                autoFocus
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700 dark:text-zinc-300">
                  {t("common.amount")}
                </label>
                <input
                  type="text"
                  required
                  value={amount}
                  onChange={(e) => {
                    setAmount(e.target.value);
                    setError("");
                  }}
                  className="w-full bg-slate-100 dark:bg-zinc-800 text-slate-900 dark:text-white px-4 py-3 rounded-xl focus:ring-2 focus:ring-brand-500 font-bold outline-none"
                  placeholder="0.00"
                />
                <div className="flex gap-2 mt-2">
                  {suffixes.map((suf) => (
                    <button
                      key={suf}
                      type="button"
                      onClick={() => {
                        setAmount((prev) => prev + suf);
                        setError("");
                      }}
                      className="px-2 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-600 dark:text-zinc-300 text-xs font-bold rounded-lg transition-colors border border-slate-200/50 dark:border-zinc-700/50"
                    >
                      +{suf}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700 dark:text-zinc-300">
                  {t("subscriptions.billingCycle")}
                </label>
                <CustomSelect
                  value={frequency}
                  onChange={(v: any) => setFrequency(v)}
                  options={[
                    { value: "daily", label: t("common.daily") },
                    { value: "weekly", label: t("common.weekly") },
                    { value: "monthly", label: t("common.monthly") },
                    { value: "yearly", label: t("common.yearly") },
                  ]}
                />
              </div>
            </div>
          </div>
        );
      case 2:
        return (
          <div className="space-y-5">
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-700 dark:text-zinc-300">
                {t("common.category")}
              </label>
              <CustomSelect
                value={categoryId}
                onChange={(val: any) => {
                  if (val === "NEW") {
                    onAddCategoryRequested();
                  } else {
                    setCategoryId(val);
                    setSubcategoryId("");
                    setError("");
                  }
                }}
                options={[
                  ...categories
                    .filter((c) => c.type === type)
                    .map((c) => ({
                      value: c.id,
                      label: c.name,
                      icon: c.icon,
                      color: c.color,
                    })),
                  {
                    value: "NEW",
                    label: `+ ${t("transactionModal.newCategory")}`,
                  },
                ]}
              />
            </div>

            {categories.find((c) => c.id === categoryId)?.subCategories && (
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700 dark:text-zinc-300">
                  {t("subscriptions.subcategoryOptional")}
                </label>
                <CustomSelect
                  value={subcategoryId}
                  onChange={(val: any) => setSubcategoryId(val)}
                  options={[
                    { value: "", label: t("subscriptions.none") },
                    ...(categories
                      .find((c) => c.id === categoryId)
                      ?.subCategories?.map((s) => ({
                        value: s.id,
                        label: s.name,
                      })) || []),
                  ]}
                />
              </div>
            )}

            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-700 dark:text-zinc-300">
                {t("common.wallet")}
              </label>
              <CustomSelect
                value={walletId}
                onChange={(val: any) => {
                  if (val === "NEW") {
                    onAddWalletRequested();
                  } else {
                    setWalletId(val);
                    setError("");
                  }
                }}
                options={[
                  ...wallets.map((w) => ({
                    value: w.id,
                    label: w.name,
                    icon: w.icon,
                    color: w.color,
                    subtitle: formatAmount(w.balance),
                  })),
                  {
                    value: "NEW",
                    label: `+ ${t("walletModal.addNewWallet")}`,
                  },
                ]}
              />
            </div>
          </div>
        );
      case 3:
        return (
          <div className="space-y-5">
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-700 dark:text-zinc-300">
                {t("subscriptions.startDate")}
              </label>
              <CustomDatePicker
                value={startDate}
                onChange={setStartDate}
              />
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-1.5 text-sm font-bold text-slate-700 dark:text-zinc-300">
                <FileText size={14} /> {t("transactionModal.noteLabel")}
              </label>
              <textarea
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t("transactionModal.notePlaceholder")}
                className="w-full bg-slate-100 dark:bg-zinc-800 text-slate-900 dark:text-white px-4 py-3 rounded-xl focus:ring-2 focus:ring-brand-500 font-medium resize-none outline-none"
              />
            </div>

            <div className="bg-slate-100 dark:bg-zinc-800 p-4 rounded-xl flex items-start gap-4">
              <CustomCheckbox
                id="autoPay"
                checked={autoAdd}
                onChange={setAutoAdd}
                className="mt-0.5"
              />
              <div>
                <label
                  htmlFor="autoPay"
                  onClick={() => setAutoAdd(!autoAdd)}
                  className="text-sm font-bold text-slate-800 dark:text-white cursor-pointer block"
                >
                  {t("subscriptions.autoPay")}
                </label>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
                  {t("subscriptions.autoPayDesc")}
                </p>
              </div>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[55] overflow-y-auto">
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
              className="relative bg-white dark:bg-zinc-900 w-full sm:max-w-lg sm:rounded-[2.5rem] rounded-t-[2.5rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh] border border-slate-100 dark:border-zinc-800"
            >
              {/* Header */}
              <div className="p-6 border-b border-slate-100 dark:border-white/5 flex items-center justify-between bg-slate-50 dark:bg-black/50 shrink-0">
                <div className="flex items-center gap-3">
                  {step > 1 && (
                    <button
                      onClick={handleBack}
                      className="p-2 -ml-2 hover:bg-slate-200 dark:hover:bg-zinc-800 rounded-full transition-colors text-slate-600 dark:text-zinc-300"
                    >
                      <ArrowLeft size={20} />
                    </button>
                  )}
                  <div className="w-10 h-10 rounded-xl bg-brand-500/10 text-brand-500 flex items-center justify-center shadow-inner">
                    <Calendar size={20} />
                  </div>
                  <div>
                    <h3 className="font-bold text-xl text-slate-800 dark:text-zinc-100 leading-tight">
                      {editingSub
                        ? t("subscriptions.editSubscription")
                        : t("subscriptions.newSubscription")}
                    </h3>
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
                              : "w-3 bg-slate-200 dark:bg-zinc-800"
                          )}
                        />
                      ))}
                    </div>
                  </div>
                </div>
                <button
                  onClick={onClose}
                  className="p-2 hover:bg-slate-200 dark:hover:bg-zinc-800 rounded-full transition-colors text-slate-400 hover:text-slate-600 dark:hover:text-white"
                  title="Close"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Scrollable Content */}
              <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 custom-scrollbar">
                {error && (
                  <div className="p-3 bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 text-sm font-medium rounded-2xl flex items-center gap-2 mb-4">
                    <AlertCircle size={18} /> {error}
                  </div>
                )}

                <form
                  id="subForm"
                  onSubmit={handleSubmitForm}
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
              <div className="p-6 border-t border-slate-100 dark:border-white/5 bg-slate-50 dark:bg-black/50 flex justify-end gap-4 shrink-0">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-4 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-900 dark:text-white rounded-2xl font-bold hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors"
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
                    type="submit"
                    form="subForm"
                    className="flex-[2] py-4 bg-brand-600 hover:bg-brand-700 text-white rounded-2xl font-bold shadow-xl shadow-brand-500/20 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2"
                  >
                    <Check size={20} /> {t("subscriptions.save")}
                  </button>
                )}
              </div>
            </MotionDiv>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
};
