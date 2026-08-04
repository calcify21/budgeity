import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  Receipt,
  PieChart,
  TrendingUp,
  Home,
  ArrowRight,
  Wallet,
} from "lucide-react";

export const NotFoundPage: React.FC = () => {
  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center py-12 px-4 select-none">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-lg mx-auto text-center flex flex-col items-center justify-center"
      >
        {/* 404 Illustration with Ambient Radial Glowing Backdrop */}
        <div className="relative flex justify-center items-center w-full mb-8">
          <div className="absolute inset-0 max-w-xs mx-auto bg-gradient-to-r from-brand-500/20 via-teal-500/20 to-brand-600/20 rounded-full blur-3xl opacity-70 dark:opacity-40 animate-pulse" />
          <img
            src="assets/images/404.png"
            alt="Oops, page is lost"
            className="relative mx-auto w-72 sm:w-80 max-w-full drop-shadow-xl transition-transform hover:scale-105 duration-300 block"
            onError={(e) => {
              // Fallback icon if image asset is unavailable
              e.currentTarget.style.display = "none";
              const parent = e.currentTarget.parentElement;
              if (parent) {
                const fallback = document.createElement("div");
                fallback.className = "w-32 h-32 rounded-3xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center text-brand-500 my-4";
                fallback.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/></svg>`;
                parent.appendChild(fallback);
              }
            }}
          />
        </div>

        <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold mb-3 tracking-tight text-slate-900 dark:text-white">
          Oops, page not found
        </h1>

        <p className="text-base sm:text-lg text-slate-500 dark:text-zinc-400 mb-8 max-w-md mx-auto leading-relaxed">
          The page or transaction view you're looking for doesn't exist or has been moved.
        </p>

        {/* Budgeity Quick Navigation Feature Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full max-w-lg mx-auto mb-8">
          <Link
            to="/dashboard"
            className="flex flex-col items-center p-3.5 rounded-2xl border border-slate-200 dark:border-zinc-800/80 bg-white/80 dark:bg-zinc-900/60 hover:border-brand-500 dark:hover:border-brand-500 shadow-sm hover:shadow-md backdrop-blur transition-all group"
          >
            <LayoutDashboard className="w-5 h-5 text-brand-500 mb-1.5 group-hover:scale-110 transition-transform" />
            <span className="text-xs font-semibold text-slate-800 dark:text-zinc-200">
              Dashboard
            </span>
          </Link>

          <Link
            to="/transactions"
            className="flex flex-col items-center p-3.5 rounded-2xl border border-slate-200 dark:border-zinc-800/80 bg-white/80 dark:bg-zinc-900/60 hover:border-brand-500 dark:hover:border-brand-500 shadow-sm hover:shadow-md backdrop-blur transition-all group"
          >
            <Receipt className="w-5 h-5 text-brand-500 mb-1.5 group-hover:scale-110 transition-transform" />
            <span className="text-xs font-semibold text-slate-800 dark:text-zinc-200">
              Transactions
            </span>
          </Link>

          <Link
            to="/budgets"
            className="flex flex-col items-center p-3.5 rounded-2xl border border-slate-200 dark:border-zinc-800/80 bg-white/80 dark:bg-zinc-900/60 hover:border-brand-500 dark:hover:border-brand-500 shadow-sm hover:shadow-md backdrop-blur transition-all group"
          >
            <PieChart className="w-5 h-5 text-brand-500 mb-1.5 group-hover:scale-110 transition-transform" />
            <span className="text-xs font-semibold text-slate-800 dark:text-zinc-200">
              Budgets
            </span>
          </Link>

          <Link
            to="/analytics"
            className="flex flex-col items-center p-3.5 rounded-2xl border border-slate-200 dark:border-zinc-800/80 bg-white/80 dark:bg-zinc-900/60 hover:border-brand-500 dark:hover:border-brand-500 shadow-sm hover:shadow-md backdrop-blur transition-all group"
          >
            <TrendingUp className="w-5 h-5 text-brand-500 mb-1.5 group-hover:scale-110 transition-transform" />
            <span className="text-xs font-semibold text-slate-800 dark:text-zinc-200">
              Analytics
            </span>
          </Link>
        </div>

        {/* Action Button to Dashboard */}
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-brand-600 hover:bg-brand-700 text-white font-semibold shadow-lg shadow-brand-500/20 hover:shadow-brand-500/35 transition-all group"
        >
          <Home className="w-4 h-4" />
          <span>Return to Dashboard</span>
          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
        </Link>
      </motion.div>
    </div>
  );
};

export default NotFoundPage;
