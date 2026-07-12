import React, { useState, useEffect, useRef, useMemo } from "react";
import { useData } from "../context/DataContext";
import { Wallet, WalletType } from "../types";
import { motion, AnimatePresence } from "framer-motion";
import CustomSelect from "./CustomSelect";
import { cn, parseAmountWithSuffix } from "../utils";
import { COLORS } from "../constants";
import {
  Wallet as WalletIcon,
  Landmark,
  Lock,
  AlertCircle,
  X,
  ArrowLeft,
  ArrowRight,
  Check,
} from "lucide-react";
import { useToast } from "../context/ToastContext";
import IconPicker from "./IconPicker";
import { useScrollToError } from "../hooks/useScrollToError";
import { useEscapeKey } from "../hooks/useEscapeKey";
import { useTranslation } from "react-i18next";

// Cast motion component to avoid type issues
const MotionDiv = motion.div as any;

const WALLET_TYPES: {
  value: WalletType;
  labelKey: string;
  icon: any;
  descKey: string;
}[] = [
  {
    value: "cash",
    icon: WalletIcon,
    labelKey: "walletModal.cash",
    descKey: "walletModal.cashDesc",
  },
  {
    value: "bank",
    icon: Landmark,
    labelKey: "walletModal.bank",
    descKey: "walletModal.bankDesc",
  },
  {
    value: "savings",
    icon: Lock,
    labelKey: "walletModal.savings",
    descKey: "walletModal.savingsDesc",
  },
];

interface Props {
  onClose: () => void;
  walletToEdit?: Wallet | null;
  onImportRequested?: (walletId: string) => void;
}

