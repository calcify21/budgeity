import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useData } from "../context/DataContext";
import { APP_VERSION } from "../constants";
import {
  ArrowRight,
  ArrowUpRight,
  ExternalLink,
  Check,
  X,
  ShieldCheck,
  Zap,
  Sparkles,
  PieChart,
  Target,
  Wallet,
  CreditCard,
  Download,
  Moon,
  Sun,
  ChevronDown,
  TrendingUp,
  TrendingDown,
  Smartphone,
  Database,
  Lock,
  AlertTriangle,
  Coffee,
  ShoppingBag,
  Car,
  Film,
  RotateCcw,
  Award,
  Globe,
  Plus,
  Minus,
  Layers,
  Activity,
  PiggyBank,
  CheckCircle,
  Shield,
  Plane,
  Laptop,
  Home,
  type LucideIcon,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

// Asset imports
import logo from "../assets/logo-927x1024.png";

/* -------------------------------------------------------------------------- */
/*             1. Live Interactive Dashboard (Real Budgeity Design)           */
/* -------------------------------------------------------------------------- */

interface MockTransaction {
  id: string;
  title: string;
  category: string;
  wallet: string;
  amount: number;
  type: "income" | "expense";
  time: string;
}

interface MockWallet {
  id: string;
  name: string;
  type: "bank" | "cash" | "savings" | "credit";
  balance: number;
  color: string;
}

const INITIAL_WALLETS: MockWallet[] = [
  { id: "w-1", name: "HDFC Bank", type: "bank", balance: 142000, color: "#10b981" },
  { id: "w-2", name: "Cash Wallet", type: "cash", balance: 6450, color: "#f59e0b" },
  { id: "w-3", name: "Emergency Fund", type: "savings", balance: 350000, color: "#8b5cf6" },
  { id: "w-4", name: "Rewards Card", type: "credit", balance: 28500, color: "#3b82f6" },
];

const INITIAL_TRANSACTIONS: MockTransaction[] = [
  {
    id: "tx-1",
    title: "Freelance Payment",
    category: "Income",
    wallet: "HDFC Bank",
    amount: 45000,
    type: "income",
    time: "Today, 11:20 AM",
  },
  {
    id: "tx-2",
    title: "Chai & Snacks",
    category: "Food",
    wallet: "Cash Wallet",
    amount: 180,
    type: "expense",
    time: "Today, 9:45 AM",
  },
  {
    id: "tx-3",
    title: "Supermarket Groceries",
    category: "Groceries",
    wallet: "Rewards Card",
    amount: 2850,
    type: "expense",
    time: "Yesterday",
  },
];

const LiveDashboardPreview = () => {
  const navigate = useNavigate();
  const [currency, setCurrency] = useState<"INR" | "USD">("INR");
  const [wallets, setWallets] = useState<MockWallet[]>(INITIAL_WALLETS);
  const [transactions, setTransactions] = useState<MockTransaction[]>(INITIAL_TRANSACTIONS);
  const [lastActionMsg, setLastActionMsg] = useState<string | null>(null);

  const rate = currency === "USD" ? 0.012 : 1;

  const totalNetWorth = wallets.reduce((acc, w) => acc + w.balance, 0);

  const formatMoney = (val: number) => {
    const converted = Math.round(val * rate);
    if (currency === "INR") {
      return `₹${converted.toLocaleString("en-IN")}`;
    }
    return `$${converted.toLocaleString("en-US")}`;
  };

  const getAmountInWords = (val: number) => {
    const converted = Math.round(val * rate);
    if (currency === "USD") {
      return `$${converted.toLocaleString("en-US")} USD Net Value`;
    }
    if (converted >= 10000000) {
      const cr = (converted / 10000000).toFixed(2);
      return `${cr} Crores Rupees`;
    }
    if (converted >= 100000) {
      const l = (converted / 100000).toFixed(2);
      return `${l} Lakhs Rupees`;
    }
    return `${converted.toLocaleString("en-IN")} Rupees`;
  };

  const handleQuickAdd = (
    title: string,
    category: string,
    walletName: string,
    amount: number,
    type: "income" | "expense"
  ) => {
    const newTx: MockTransaction = {
      id: `tx-${Date.now()}`,
      title,
      category,
      wallet: walletName,
      amount,
      type,
      time: "Just now",
    };

    setTransactions((prev) => [newTx, ...prev.slice(0, 3)]);

    setWallets((prev) =>
      prev.map((w) => {
        if (w.name === walletName) {
          return {
            ...w,
            balance: type === "income" ? w.balance + amount : Math.max(0, w.balance - amount),
          };
        }
        return w;
      })
    );

    setLastActionMsg(`${type === "income" ? "+" : "-"} ${formatMoney(amount)} logged!`);
    setTimeout(() => setLastActionMsg(null), 2500);
  };

  const handleReset = () => {
    setWallets(INITIAL_WALLETS);
    setTransactions(INITIAL_TRANSACTIONS);
    setLastActionMsg("Dashboard reset");
    setTimeout(() => setLastActionMsg(null), 1800);
  };

  return (
    <div className="relative w-full max-w-5xl mx-auto mt-10 sm:mt-14">
      {/* Background Soft Glow */}
      <div className="absolute inset-0 bg-gradient-to-r from-brand-500/15 via-emerald-400/10 to-teal-500/15 rounded-[2.5rem] blur-2xl -z-10 transform scale-95 pointer-events-none" />

      {/* Main Interactive Dashboard Frame (Light & Dark Mode) */}
      <div className="relative rounded-[2rem] sm:rounded-[2.5rem] bg-white/95 dark:bg-zinc-900/95 border border-slate-200 dark:border-zinc-800 shadow-2xl backdrop-blur-xl p-5 sm:p-8 text-slate-900 dark:text-white transition-colors duration-300">
        
        {/* Dashboard Top Navigation Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-6 border-b border-slate-200/80 dark:border-zinc-800/80">
          <div className="flex items-center gap-3">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
            </span>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Live Interactive Dashboard
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Click quick actions below to see your net worth update live
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Number System & Currency Toggle */}
            <div className="flex items-center bg-slate-100 dark:bg-zinc-800 p-1 rounded-xl border border-slate-200 dark:border-zinc-700 text-xs font-semibold">
              <button
                onClick={() => setCurrency("INR")}
                className={`px-3 py-1 rounded-lg transition-all ${
                  currency === "INR"
                    ? "bg-white dark:bg-zinc-900 text-emerald-600 dark:text-emerald-400 shadow-sm font-bold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                ₹ Lakhs
              </button>
              <button
                onClick={() => setCurrency("USD")}
                className={`px-3 py-1 rounded-lg transition-all ${
                  currency === "USD"
                    ? "bg-white dark:bg-zinc-900 text-emerald-600 dark:text-emerald-400 shadow-sm font-bold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                $ USD
              </button>
            </div>

            <button
              onClick={handleReset}
              title="Reset sample data"
              className="p-2 rounded-xl bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors border border-slate-200 dark:border-zinc-700"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Net Worth Hero Card (Exactly like Budgeity's NetWorthWidget) */}
        <div className="my-6 p-6 sm:p-8 rounded-3xl bg-slate-50/80 dark:bg-black/30 border border-slate-200/80 dark:border-zinc-800/80 relative overflow-hidden">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white dark:bg-zinc-800/80 border border-slate-200 dark:border-zinc-700 text-xs font-semibold text-slate-700 dark:text-slate-300">
              <Wallet className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
              <span>TOTAL NET WORTH</span>
            </div>

            {lastActionMsg && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
              >
                {lastActionMsg}
              </motion.div>
            )}
          </div>

          <motion.div
            key={totalNetWorth}
            initial={{ scale: 0.98, opacity: 0.8 }}
            animate={{ scale: 1, opacity: 1 }}
            className="text-4xl sm:text-6xl font-black text-slate-900 dark:text-white tracking-tight font-mono mb-2"
          >
            {formatMoney(totalNetWorth)}
          </motion.div>

          <p className="text-sm font-semibold text-brand-600 dark:text-brand-400 mb-3">
            {getAmountInWords(totalNetWorth)}
          </p>

          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-medium">
            <TrendingUp className="w-4 h-4 text-emerald-500" />
            <span>Up +8.2% this month • 4 Wallets Synced • Zero Excel formulas</span>
          </div>
        </div>

        {/* Wallets Overview Grid (Exactly like Budgeity's WalletOverviewWidget) */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Your Active Wallets
            </h4>
            <span className="text-xs text-slate-400">Real-time balance breakdown</span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {wallets.map((w) => (
              <div
                key={w.id}
                className="p-4 rounded-2xl bg-white dark:bg-zinc-800/60 border border-slate-200/90 dark:border-zinc-700/80 shadow-sm hover:-translate-y-0.5 transition-all"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {w.type}
                  </span>
                  <div
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: w.color }}
                  />
                </div>
                <h5 className="font-bold text-sm text-slate-900 dark:text-white truncate mb-1">
                  {w.name}
                </h5>
                <div className="text-base sm:text-lg font-bold font-mono text-slate-900 dark:text-white truncate">
                  {formatMoney(w.balance)}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Action Simulator Buttons */}
        <div className="mb-6 p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-zinc-950/60 border border-slate-200 dark:border-zinc-800">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-amber-500" />
              Tap an action to test live balance updates:
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Instant local state
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <button
              onClick={() => handleQuickAdd("Client Payment", "Income", "HDFC Bank", 35000, "income")}
              className="p-3 rounded-xl bg-white dark:bg-zinc-900 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 border border-slate-200 dark:border-zinc-800 hover:border-emerald-500/50 text-left transition-all hover:scale-[1.02] active:scale-95 text-xs shadow-sm"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-semibold text-slate-900 dark:text-white">
                  + Salary / Income
                </span>
                <Plus className="w-3.5 h-3.5 text-emerald-500" />
              </div>
              <span className="text-emerald-600 dark:text-emerald-400 font-bold font-mono">
                +{formatMoney(35000)}
              </span>
            </button>

            <button
              onClick={() => handleQuickAdd("Coffee & Snacks", "Food", "Cash Wallet", 220, "expense")}
              className="p-3 rounded-xl bg-white dark:bg-zinc-900 hover:bg-rose-50 dark:hover:bg-rose-950/30 border border-slate-200 dark:border-zinc-800 hover:border-rose-500/50 text-left transition-all hover:scale-[1.02] active:scale-95 text-xs shadow-sm"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-semibold text-slate-900 dark:text-white">
                  - Coffee Break
                </span>
                <Minus className="w-3.5 h-3.5 text-rose-500" />
              </div>
              <span className="text-rose-600 dark:text-rose-400 font-bold font-mono">
                -{formatMoney(220)}
              </span>
            </button>

            <button
              onClick={() => handleQuickAdd("Groceries Run", "Groceries", "Rewards Card", 2750, "expense")}
              className="p-3 rounded-xl bg-white dark:bg-zinc-900 hover:bg-rose-50 dark:hover:bg-rose-950/30 border border-slate-200 dark:border-zinc-800 hover:border-rose-500/50 text-left transition-all hover:scale-[1.02] active:scale-95 text-xs shadow-sm"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-semibold text-slate-900 dark:text-white">
                  - Groceries
                </span>
                <Minus className="w-3.5 h-3.5 text-rose-500" />
              </div>
              <span className="text-rose-600 dark:text-rose-400 font-bold font-mono">
                -{formatMoney(2750)}
              </span>
            </button>

            <button
              onClick={() => handleQuickAdd("Cab / Petrol", "Transport", "HDFC Bank", 850, "expense")}
              className="p-3 rounded-xl bg-white dark:bg-zinc-900 hover:bg-rose-50 dark:hover:bg-rose-950/30 border border-slate-200 dark:border-zinc-800 hover:border-rose-500/50 text-left transition-all hover:scale-[1.02] active:scale-95 text-xs shadow-sm"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-semibold text-slate-900 dark:text-white">
                  - Fuel / Ride
                </span>
                <Minus className="w-3.5 h-3.5 text-rose-500" />
              </div>
              <span className="text-rose-600 dark:text-rose-400 font-bold font-mono">
                -{formatMoney(850)}
              </span>
            </button>
          </div>
        </div>

        {/* Recent Transactions List (Exactly like Budgeity's RecentTransactionsWidget) */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-brand-500" />
              Recent Transactions
            </h4>
            <span className="text-xs text-brand-600 dark:text-brand-400 font-semibold">
              Auto-Categorized
            </span>
          </div>

          <div className="space-y-2">
            <AnimatePresence initial={false}>
              {transactions.slice(0, 3).map((tx) => (
                <motion.div
                  key={tx.id}
                  initial={{ opacity: 0, height: 0, y: -8 }}
                  animate={{ opacity: 1, height: "auto", y: 0 }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.3 }}
                  className="flex items-center justify-between p-3 rounded-2xl bg-white dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700/70 text-xs shadow-sm"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center font-bold shrink-0 ${
                        tx.type === "income"
                          ? "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400"
                          : "bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {tx.type === "income" ? (
                        <TrendingUp className="w-4 h-4" />
                      ) : (
                        <TrendingDown className="w-4 h-4" />
                      )}
                    </div>
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white block">
                        {tx.title}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        {tx.wallet} • {tx.category} • {tx.time}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`font-mono font-bold text-sm ${
                      tx.type === "income"
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-slate-900 dark:text-white"
                    }`}
                  >
                    {tx.type === "income" ? "+" : "-"}
                    {formatMoney(tx.amount)}
                  </span>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>

        {/* Bottom Callout Bar */}
        <div className="mt-6 pt-5 border-t border-slate-200/80 dark:border-zinc-800/80 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <Sparkles className="w-4 h-4 text-brand-600 dark:text-brand-400 shrink-0" />
            <span>Ready to track your real finances with this speed?</span>
          </div>

          <button
            onClick={() => navigate("/login?mode=signup")}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-md shadow-brand-500/20 hover:scale-105 active:scale-95 transition-all"
          >
            <span>Set Up Your Free Dashboard</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*                                Hero Header                                 */
/* -------------------------------------------------------------------------- */

const Hero = () => {
  const navigate = useNavigate();

  return (
    <section className="relative pt-32 pb-20 lg:pt-44 lg:pb-32 overflow-hidden">
      {/* Background Subtle Ambience */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[450px] bg-gradient-to-tr from-brand-500/20 via-emerald-400/10 to-teal-500/20 blur-[140px] rounded-full pointer-events-none -z-10" />

      <div className="container mx-auto px-4 relative z-10 max-w-7xl">
        <div className="text-center max-w-4xl mx-auto">
          {/* Release Badge */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-white/80 dark:bg-zinc-900/80 border border-slate-200/80 dark:border-zinc-800 shadow-sm backdrop-blur-md mb-8 hover:border-brand-500/40 transition-colors"
          >
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-brand-500"></span>
            </span>
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 tracking-wide">
              Budgeity v{APP_VERSION}
            </span>
            <span className="text-slate-300 dark:text-zinc-700">|</span>
            <span className="text-xs font-medium text-brand-600 dark:text-brand-400 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" /> 100% Free & Client-Side Private
            </span>
          </motion.div>

          {/* Clean Modern Headline */}
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.1 }}
            className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.12] mb-6"
          >
            Smart personal finance,{" "}
            <span className="bg-gradient-to-r from-brand-600 via-emerald-500 to-teal-500 dark:from-brand-400 dark:via-emerald-300 dark:to-teal-300 bg-clip-text text-transparent">
              engineered for clarity.
            </span>
          </motion.h1>

          {/* Subtitle */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.2 }}
            className="text-lg sm:text-xl text-slate-600 dark:text-slate-400 max-w-2xl mx-auto mb-10 leading-relaxed font-normal"
          >
            Say goodbye to fragile formulas and clunky, ad-ridden apps. Budgeity gives
            you instant logging, multi-wallets, smart budgets, and actionable analytics
            with complete privacy.
          </motion.p>

          {/* Dual CTAs (Smooth, zero-flicker GPU transition) */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.3 }}
            className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto justify-center mb-8"
          >
            <button
              onClick={() => navigate("/login?mode=signup")}
              className="group relative inline-flex items-center justify-center gap-2.5 px-8 py-4 w-full sm:w-auto rounded-2xl font-bold text-white bg-gradient-to-r from-brand-600 to-emerald-600 hover:from-brand-500 hover:to-emerald-500 shadow-xl shadow-brand-500/25 hover:shadow-brand-500/40 hover:-translate-y-0.5 active:translate-y-0 transform-gpu transition-all duration-300 ease-out"
            >
              <span>Get Started Free</span>
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform duration-300" />
            </button>

            <button
              onClick={() => navigate("/login")}
              className="inline-flex items-center justify-center gap-2 px-8 py-4 w-full sm:w-auto rounded-2xl font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-800 shadow-sm hover:border-slate-300 dark:hover:border-zinc-700 transition-all duration-300"
            >
              Sign In
            </button>
          </motion.div>
        </div>

        {/* Live Interactive Dashboard Preview Component */}
        <LiveDashboardPreview />
      </div>
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/*      2. Interactive Expense Logger (Real Budgeity Add Modal Design)        */
/* -------------------------------------------------------------------------- */

const InteractiveExpenseLogger = () => {
  const [activeType, setActiveType] = useState<"expense" | "income">("expense");
  const [typedAmount, setTypedAmount] = useState<string>("240");
  const [selectedCategory, setSelectedCategory] = useState<string>("Food");
  const [selectedWallet, setSelectedWallet] = useState<string>("Cash");
  const [isLogged, setIsLogged] = useState<boolean>(false);

  const categories = [
    { name: "Food", icon: Coffee },
    { name: "Shopping", icon: ShoppingBag },
    { name: "Transport", icon: Car },
    { name: "Entertainment", icon: Film },
  ];

  const handleDigit = (digit: string) => {
    if (typedAmount.length < 7) {
      setTypedAmount((prev) => (prev === "0" ? digit : prev + digit));
    }
  };

  const handleSuffix = (multiplier: number) => {
    const num = parseFloat(typedAmount) || 0;
    if (num > 0) {
      setTypedAmount(String(num * multiplier));
    }
  };

  const handleDelete = () => {
    setTypedAmount((prev) => (prev.length > 1 ? prev.slice(0, -1) : "0"));
  };

  const handleSave = () => {
    setIsLogged(true);
    setTimeout(() => {
      setIsLogged(false);
      setTypedAmount("0");
    }, 2000);
  };

  return (
    <section className="py-24 bg-slate-100/70 dark:bg-zinc-950 border-t border-slate-200/80 dark:border-zinc-800/80 transition-colors duration-300">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 text-xs font-semibold mb-4">
            TRANSACTION SPEED
          </div>
          <h2 className="text-3xl sm:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-4">
            Log transactions in under 2 seconds.
          </h2>
          <p className="text-slate-600 dark:text-slate-400 text-lg">
            Experience our custom number pad and instant categorization. Test it live below.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch max-w-5xl mx-auto">
          {/* Comparison Side: The Spreadsheet Nightmare */}
          <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 flex flex-col justify-between shadow-sm">
            <div>
              <div className="flex items-center justify-between mb-6">
                <span className="text-xs font-bold uppercase tracking-wider text-rose-500 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" /> The Spreadsheet Struggle
                </span>
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-rose-500/10 text-rose-500">
                  45 Seconds Friction
                </span>
              </div>

              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
                Pinch, zoom, type, syntax error.
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
                Spreadsheets fail on mobile. Opening a sheet, locating the right row,
                and manually typing amounts causes 85% of people to quit tracking within a week.
              </p>

              {/* Mock Broken Spreadsheet UI */}
              <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-3 font-mono text-[11px] text-slate-500 space-y-1.5 select-none">
                <div className="flex items-center justify-between pb-1 border-b border-slate-200 dark:border-zinc-800 font-bold text-slate-400">
                  <span>Date</span>
                  <span>Category</span>
                  <span>Amount</span>
                </div>
                <div className="flex justify-between">
                  <span>05/10/26</span>
                  <span>Groceries</span>
                  <span className="text-slate-700 dark:text-slate-300">₹3,400</span>
                </div>
                <div className="flex justify-between bg-rose-500/10 p-1 rounded text-rose-500 font-bold">
                  <span>05/10/26</span>
                  <span>Lunch</span>
                  <span>#VALUE! (Formula Broken)</span>
                </div>
                <div className="flex justify-between opacity-50">
                  <span>05/10/26</span>
                  <span>Uber Ride</span>
                  <span>₹420</span>
                </div>
              </div>
            </div>

            <div className="pt-6 mt-6 border-t border-slate-100 dark:border-zinc-800 flex items-center gap-2 text-xs text-rose-500 font-medium">
              <X className="w-4 h-4" />
              <span>Result: Forgotten receipts and inaccurate budgets.</span>
            </div>
          </div>

          {/* Interactive Modal Preview (Budgeity's Actual AddTransactionModal Design) */}
          <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-2xl flex flex-col justify-between text-slate-900 dark:text-white">
            <div>
              {/* Type Switcher (Expense / Income) */}
              <div className="flex rounded-xl bg-slate-100 dark:bg-zinc-800 p-1 mb-4">
                <button
                  onClick={() => setActiveType("expense")}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    activeType === "expense"
                      ? "bg-rose-500 text-white shadow-sm"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                >
                  Expense
                </button>
                <button
                  onClick={() => setActiveType("income")}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    activeType === "income"
                      ? "bg-emerald-500 text-white shadow-sm"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                >
                  Income
                </button>
              </div>

              {/* Amount Display with Wallet & Category tags */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 mb-4 flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 uppercase font-semibold">
                    Wallet: {selectedWallet} • {selectedCategory}
                  </span>
                  <div
                    className={`text-3xl font-black font-mono ${
                      activeType === "income"
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-slate-900 dark:text-white"
                    }`}
                  >
                    ₹{typedAmount}
                  </div>
                </div>

                {isLogged && (
                  <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500 text-white font-bold text-xs shadow-md"
                  >
                    <Check className="w-4 h-4" /> Saved!
                  </motion.div>
                )}
              </div>

              {/* Category Quick Selector */}
              <div className="flex items-center gap-2 mb-4 overflow-x-auto pb-1">
                {categories.map((c) => (
                  <button
                    key={c.name}
                    onClick={() => setSelectedCategory(c.name)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all shrink-0 ${
                      selectedCategory === c.name
                        ? "bg-brand-600 text-white shadow-sm"
                        : "bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-zinc-700"
                    }`}
                  >
                    <c.icon className="w-3.5 h-3.5" />
                    {c.name}
                  </button>
                ))}
              </div>

              {/* Real Budgeity CustomNumberPad with Indian Shortcuts (k, L) */}
              <div className="grid grid-cols-4 gap-2 text-center text-sm font-bold font-mono">
                {["7", "8", "9"].map((k) => (
                  <button
                    key={k}
                    onClick={() => handleDigit(k)}
                    className="py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-900 dark:text-white transition-all active:scale-95"
                  >
                    {k}
                  </button>
                ))}
                <button
                  onClick={() => handleSuffix(1000)}
                  className="py-2.5 rounded-xl bg-brand-50 dark:bg-brand-950/40 hover:bg-brand-100 text-brand-600 dark:text-brand-400 font-bold transition-all active:scale-95"
                >
                  k
                </button>

                {["4", "5", "6"].map((k) => (
                  <button
                    key={k}
                    onClick={() => handleDigit(k)}
                    className="py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-900 dark:text-white transition-all active:scale-95"
                  >
                    {k}
                  </button>
                ))}
                <button
                  onClick={() => handleSuffix(100000)}
                  className="py-2.5 rounded-xl bg-brand-50 dark:bg-brand-950/40 hover:bg-brand-100 text-brand-600 dark:text-brand-400 font-bold transition-all active:scale-95"
                >
                  L
                </button>

                {["1", "2", "3"].map((k) => (
                  <button
                    key={k}
                    onClick={() => handleDigit(k)}
                    className="py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-900 dark:text-white transition-all active:scale-95"
                  >
                    {k}
                  </button>
                ))}
                <button
                  onClick={handleDelete}
                  className="py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 text-rose-600 dark:text-rose-400 font-bold transition-all active:scale-95"
                >
                  DEL
                </button>

                {["0", "00", "."].map((k) => (
                  <button
                    key={k}
                    onClick={() => handleDigit(k)}
                    className="py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-900 dark:text-white transition-all active:scale-95"
                  >
                    {k}
                  </button>
                ))}
                <button
                  onClick={() => setTypedAmount("0")}
                  className="py-2.5 rounded-xl bg-slate-200 dark:bg-zinc-700 text-slate-600 dark:text-slate-300 font-bold transition-all active:scale-95"
                >
                  C
                </button>
              </div>
            </div>

            <button
              onClick={handleSave}
              disabled={isLogged}
              className="mt-5 w-full py-3.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm shadow-lg shadow-brand-500/25 transition-all hover:scale-[1.01] active:scale-95 flex items-center justify-center gap-2"
            >
              <span>{isLogged ? "Saved in 1.8s!" : "Save Transaction (Test It)"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/*             3. Smart Multi-Wallet Engine (Real Wallets Showcase)           */
/* -------------------------------------------------------------------------- */

const MultiWalletSection = () => {
  const [selectedWalletId, setSelectedWalletId] = useState<string>("hdfc");

  const walletOptions = [
    {
      id: "hdfc",
      name: "HDFC Salary Account",
      type: "Primary Bank",
      balance: "₹1,84,500",
      spent: "₹34,200 this mo.",
      color: "#10b981",
      currency: "INR",
      icon: Wallet,
      desc: "Salary auto-deposits, recurring rent bills, and SIP investments.",
    },
    {
      id: "cash",
      name: "Physical Cash Pocket",
      type: "Cash Wallet",
      balance: "₹6,450",
      spent: "₹1,850 this mo.",
      color: "#f59e0b",
      currency: "INR",
      icon: Coffee,
      desc: "Small daily local expenses, tea, transport, and street vendors.",
    },
    {
      id: "emergency",
      name: "Emergency Reserve",
      type: "Savings Vault",
      balance: "₹3,50,000",
      spent: "0 withdrawals",
      color: "#8b5cf6",
      currency: "INR",
      icon: Target,
      desc: "Protected buffer with zero debit card access for high savings discipline.",
    },
    {
      id: "forex",
      name: "Travel Forex (USD)",
      type: "Multi-Currency",
      balance: "$1,450",
      spent: "$320 this trip",
      color: "#3b82f6",
      currency: "USD",
      icon: CreditCard,
      desc: "Zero-markup international card for overseas trips and subscriptions.",
    },
  ];

  const currentWallet = walletOptions.find((w) => w.id === selectedWalletId)!;

  return (
    <section className="py-24 bg-white dark:bg-black border-t border-slate-200/80 dark:border-zinc-800/80 transition-colors duration-300">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 text-xs font-semibold mb-4">
            MULTI-WALLET ENGINE
          </div>
          <h2 className="text-3xl sm:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-4">
            Every rupee in its rightful place.
          </h2>
          <p className="text-slate-600 dark:text-slate-400 text-lg">
            Stop guessing your real available balance. Segment Cash, Checking, Forex,
            and Emergency Funds with autonomous tracking.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center max-w-5xl mx-auto">
          {/* Wallet List Selectors */}
          <div className="lg:col-span-6 space-y-3">
            {walletOptions.map((wallet) => {
              const isSelected = wallet.id === selectedWalletId;
              return (
                <button
                  key={wallet.id}
                  onClick={() => setSelectedWalletId(wallet.id)}
                  className={`w-full p-4 rounded-2xl text-left border transition-all flex items-center justify-between ${
                    isSelected
                      ? "bg-slate-900 dark:bg-zinc-800 text-white border-slate-800 dark:border-zinc-700 shadow-xl"
                      : "bg-slate-50 dark:bg-zinc-900/60 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-zinc-800 hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                        isSelected
                          ? "bg-emerald-500/20 text-emerald-400"
                          : "bg-slate-200 dark:bg-zinc-800 text-slate-600 dark:text-slate-400"
                      }`}
                    >
                      <wallet.icon className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-bold text-sm">{wallet.name}</p>
                      <p className="text-xs text-slate-400">{wallet.type}</p>
                    </div>
                  </div>
                  <span className="font-mono font-bold text-sm">{wallet.balance}</span>
                </button>
              );
            })}
          </div>

          {/* Active Wallet Detailed Card Preview */}
          <div className="lg:col-span-6">
            <motion.div
              key={currentWallet.id}
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.3 }}
              className="p-8 rounded-3xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-xl flex flex-col justify-between"
            >
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {currentWallet.type}
                </span>
                <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold">
                  Active Sync
                </span>
              </div>

              <h4 className="text-2xl font-black text-slate-900 dark:text-white mb-2">
                {currentWallet.name}
              </h4>
              <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
                {currentWallet.desc}
              </p>

              <div className="p-5 rounded-2xl bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 mb-6">
                <span className="text-xs text-slate-400 block uppercase font-semibold mb-1">
                  Current Available Balance
                </span>
                <div className="text-3xl sm:text-4xl font-black font-mono text-slate-900 dark:text-white">
                  {currentWallet.balance}
                </div>
                <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
                  <span>{currentWallet.spent}</span>
                  <span className="font-semibold text-brand-600 dark:text-brand-400">
                    Currency: {currentWallet.currency}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-medium">
                <span>Supports custom icons & colors</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                  <Check size={14} /> Instant Wallet Switcher
                </span>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/*        4. Interactive Savings Goal Planner (Real Budgeity Goals)           */
/* -------------------------------------------------------------------------- */

const SavingsGoalPlanner = () => {
  const [monthlySavings, setMonthlySavings] = useState<number>(15000);
  const [selectedGoal, setSelectedGoal] = useState<{
    title: string;
    target: number;
    icon: LucideIcon;
  }>({
    title: "6-Month Emergency Cushion",
    target: 180000,
    icon: Shield,
  });

  const goals: {
    title: string;
    target: number;
    icon: LucideIcon;
  }[] = [
    { title: "6-Month Emergency Cushion", target: 180000, icon: Shield },
    { title: "Dream Japan Vacation", target: 250000, icon: Plane },
    { title: "Pro Creator Workstation", target: 320000, icon: Laptop },
    { title: "Home Down Payment", target: 1200000, icon: Home },
  ];

  const monthsToTarget = Math.max(1, Math.ceil(selectedGoal.target / monthlySavings));
  const targetYear = new Date().getFullYear() + Math.floor(monthsToTarget / 12);
  const targetMonthIndex = (new Date().getMonth() + (monthsToTarget % 12)) % 12;
  const monthNames = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const targetMonthName = monthNames[targetMonthIndex];

  return (
    <section className="py-24 bg-slate-50 dark:bg-zinc-950 border-t border-slate-200/80 dark:border-zinc-800/80 transition-colors duration-300">
      <div className="container mx-auto px-4 max-w-5xl">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 text-xs font-semibold mb-4">
            GOAL PLANNING ENGINE
          </div>
          <h2 className="text-3xl sm:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-4">
            Simulate your financial goals.
          </h2>
          <p className="text-slate-600 dark:text-slate-400 text-lg">
            See how small, consistent budget guards turn your dreams into achievable milestones.
          </p>
        </div>

        <div className="rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-6 sm:p-10 shadow-lg">
          {/* Milestone Target Pickers */}
          <div className="mb-8">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-3">
              Select Your Target Goal:
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {goals.map((g) => {
                const GoalIcon = g.icon;
                return (
                  <button
                    key={g.title}
                    onClick={() => setSelectedGoal(g)}
                    className={`p-3.5 rounded-2xl text-left border transition-all text-xs ${
                      selectedGoal.title === g.title
                        ? "bg-brand-50 dark:bg-brand-950/40 border-brand-500 text-brand-900 dark:text-brand-300 font-bold ring-2 ring-brand-500/20"
                        : "bg-slate-50 dark:bg-zinc-800/50 border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-slate-300 hover:border-slate-300"
                    }`}
                  >
                    <span className="w-8 h-8 rounded-lg bg-brand-500/10 dark:bg-brand-500/20 flex items-center justify-center text-brand-600 dark:text-brand-400 mb-2">
                      <GoalIcon size={18} />
                    </span>
                    <span className="block font-semibold line-clamp-1">{g.title}</span>
                    <span className="text-slate-500 dark:text-slate-400 font-mono text-[11px]">
                      ₹{g.target.toLocaleString("en-IN")}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Monthly Savings Range Slider */}
          <div className="mb-8 p-6 rounded-2xl bg-slate-50 dark:bg-zinc-950 border border-slate-200/80 dark:border-zinc-800">
            <div className="flex justify-between items-center mb-3">
              <span className="text-sm font-bold text-slate-700 dark:text-slate-200">
                Monthly Savings Budget:
              </span>
              <span className="text-2xl font-black font-mono text-brand-600 dark:text-brand-400">
                ₹{monthlySavings.toLocaleString("en-IN")}/mo
              </span>
            </div>

            <input
              type="range"
              min={2000}
              max={100000}
              step={1000}
              value={monthlySavings}
              onChange={(e) => setMonthlySavings(Number(e.target.value))}
              className="w-full h-2.5 bg-slate-200 dark:bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
            />
            <div className="flex justify-between text-[11px] text-slate-400 mt-2 font-mono">
              <span>₹2,000/mo</span>
              <span>₹50,000/mo</span>
              <span>₹1,00,000/mo</span>
            </div>
          </div>

          {/* Dynamic Result Banner */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 p-6 rounded-2xl bg-gradient-to-r from-brand-600 via-emerald-600 to-teal-700 text-white shadow-xl">
            <div>
              <span className="text-xs text-white/80 block uppercase tracking-wider font-semibold">
                Time to Achieve
              </span>
              <span className="text-3xl sm:text-4xl font-black font-mono">
                {monthsToTarget} Months
              </span>
            </div>

            <div>
              <span className="text-xs text-white/80 block uppercase tracking-wider font-semibold">
                Target Freedom Date
              </span>
              <span className="text-3xl sm:text-4xl font-black font-mono">
                {targetMonthName} {targetYear}
              </span>
            </div>

            <div className="flex flex-col justify-center">
              <span className="text-xs text-white/80 block font-semibold mb-1">
                Savings Adherence:
              </span>
              <p className="text-xs text-emerald-100">
                Visualizing goals increases completion rates by an average of{" "}
                <span className="font-bold underline">34%</span>.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/*                  5. Why Ditch Spreadsheets (Showdown)                      */
/* -------------------------------------------------------------------------- */

const ComparisonSection = () => {
  const comparisons = [
    {
      metric: "Logging Speed",
      spreadsheet: "45-60s per receipt (pinch, zoom, find cell)",
      budgeity: "Under 2 seconds (built-in tactile number pad)",
    },
    {
      metric: "Mobile Experience",
      spreadsheet: "Clunky rows, horizontal scrolling, accidental deletes",
      budgeity: "Responsive touch UI with clean dark & light mode",
    },
    {
      metric: "Multi-Wallet Management",
      spreadsheet: "Complex nested formulas prone to #REF! errors",
      budgeity: "Automatic balance sync with one-tap wallet switches",
    },
    {
      metric: "Privacy & Data Selling",
      spreadsheet: "Stored on big-tech servers and analyzed for ad targeting",
      budgeity: "100% Client-side privacy, zero telemetry, zero ads",
    },
    {
      metric: "Data Ownership",
      spreadsheet: "Manual copy-paste or locked proprietary formats",
      budgeity: "1-Click instant export to clean Excel, CSV, or PDF",
    },
  ];

  return (
    <section className="py-24 bg-white dark:bg-black border-t border-slate-200/80 dark:border-zinc-800/80 transition-colors duration-300">
      <div className="container mx-auto px-4 max-w-5xl">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-50 dark:bg-brand-900/30 text-brand-600 dark:text-brand-400 text-xs font-semibold mb-4">
            THE REAL DIFFERENCE
          </div>
          <h2 className="text-3xl sm:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-4">
            Why ditch spreadsheets?
          </h2>
          <p className="text-slate-600 dark:text-slate-400 text-lg">
            Spreadsheets are for accounting departments. Budgeity is for living your life.
          </p>
        </div>

        <div className="space-y-4">
          {comparisons.map((item, idx) => (
            <div
              key={idx}
              className="p-5 sm:p-6 rounded-2xl bg-slate-50 dark:bg-zinc-900/60 border border-slate-200/80 dark:border-zinc-800 grid grid-cols-1 md:grid-cols-12 gap-4 items-center"
            >
              <div className="md:col-span-3 font-bold text-slate-900 dark:text-white text-sm sm:text-base">
                {item.metric}
              </div>

              {/* The Old Way */}
              <div className="md:col-span-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/40 text-rose-700 dark:text-rose-400 text-xs flex items-center gap-2.5">
                <X className="w-4 h-4 shrink-0 text-rose-500" />
                <span>{item.spreadsheet}</span>
              </div>

              {/* The Budgeity Way */}
              <div className="md:col-span-5 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/40 text-emerald-800 dark:text-emerald-300 text-xs font-medium flex items-center gap-2.5">
                <Check className="w-4 h-4 shrink-0 text-emerald-500 font-bold" />
                <span>{item.budgeity}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/*                                6. FAQ Section                              */
/* -------------------------------------------------------------------------- */

const FAQSection = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const faqs: { q: string; a: React.ReactNode }[] = [
    {
      q: "Is Budgeity really completely free?",
      a: "Yes! There are no trial periods, no hidden paywalls, and no subscription tiers. Every feature — from multi-wallets and recurring bills to custom export and budget intelligence — is 100% free.",
    },
    {
      q: "How does Budgeity keep my financial records private?",
      a: (
        <div className="space-y-2">
          <p>
            We adhere strictly to client-side data sovereignty. Your balances and receipts are never sold, licensed, or fed into ad-targeting algorithms. You own your financial records completely.
          </p>
          <p>
            Read our full privacy commitments in our{" "}
            <Link
              to="/privacy-policy"
              className="text-brand-600 dark:text-brand-400 font-semibold hover:underline inline-flex items-center gap-1"
            >
              Privacy Policy <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>{" "}
            and{" "}
            <Link
              to="/terms-of-service"
              className="text-brand-600 dark:text-brand-400 font-semibold hover:underline inline-flex items-center gap-1"
            >
              Terms of Service <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
            .
          </p>
        </div>
      ),
    },
    {
      q: "Does Budgeity support Indian Lakhs & Crores as well as USD?",
      a: "Yes. You can toggle between Indian numbering (₹1,50,000) and International numbering ($150,000) with a single click. Budgeity handles both natively.",
    },
    {
      q: "What happens if I lose my internet connection?",
      a: "Budgeity is built with an offline-first architecture. You can log expenses anywhere — on flights, in underground metros, or spotty networks. Everything syncs cleanly when you're back online.",
    },
    {
      q: "How can I generate a strong password for my account?",
      a: (
        <div className="space-y-2">
          <p>
            We recommend using a strong, unique password with at least 8 characters including uppercase, lowercase, numbers, and special symbols.
          </p>
          <p>
            You can generate a secure password instantly with our companion tool:{" "}
            <a
              href="https://calc.aurabyte.in/calcify/pwd"
              target="_blank"
              rel="noopener noreferrer"
              className="text-brand-600 dark:text-brand-400 font-semibold hover:underline inline-flex items-center gap-1"
            >
              Password Generator <ExternalLink className="w-3.5 h-3.5" />
            </a>
            .
          </p>
        </div>
      ),
    },
    {
      q: "Can I export all my data if I need it for taxes?",
      a: "Absolutely. With 1 click, export all historical data to formatted Excel (.xlsx), CSV, or clean PDF summaries whenever you need.",
    },
  ];

  return (
    <section className="py-24 bg-slate-50 dark:bg-zinc-950 border-t border-slate-200/80 dark:border-zinc-800/80 transition-colors duration-300">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-50 dark:bg-brand-900/30 text-brand-600 dark:text-brand-400 text-xs font-semibold mb-4">
            QUESTIONS ANSWERED
          </div>
          <h2 className="text-3xl sm:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-4">
            Frequently Asked Questions
          </h2>
          <p className="text-slate-600 dark:text-slate-400 text-lg">
            Straightforward answers about our security, pricing, and philosophy.
          </p>
        </div>

        <div className="space-y-4">
          {faqs.map((faq, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={idx}
                className="rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 overflow-hidden"
              >
                <button
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full p-6 text-left flex items-center justify-between gap-4 font-bold text-slate-900 dark:text-white text-base sm:text-lg"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`w-5 h-5 text-slate-400 transition-transform duration-300 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25 }}
                    >
                      <div className="px-6 pb-6 text-sm text-slate-600 dark:text-slate-400 leading-relaxed border-t border-slate-100 dark:border-zinc-800/80 pt-4">
                        {faq.a}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/*                                7. Grand CTA                                */
/* -------------------------------------------------------------------------- */

const GrandCTA = () => {
  const navigate = useNavigate();

  return (
    <section className="py-24 bg-white dark:bg-black relative overflow-hidden transition-colors duration-300">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="relative rounded-[2.5rem] bg-gradient-to-br from-brand-600 via-emerald-600 to-teal-800 p-8 sm:p-16 text-center text-white overflow-hidden shadow-2xl">
          {/* Ambient Lighting Orbs */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-white/15 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-black/25 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2 pointer-events-none" />

          <div className="relative z-10 max-w-3xl mx-auto">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/20 backdrop-blur-md text-white text-xs font-semibold mb-6">
              <Sparkles className="w-3.5 h-3.5" /> Setup takes under 30 seconds
            </span>

            <h2 className="text-3xl sm:text-5xl font-black tracking-tight mb-6 leading-tight">
              Ready to take true command of your financial future?
            </h2>

            <p className="text-emerald-100 text-lg sm:text-xl mb-10 max-w-2xl mx-auto font-normal">
              No credit card required. No complex setups. Start tracking right now
              and experience immediate peace of mind.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <button
                onClick={() => navigate("/login?mode=signup")}
                className="w-full sm:w-auto px-9 py-4 bg-white text-brand-700 hover:text-brand-800 rounded-2xl font-bold text-base shadow-xl hover:shadow-2xl hover:scale-105 active:scale-95 transition-all duration-300"
              >
                Create Free Account
              </button>
              <button
                onClick={() => navigate("/login")}
                className="w-full sm:w-auto px-8 py-4 bg-brand-700/50 hover:bg-brand-700/70 border border-white/20 text-white rounded-2xl font-semibold text-base backdrop-blur-md transition-all duration-300"
              >
                Sign In to Existing
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/*                               8. Modern Footer                             */
/* -------------------------------------------------------------------------- */

const Footer = () => {
  return (
    <footer className="bg-slate-50 dark:bg-black border-t border-slate-200/80 dark:border-zinc-800/80 py-16 transition-colors duration-300">
      <div className="container mx-auto px-4 max-w-7xl">
        <div className="flex flex-col md:flex-row justify-between items-center gap-8 mb-12">
          {/* Logo & Tagline */}
          <div className="flex items-center gap-3">
            <img src={logo} alt="Budgeity Logo" className="w-9 h-9" />
            <div>
              <span className="font-extrabold text-xl text-slate-900 dark:text-white tracking-tight">
                Budgeity
              </span>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Modern personal finance & budget intelligence
              </p>
            </div>
          </div>

          {/* Operational Indicator */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 text-xs font-medium text-slate-600 dark:text-slate-300">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            All systems operational • v{APP_VERSION}
          </div>
        </div>

        <div className="pt-8 border-t border-slate-200/60 dark:border-zinc-800/60 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div>&copy; {new Date().getFullYear()} Budgeity. All rights reserved.</div>
          <div className="flex items-center gap-6">
            <span>Client-side encrypted</span>
            <span>Zero telemetry</span>
            <span>1-Click export anywhere</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

/* -------------------------------------------------------------------------- */
/*                            Main Landing Page                               */
/* -------------------------------------------------------------------------- */

const LandingPage: React.FC = () => {
  const { user, loading } = useAuth();
  const { theme, toggleTheme } = useData();
  const navigate = useNavigate();

  // Redirect if already logged in
  useEffect(() => {
    if (!loading && user) {
      navigate("/dashboard");
    }
  }, [user, loading, navigate]);

  if (loading) return null;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-black overflow-x-hidden selection:bg-brand-500/30 transition-colors duration-300">
      {/* Floating Modern Header */}
      <nav className="fixed top-0 sm:top-4 left-0 sm:left-1/2 sm:-translate-x-1/2 w-full sm:w-[calc(100%-2rem)] max-w-6xl z-50 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-xl border-b sm:border border-slate-200/70 dark:border-zinc-800/70 shadow-sm sm:shadow-lg rounded-none sm:rounded-2xl transition-all duration-300">
        <div className="px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-4">
          {/* Brand */}
          <div
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="flex items-center gap-3 cursor-pointer shrink-0"
          >
            <img src={logo} alt="Budgeity Logo" className="w-8 h-8 sm:w-9 sm:h-9" />
            <span className="font-extrabold text-lg sm:text-xl text-slate-900 dark:text-white tracking-tight">
              Budgeity
            </span>
          </div>

          {/* Action Links */}
          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            {/* Theme Toggle (Sun / Moon) */}
            <button
              onClick={toggleTheme}
              className="w-10 h-10 flex items-center justify-center rounded-xl bg-slate-100/90 dark:bg-zinc-900/90 text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-zinc-800 hover:text-brand-600 dark:hover:text-brand-400 transition-all duration-200 shrink-0"
              title={
                theme === "dark"
                  ? "Switch to Light Mode"
                  : "Switch to Dark Mode"
              }
            >
              {theme === "dark" ? (
                <Sun className="w-5 h-5 text-amber-400" />
              ) : (
                <Moon className="w-5 h-5 text-slate-600" />
              )}
            </button>

            <div className="h-5 w-[1px] bg-slate-200 dark:bg-zinc-800 hidden sm:block"></div>

            <button
              onClick={() => navigate("/login")}
              className="text-sm sm:text-base font-semibold text-slate-700 dark:text-slate-200 hover:text-brand-600 dark:hover:text-brand-400 transition-colors px-2 sm:px-3"
            >
              Sign In
            </button>

            <button
              onClick={() => navigate("/login?mode=signup")}
              className="px-4 py-2 sm:px-5 sm:py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-bold shadow-md shadow-brand-500/20 text-sm sm:text-base hover:scale-[1.02] active:scale-95 transition-all"
            >
              Get Started
            </button>
          </div>
        </div>
      </nav>

      {/* Main Landing Page Experience */}
      <Hero />
      <InteractiveExpenseLogger />
      <MultiWalletSection />
      <SavingsGoalPlanner />
      <ComparisonSection />
      <FAQSection />
      <GrandCTA />
      <Footer />
    </div>
  );
};

export default LandingPage;
