import React from "react";
import { useTranslation } from "react-i18next";
import { useHousehold } from "../context/HouseholdContext";
import { useAuth } from "../context/AuthContext";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Home,
  Users,
  Settings,
  Plus,
  ArrowRight,
  Shield,
  Check,
  X,
  Database,
  ArrowLeft,
} from "lucide-react";
import { ICON_MAP } from "../utils";
import { useToast } from "../context/ToastContext";

const Households: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { success } = useToast();
  
  const {
    households,
    activeWorkspace,
    switchWorkspace,
    pendingInvites,
    acceptInvite,
    declineInvite,
    isLoadingHouseholds,
  } = useHousehold();

  const handleSwitch = (id: string, name: string) => {
    switchWorkspace({ type: "household", id, name });
    success(`Switched to workspace: ${name}`);
  };

  const handleManage = (id: string, name: string) => {
    switchWorkspace({ type: "household", id, name });
    navigate("/household-settings");
  };

  const triggerCreate = () => {
    setSearchParams({ action: "create-household" });
  };

  // Quick helper to determine role display
  const getRoleDisplay = (role: string) => {
    switch (role) {
      case "owner":
        return { label: "Owner", color: "text-amber-600 bg-amber-50 dark:bg-amber-500/10 dark:text-amber-400" };
      case "admin":
        return { label: "Admin", color: "text-indigo-600 bg-indigo-50 dark:bg-indigo-500/10 dark:text-indigo-400" };
      case "member":
        return { label: "Member", color: "text-emerald-600 bg-emerald-50 dark:bg-emerald-500/10 dark:text-emerald-400" };
      default:
        return { label: "Viewer", color: "text-slate-500 bg-slate-50 dark:bg-white/5 dark:text-slate-400" };
    }
  };

  return (
    <div className="space-y-8 pb-24">
      {/* Top Banner Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-4 border-b border-slate-200 dark:border-white/5">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Households
          </h2>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mt-1">
            Manage your shared budgets and family finance workspaces
          </p>
        </div>
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={triggerCreate}
          className="flex items-center justify-center gap-2 px-5 py-2.5 bg-brand-600 hover:bg-brand-500 text-white rounded-2xl font-bold shadow-lg shadow-brand-500/25 transition-all text-sm self-start sm:self-auto"
        >
          <Plus size={18} strokeWidth={2.5} />
          Create Household
        </motion.button>
      </div>

      {/* Pending Invites Section */}
      {pendingInvites.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-xs font-black uppercase tracking-widest text-amber-500 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
            Pending Invitations ({pendingInvites.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pendingInvites.map((inv) => (
              <motion.div
                key={inv.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-5 bg-amber-500/5 border border-amber-500/20 rounded-[2rem] flex items-center justify-between gap-4 shadow-sm"
              >
                <div className="min-w-0">
                  <h4 className="text-base font-bold text-slate-900 dark:text-white truncate">
                    {inv.householdName}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                    Invited by <strong className="text-slate-700 dark:text-zinc-300">{inv.invitedByName}</strong> as <span className="capitalize font-semibold text-brand-600 dark:text-brand-400">{inv.role}</span>
                  </p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button
                    onClick={async () => {
                      await acceptInvite(inv.id);
                      success(`Joined ${inv.householdName}!`);
                    }}
                    className="p-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl shadow-md transition-all active:scale-95 flex items-center justify-center"
                    title="Accept Invitation"
                  >
                    <Check size={18} strokeWidth={2.5} />
                  </button>
                  <button
                    onClick={async () => {
                      await declineInvite(inv.id);
                    }}
                    className="p-2.5 bg-slate-200 dark:bg-white/5 hover:bg-slate-300 text-slate-500 dark:text-zinc-400 rounded-xl transition-all active:scale-95 flex items-center justify-center"
                    title="Decline Invitation"
                  >
                    <X size={18} strokeWidth={2.5} />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Households Grid */}
      <div className="space-y-4">
        <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 dark:text-zinc-500">
          Your Workspaces
        </h3>
        
        {isLoadingHouseholds ? (
          <div className="py-20 flex justify-center items-center text-slate-400">
            <div className="w-8 h-8 rounded-full border-2 border-brand-500/20 border-t-brand-500 animate-spin" />
          </div>
        ) : households.length === 0 ? (
          <div className="p-8 text-center bg-white dark:bg-zinc-900/50 rounded-[2.5rem] border border-dashed border-slate-200 dark:border-white/5 py-16">
            <div className="w-16 h-16 bg-slate-100 dark:bg-zinc-800 rounded-2xl flex items-center justify-center mx-auto text-slate-400 mb-4">
              <Home size={32} />
            </div>
            <h4 className="text-lg font-bold text-slate-900 dark:text-white">No Shared Households</h4>
            <p className="text-sm text-slate-500 dark:text-zinc-400 mt-2 max-w-sm mx-auto">
              Create a household space to track finances, bills, and budgets together with family members.
            </p>
            <button
              onClick={triggerCreate}
              className="mt-6 px-6 py-2.5 bg-brand-600 hover:bg-brand-500 text-white font-bold rounded-2xl shadow-lg shadow-brand-500/25 transition-all text-sm inline-flex items-center gap-2"
            >
              <Plus size={16} strokeWidth={2.5} />
              Create First Household
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Real Households */}
            {households.map((h) => {
              const myMember = h.members.find((m) => m.uid === user?.uid);
              const myRole = myMember?.role || "viewer";
              const roleInfo = getRoleDisplay(myRole);
              const isActive = activeWorkspace.type === "household" && activeWorkspace.id === h.id;

              return (
                <motion.div
                  key={h.id}
                  whileHover={{ y: -4 }}
                  className={`p-6 bg-white dark:bg-zinc-900 rounded-[2.5rem] border transition-all duration-300 flex flex-col justify-between h-56 shadow-sm hover:shadow-md ${
                    isActive
                      ? "border-brand-500/35 ring-2 ring-brand-500/10 shadow-brand-500/5"
                      : "border-slate-200 dark:border-white/5"
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    {/* Icon */}
                    <div className="w-12 h-12 rounded-2xl bg-brand-500/10 dark:bg-brand-500/15 flex items-center justify-center text-2xl shrink-0">
                      {(() => {
                        const IconComp = h.icon ? ICON_MAP[h.icon] : null;
                        return IconComp ? (
                          <IconComp size={24} className="text-brand-500" />
                        ) : (
                          <Home size={24} className="text-brand-500" />
                        );
                      })()}
                    </div>
                    {/* Role Badge */}
                    <span className={`text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-md ${roleInfo.color}`}>
                      {roleInfo.label}
                    </span>
                  </div>

                  {/* Body details */}
                  <div className="mt-4 min-w-0">
                    <h4 className="text-lg font-black tracking-tight text-slate-900 dark:text-white truncate">
                      {h.name}
                    </h4>
                    <p className="text-xs font-semibold text-slate-500 dark:text-zinc-500 mt-1 flex items-center gap-1.5">
                      <Users size={14} />
                      {h.members.filter((m) => m.status === "active").length} Members
                    </p>
                  </div>

                  {/* Actions footer */}
                  <div className="flex items-center gap-2 mt-5 pt-3 border-t border-slate-100 dark:border-white/5">
                    {isActive ? (
                      <span className="flex-1 text-center py-2 bg-brand-500/10 text-brand-600 dark:text-brand-400 rounded-xl text-xs font-black uppercase tracking-wider select-none">
                        Active Workspace
                      </span>
                    ) : (
                      <button
                        onClick={() => handleSwitch(h.id, h.name)}
                        className="flex-1 py-2 bg-slate-100 dark:bg-white/5 hover:bg-brand-500 hover:text-white dark:hover:bg-brand-600 rounded-xl text-xs font-bold text-slate-700 dark:text-zinc-300 transition-colors flex items-center justify-center gap-1 active:scale-[0.98]"
                      >
                        Switch
                        <ArrowRight size={12} />
                      </button>
                    )}
                    <button
                      onClick={() => handleManage(h.id, h.name)}
                      className="p-2 bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-500 dark:text-zinc-400 rounded-xl transition-all active:scale-[0.98] flex items-center justify-center"
                      title="Manage Household Settings"
                    >
                      <Settings size={16} />
                    </button>
                  </div>
                </motion.div>
              );
            })}

            {/* Create New Card */}
            <motion.button
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              onClick={triggerCreate}
              className="p-6 bg-slate-50/50 dark:bg-zinc-900/20 hover:bg-slate-50 dark:hover:bg-zinc-800/20 border-2 border-dashed border-slate-200 dark:border-zinc-800 rounded-[2.5rem] flex flex-col items-center justify-center text-slate-400 hover:text-brand-500 dark:hover:text-brand-400 hover:border-brand-500/50 dark:hover:border-brand-500/50 transition-all cursor-pointer h-56 gap-3"
            >
              <div className="w-12 h-12 rounded-full border-2 border-dashed border-current flex items-center justify-center group-hover:scale-105 transition-transform">
                <Plus size={24} strokeWidth={2} />
              </div>
              <span className="text-sm font-bold tracking-tight">Create New Household</span>
            </motion.button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Households;