const WalletModal: React.FC<Props> = ({
  onClose,
  walletToEdit,
  onImportRequested,
}) => {
  const { addWallet, updateWallet, transactions, numberSystem, currency } = useData();
  const { t } = useTranslation();

  // Detect numbering system preference
  const isIndianSystem =
    numberSystem === "IN" ||
    (numberSystem === "AUTO" &&
      ["INR", "PKR", "BDT", "NPR", "LKR"].includes(currency));
  const suffixes = isIndianSystem ? ["k", "L", "Cr"] : ["K", "M", "B"];

  const hasTransactions = useMemo(() => {
    if (!walletToEdit) return false;
    return transactions.some(
      (t) => t.fromWalletId === walletToEdit.id || t.toWalletId === walletToEdit.id
    );
  }, [walletToEdit, transactions]);

  // Wizard state
  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(0);

  const [mode, setMode] = useState<"create" | "import">("create");
  const [name, setName] = useState("");
  const [type, setType] = useState<WalletType>("cash");
  const [initialBalance, setInitialBalance] = useState("");
  const [color, setColor] = useState("#10b981");
  const [selectedIcon, setSelectedIcon] = useState("Wallet");

  useEffect(() => {
    setStep(1);
    setDirection(0);
    if (walletToEdit) {
      setName(walletToEdit.name);
      setType(walletToEdit.type);
      setInitialBalance(walletToEdit.balance.toString());
      setColor(walletToEdit.color);
      setSelectedIcon(walletToEdit.icon || "Wallet");
      setMode("create");
    } else {
      setName("");
      setType("cash");
      setInitialBalance("");
      setColor("#10b981");
      setSelectedIcon("Wallet");
      setMode("create");
    }
  }, [walletToEdit]);

  // Sync icon with type if not manually set (or just default)
  const handleTypeChange = (newType: WalletType) => {
    setType(newType);
    const typeConfig = WALLET_TYPES.find((t) => t.value === newType);
    if (typeConfig) {
      setSelectedIcon(
        typeConfig.value === "cash"
          ? "Wallet"
          : typeConfig.value === "bank"
            ? "Landmark"
            : "Lock",
      );
    }
  };

  const { success, error: toastError } = useToast();
  const [error, setError] = useState("");

  const scrollRef = useRef<HTMLDivElement>(null);
  useScrollToError(error, scrollRef);
  useEscapeKey(true, onClose);

  const handleNext = () => {
    setError("");
    if (!name.trim()) {
      setError(t("walletModal.errNoName"));
      return;
    }
    const parsedBalance = parseAmountWithSuffix(initialBalance);
    if (type === "cash" && parsedBalance < 0) {
      setError(t("walletModal.errNegativeCash"));
      return;
    }
    setDirection(1);
    setStep(2);
  };

  const handleBack = () => {
    setError("");
    setDirection(-1);
    setStep(1);
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError("");

    if (step === 1) {
      handleNext();
      return;
    }

    if (!name.trim()) {
      setError(t("walletModal.errNoName"));
      return;
    }

    const parsedBalance = parseAmountWithSuffix(initialBalance);
    if (type === "cash" && parsedBalance < 0) {
      setError(t("walletModal.errNegativeCash"));
      return;
    }

    try {
      if (walletToEdit) {
        updateWallet({
          ...walletToEdit,
          name,
          type,
          color,
          balance: parsedBalance,
          icon: selectedIcon,
        });
        success(t("walletModal.walletUpdated"));
        onClose();
      } else {
        const newId = addWallet({
          name,
          type,
          balance: parsedBalance,
          color,
          icon: selectedIcon,
        });

        if (mode === "import" && onImportRequested) {
          onImportRequested(newId);
          onClose();
        } else {
          success(t("walletModal.walletCreated"));
          onClose();
        }
      }
    } catch (err: any) {
      toastError(err.message || t("walletModal.errSave"));
    }
  };

  const renderStepContent = () => {
    switch (step) {
      case 1:
        return (
          <div className="space-y-5">
            {!walletToEdit && (
              <div className="flex bg-slate-100 dark:bg-black p-1.5 rounded-2xl">
                <button
                  type="button"
                  onClick={() => setMode("create")}
                  className={cn(
                    "flex-1 py-2.5 text-sm font-bold rounded-xl transition-all",
                    mode === "create"
                      ? "bg-white dark:bg-zinc-800 shadow-md text-slate-900 dark:text-white"
                      : "text-slate-500",
                  )}
                >
                  {t("walletModal.manualSetup")}
                </button>
                <button
                  type="button"
                  onClick={() => setMode("import")}
                  className={cn(
                    "flex-1 py-2.5 text-sm font-bold rounded-xl transition-all",
                    mode === "import"
                      ? "bg-white dark:bg-zinc-800 shadow-md text-slate-900 dark:text-white"
                      : "text-slate-500",
                  )}
                >
                  {t("walletModal.importData")}
                </button>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                {t("walletModal.nameLabel")}
              </label>
              <input
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError("");
                }}
                className={cn(
                  "w-full p-4 bg-slate-50 dark:bg-black border rounded-2xl focus:ring-2 focus:ring-brand-500 outline-none font-medium text-slate-900 dark:text-white transition-all tour-wallet-name",
                  error && !name
                    ? "border-rose-300 dark:border-rose-900 focus:ring-rose-500"
                    : "border-slate-200 dark:border-zinc-800",
                )}
                placeholder={t("walletModal.namePlaceholder")}
                autoFocus
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="tour-wallet-type">
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  {t("walletModal.typeLabel")}
                </label>
                <CustomSelect
                  value={type}
                  onChange={(v) => handleTypeChange(v as WalletType)}
                  options={WALLET_TYPES.map((wt) => ({
                    value: wt.value,
                    label: t(wt.labelKey as any),
                    icon: wt.icon,
                    subLabel: t(wt.descKey as any),
                  }))}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  {walletToEdit
                    ? t("walletModal.balanceLabel")
                    : t("walletModal.initialLabel")}
                </label>
                <input
                  type="text"
                  value={initialBalance}
                  onChange={(e) => setInitialBalance(e.target.value)}
                  disabled={hasTransactions}
                  className={cn(
                    "w-full p-4 border rounded-2xl outline-none font-medium transition-all tour-wallet-balance",
                    hasTransactions
                      ? "bg-slate-100 dark:bg-zinc-800 border-slate-200 dark:border-zinc-700 text-slate-400 dark:text-zinc-500 cursor-not-allowed opacity-75"
                      : "bg-slate-50 dark:bg-black border-slate-200 dark:border-zinc-800 focus:ring-2 focus:ring-brand-500 text-slate-900 dark:text-white"
                  )}
                  placeholder="0.00"
                />
                {!hasTransactions && (
                  <div className="flex gap-2 mt-2">
                    {suffixes.map((suf) => (
                      <button
                        key={suf}
                        type="button"
                        onClick={() => {
                          setInitialBalance((prev) => prev + suf);
                          setError("");
                        }}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-600 dark:text-zinc-300 text-xs font-bold rounded-lg transition-colors border border-slate-200/50 dark:border-zinc-700/50"
                      >
                        +{suf}
                      </button>
                    ))}
                  </div>
                )}
                {hasTransactions && (
                  <p className="text-xs text-slate-400 mt-1 font-medium">
                    {t("walletModal.balanceDisabledDesc", "Balance is calculated dynamically because transactions exist.")}
                  </p>
                )}
              </div>
            </div>
          </div>
        );
      case 2:
        return (
          <div className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
                {t("walletModal.colorLabel")}
              </label>
              <div className="flex gap-3 flex-wrap">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={cn(
                      "w-10 h-10 rounded-full border-4 transition-transform hover:scale-110",
                      color === c
                        ? "border-slate-300 dark:border-white scale-110"
                        : "border-transparent",
                    )}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
                {t("walletModal.iconLabel")}
              </label>
              <IconPicker
                selectedIcon={selectedIcon}
                onSelect={setSelectedIcon}
              />
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 z-[55] overflow-y-auto">
      <div className="flex min-h-full items-end justify-center p-0 sm:items-center sm:p-4">
        <MotionDiv
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm tour-modal-overlay"
          onClick={onClose}
        />
        <MotionDiv
          initial={{ y: "100%" }}
          animate={{ y: 0 }}
          exit={{ y: "100%" }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
          className="bg-white dark:bg-zinc-900 sm:rounded-[2.5rem] rounded-t-[2.5rem] w-full sm:max-w-md relative z-10 shadow-2xl border border-slate-100 dark:border-white/10 flex flex-col max-h-[90vh] overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-8 pt-8 pb-4 shrink-0">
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
                  {walletToEdit
                    ? t("walletModal.editWallet")
                    : t("walletModal.addNewWallet")}
                </h2>
                <div className="flex gap-1 mt-1">
                  {[1, 2].map((s) => (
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
              className="p-2 -mr-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-full transition-colors"
              aria-label="Close"
            >
              <X size={20} />
            </button>
          </div>

          <div
            ref={scrollRef}
            className="p-8 overflow-y-auto custom-scrollbar flex-1"
          >
            {error && (
              <div className="p-3 bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 text-sm font-medium rounded-2xl flex items-center gap-2 animate-in fade-in slide-in-from-top-2 mb-4">
                <AlertCircle size={18} /> {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5 h-full" noValidate>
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
            {step < 2 ? (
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
                {mode === "import"
                  ? (t as any)("wallets.importIntoWallet", { name: name.trim() || t("wallets.newWallet") })
                  : walletToEdit
                    ? t("walletModal.saveChanges")
                    : t("walletModal.createWallet")}
              </button>
            )}
          </div>
        </MotionDiv>
      </div>
    </div>
  );
};

export default WalletModal;
