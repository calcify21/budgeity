import React, { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Shield,
  Cpu,
  Users,
  Database,
  MessageSquare,
  Share2,
  ArrowUp,
  ArrowDown,
  Plus,
  Trash2,
  Save,
  RotateCcw,
  RefreshCw,
  Play,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Search,
  ChevronRight,
  Wrench,
  Power,
  Ban,
  Check,
  X,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useData } from "../context/DataContext";
import { useToast } from "../context/ToastContext";
import { cn } from "../utils";
import Tooltip from "../components/Tooltip";
import AdminFeedback from "./AdminFeedback";
import AdminReferrals from "./AdminReferrals";

const BACKEND_URL = import.meta.env.VITE_AI_BACKEND_URL || "http://localhost:5001";

type AdminTab = "models" | "auth" | "database" | "feedback" | "referrals";
type RoleKey = "SUPERVISOR" | "TRANSACTION" | "QUERY" | "RESPONSE_GENERATOR";

const ROLES: { id: RoleKey; label: string; desc: string }[] = [
  { id: "SUPERVISOR", label: "Supervisor", desc: "Classifies user intent & follow-ups" },
  { id: "TRANSACTION", label: "Transaction", desc: "Parses create, update & delete actions" },
  { id: "QUERY", label: "Query", desc: "Extracts exact figures & breakdowns" },
  { id: "RESPONSE_GENERATOR", label: "Response", desc: "Crafts the final user-facing reply" },
];

interface ModelEntry {
  provider: "google" | "groq";
  model: string;
  keyEnv: string;
  enabled: boolean;
  thinkingLevel?: string;
  reasoningEffort?: string;
}

interface AiConfig {
  providerEnabled: { google: boolean; groq: boolean };
  requestTimeoutMs: number;
  historyLimit: number;
  models: Record<RoleKey, ModelEntry[]>;
}

const TABS: { id: AdminTab; label: string; icon: LucideIcon }[] = [
  { id: "models", label: "AI Models", icon: Cpu },
  { id: "auth", label: "Users & Auth", icon: Users },
  { id: "database", label: "Database", icon: Database },
  { id: "feedback", label: "Feedback", icon: MessageSquare },
  { id: "referrals", label: "Referrals", icon: Share2 },
];

export const AdminHub: React.FC = () => {
  const { user } = useAuth();
  const { isAdmin } = useData();
  const { success, error: toastError } = useToast();

  const [tab, setTab] = useState<AdminTab>("models");

  // AI Models state
  const [aiConfig, setAiConfig] = useState<AiConfig | null>(null);
  const [keyStatus, setKeyStatus] = useState<Record<string, boolean>>({});
  const [allowedKeyEnvs, setAllowedKeyEnvs] = useState<string[]>([
    "GOOGLE_SUPERVISOR_KEY",
    "GOOGLE_AGENT_KEY",
    "GROQ_API_KEY",
  ]);
  const [activeRole, setActiveRole] = useState<RoleKey>("SUPERVISOR");
  const [loadingAi, setLoadingAi] = useState(false);
  const [savingAi, setSavingAi] = useState(false);
  const [liveCatalog, setLiveCatalog] = useState<{
    google: { id: string; displayName: string; thinking?: boolean }[];
    groq: { id: string; displayName: string }[];
    errors?: Record<string, string>;
  } | null>(null);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [testResult, setTestResult] = useState<Record<string, { ok: boolean; latencyMs?: number; text: string }>>({});
  const [testingKey, setTestingKey] = useState<string | null>(null);

  // Add model form
  const [newProvider, setNewProvider] = useState<"google" | "groq">("google");
  const [newModel, setNewModel] = useState("");
  const [newKeyEnv, setNewKeyEnv] = useState("GOOGLE_AGENT_KEY");
  const [newEffort, setNewEffort] = useState("minimal");

  // Auth Users state
  const [authUsers, setAuthUsers] = useState<any[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [userSearch, setUserSearch] = useState("");

  // DB Explorer state
  const [collections, setCollections] = useState<{ id: string; count: number }[]>([]);
  const [activeCol, setActiveCol] = useState<string>("users");
  const [colDocs, setColDocs] = useState<any[]>([]);
  const [loadingDb, setLoadingDb] = useState(false);
  const [docSearch, setDocSearch] = useState("");
  const [selectedDoc, setSelectedDoc] = useState<{
    path: string;
    id: string;
    data: any;
    subcollections: string[];
  } | null>(null);
  const [docDraft, setDocDraft] = useState("");
  const [savingDoc, setSavingDoc] = useState(false);
  const [fixingDups, setFixingDups] = useState(false);

  const authFetch = useCallback(
    async (path: string, init: RequestInit = {}) => {
      if (!user) throw new Error("Not signed in");
      const token = await user.getIdToken();
      const res = await fetch(`${BACKEND_URL}${path}`, {
        ...init,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          ...(init.headers || {}),
        },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
      return data;
    },
    [user],
  );

  const loadAiConfig = useCallback(async () => {
    setLoadingAi(true);
    try {
      const data = await authFetch("/api/admin/ai-config");
      setAiConfig(data.config);
      setKeyStatus(data.keyStatus || {});
      if (Array.isArray(data.allowedKeyEnvs)) setAllowedKeyEnvs(data.allowedKeyEnvs);
    } catch (e: any) {
      toastError(e.message || "Failed to load AI config");
    } finally {
      setLoadingAi(false);
    }
  }, [authFetch, toastError]);

  const loadAuthUsers = useCallback(async () => {
    setLoadingUsers(true);
    try {
      const data = await authFetch("/api/admin/auth/users");
      setAuthUsers(data.users || []);
    } catch (e: any) {
      toastError(e.message || "Failed to load users");
    } finally {
      setLoadingUsers(false);
    }
  }, [authFetch, toastError]);

  const loadCollections = useCallback(async () => {
    setLoadingDb(true);
    try {
      const data = await authFetch("/api/admin/db/collections");
      const cols = data.collections || [];
      setCollections(cols);
      const target = cols.some((c: any) => c.id === activeCol) ? activeCol : cols[0]?.id;
      if (target) {
        setActiveCol(target);
        const colData = await authFetch(`/api/admin/db/collection?name=${encodeURIComponent(target)}`);
        setColDocs(colData.docs || []);
      }
    } catch (e: any) {
      toastError(e.message || "Failed to load database collections");
    } finally {
      setLoadingDb(false);
    }
  }, [authFetch, activeCol, toastError]);

  const loadCollectionDocs = useCallback(
    async (colName: string) => {
      setActiveCol(colName);
      setSelectedDoc(null);
      setLoadingDb(true);
      try {
        const colData = await authFetch(`/api/admin/db/collection?name=${encodeURIComponent(colName)}`);
        setColDocs(colData.docs || []);
      } catch (e: any) {
        toastError(e.message || "Failed to load documents");
      } finally {
        setLoadingDb(false);
      }
    },
    [authFetch, toastError],
  );

  const openDoc = async (docPath: string) => {
    setLoadingDb(true);
    try {
      const data = await authFetch(`/api/admin/db/doc?path=${encodeURIComponent(docPath)}`);
      setSelectedDoc(data);
      setDocDraft(JSON.stringify(data.data, null, 2));
    } catch (e: any) {
      toastError(e.message || "Failed to load document");
    } finally {
      setLoadingDb(false);
    }
  };

  useEffect(() => {
    if (!user || !isAdmin) return;
    if (tab === "models" && !aiConfig) loadAiConfig();
    if (tab === "auth" && authUsers.length === 0) loadAuthUsers();
    if (tab === "database" && collections.length === 0) loadCollections();
  }, [tab, user, isAdmin]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!user || !isAdmin) {
    return (
      <div className="max-w-lg mx-auto my-20 p-8 rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-center space-y-3">
        <Shield size={32} className="mx-auto text-rose-500" />
        <h2 className="text-xl font-bold text-slate-900 dark:text-zinc-100">Admin access required</h2>
        <p className="text-sm text-slate-500 dark:text-zinc-400">
          This console is restricted to accounts with <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-zinc-800">_meta.role = "admin"</code>.
        </p>
      </div>
    );
  }

  // ─── AI Config mutations ────────────────────────────────────────
  const updateRoleModels = (role: RoleKey, updater: (list: ModelEntry[]) => ModelEntry[]) => {
    setAiConfig((prev) =>
      prev ? { ...prev, models: { ...prev.models, [role]: updater([...(prev.models[role] || [])]) } } : prev,
    );
  };

  const moveModel = (role: RoleKey, index: number, delta: number) => {
    updateRoleModels(role, (list) => {
      const target = index + delta;
      if (target < 0 || target >= list.length) return list;
      const [item] = list.splice(index, 1);
      list.splice(target, 0, item);
      return list;
    });
  };

  const saveAiConfig = async () => {
    if (!aiConfig) return;
    setSavingAi(true);
    try {
      const data = await authFetch("/api/admin/ai-config", {
        method: "PUT",
        body: JSON.stringify({ config: aiConfig }),
      });
      setAiConfig(data.config);
      success("AI routing saved live (no redeploy needed)");
    } catch (e: any) {
      toastError(e.message || "Failed to save AI config");
    } finally {
      setSavingAi(false);
    }
  };

  const resetAiConfig = async () => {
    setSavingAi(true);
    try {
      const data = await authFetch("/api/admin/ai-config/reset", { method: "POST" });
      setAiConfig(data.config);
      success("Reset AI routing to defaults");
    } catch (e: any) {
      toastError(e.message || "Reset failed");
    } finally {
      setSavingAi(false);
    }
  };

  const fetchCatalog = async () => {
    setLoadingCatalog(true);
    try {
      const data = await authFetch("/api/admin/providers/models");
      setLiveCatalog(data);
      success("Fetched live provider models");
    } catch (e: any) {
      toastError(e.message || "Failed to fetch live models");
    } finally {
      setLoadingCatalog(false);
    }
  };

  const handleTestModel = async (role: RoleKey, idx: number, m: ModelEntry) => {
    const key = `${role}-${idx}`;
    setTestingKey(key);
    try {
      const data = await authFetch("/api/admin/ai-test", {
        method: "POST",
        body: JSON.stringify({
          modelConfig: m,
          prompt: "Reply with exactly: Budgeity OK",
          timeoutMs: aiConfig?.requestTimeoutMs || 18000,
        }),
      });
      setTestResult((p) => ({
        ...p,
        [key]: { ok: true, latencyMs: data.latencyMs, text: data.output },
      }));
    } catch (e: any) {
      setTestResult((p) => ({ ...p, [key]: { ok: false, text: e.message || "Failed" } }));
    } finally {
      setTestingKey(null);
    }
  };

  const addModelToRole = () => {
    const trimmed = newModel.trim();
    if (!trimmed) return;
    const entry: ModelEntry = {
      provider: newProvider,
      model: trimmed,
      keyEnv: newKeyEnv,
      enabled: true,
      ...(newProvider === "google" ? { thinkingLevel: newEffort || "minimal" } : { reasoningEffort: newEffort || "low" }),
    };
    updateRoleModels(activeRole, (list) => [...list, entry]);
    setNewModel("");
    success(`Added ${trimmed} to ${activeRole} (click Save to apply)`);
  };

  const toggleUserField = async (targetUid: string, patch: { disabled?: boolean; role?: "admin" | "user" }) => {
    try {
      await authFetch(`/api/admin/auth/users/${encodeURIComponent(targetUid)}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
      setAuthUsers((prev) => prev.map((u) => (u.uid === targetUid ? { ...u, ...patch } : u)));
      success("Updated user");
    } catch (e: any) {
      toastError(e.message || "Update failed");
    }
  };

  const saveDocChanges = async () => {
    if (!selectedDoc) return;
    let parsed: any;
    try {
      parsed = JSON.parse(docDraft);
    } catch {
      toastError("Invalid JSON — fix syntax before saving");
      return;
    }
    setSavingDoc(true);
    try {
      await authFetch("/api/admin/db/doc", {
        method: "PUT",
        body: JSON.stringify({ path: selectedDoc.path, data: parsed }),
      });
      setSelectedDoc({ ...selectedDoc, data: parsed });
      success(`Saved ${selectedDoc.path}`);
    } catch (e: any) {
      toastError(e.message || "Save failed");
    } finally {
      setSavingDoc(false);
    }
  };

  const deleteSelectedDoc = async () => {
    if (!selectedDoc) return;
    if (!window.confirm(`Permanently delete ${selectedDoc.path}?`)) return;
    try {
      await authFetch(`/api/admin/db/doc?path=${encodeURIComponent(selectedDoc.path)}`, {
        method: "DELETE",
      });
      success(`Deleted ${selectedDoc.path}`);
      setSelectedDoc(null);
      loadCollectionDocs(activeCol);
    } catch (e: any) {
      toastError(e.message || "Delete failed");
    }
  };

  const fixAllDuplicateIds = async () => {
    setFixingDups(true);
    try {
      const data = await authFetch("/api/admin/health/fix-duplicate-ids", { method: "POST" });
      const total = (data.fixedDocs || []).reduce((s: number, d: any) => s + d.fixed, 0);
      success(total > 0 ? `Repaired ${total} duplicate ID(s)` : "All transaction IDs are already unique!");
      if (tab === "database") loadCollectionDocs(activeCol);
      if (tab === "auth") loadAuthUsers();
    } catch (e: any) {
      toastError(e.message || "Repair failed");
    } finally {
      setFixingDups(false);
    }
  };

  const filteredUsers = authUsers.filter((u) => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      u.email.toLowerCase().includes(q) ||
      u.displayName.toLowerCase().includes(q) ||
      u.uid.toLowerCase().includes(q)
    );
  });

  const filteredDocs = colDocs.filter((d) => {
    const q = docSearch.trim().toLowerCase();
    if (!q) return true;
    return d.id.toLowerCase().includes(q) || String(d.preview || "").toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6 pb-24 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-2xl bg-brand-500/10 text-brand-600 dark:text-brand-400 flex items-center justify-center">
              <Shield size={19} />
            </span>
            Admin Hub
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 mt-1">
            Live AI routing, provider toggles, authentication, Firestore explorer, feedback &amp; referrals.
          </p>
        </div>
        <button
          type="button"
          onClick={fixAllDuplicateIds}
          disabled={fixingDups}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 self-start sm:self-auto"
        >
          {fixingDups ? <Loader2 size={14} className="animate-spin" /> : <Wrench size={14} />}
          Repair duplicate tx IDs
        </button>
      </div>

      {/* Animated Tab Bar */}
      <div className="flex items-center gap-1 p-1 rounded-2xl bg-slate-100/90 dark:bg-zinc-900/90 border border-slate-200/70 dark:border-zinc-800 overflow-x-auto">
        {TABS.map((tItem) => {
          const active = tab === tItem.id;
          return (
            <button
              key={tItem.id}
              type="button"
              onClick={() => setTab(tItem.id)}
              className={cn(
                "relative flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer shrink-0",
                active
                  ? "text-slate-900 dark:text-zinc-100"
                  : "text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200",
              )}
            >
              {active && (
                <motion.span
                  layoutId="adminHubActiveTab"
                  transition={{ type: "spring", stiffness: 360, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-white dark:bg-zinc-800 shadow-xs"
                />
              )}
              <tItem.icon size={14} className="relative z-10" />
              <span className="relative z-10">{tItem.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        {tab === "models" && (
          <motion.div
            key="tab-models"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="space-y-5"
          >
            {loadingAi || !aiConfig ? (
              <div className="flex items-center justify-center py-16 text-slate-400 gap-2 text-sm">
                <Loader2 size={18} className="animate-spin" /> Loading live AI config…
              </div>
            ) : (
              <>
                {/* Providers + Runtime Controls */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-bold text-slate-800 dark:text-zinc-100">Providers &amp; Keys</h2>
                      <button
                        type="button"
                        onClick={fetchCatalog}
                        disabled={loadingCatalog}
                        className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-brand-600 dark:text-brand-400 hover:underline cursor-pointer disabled:opacity-50"
                      >
                        {loadingCatalog ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
                        Fetch live models
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      {(["google", "groq"] as const).map((prov) => {
                        const enabled = aiConfig.providerEnabled[prov];
                        return (
                          <button
                            key={prov}
                            type="button"
                            onClick={() =>
                              setAiConfig({
                                ...aiConfig,
                                providerEnabled: { ...aiConfig.providerEnabled, [prov]: !enabled },
                              })
                            }
                            className={cn(
                              "flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer",
                              enabled
                                ? "bg-emerald-500/5 border-emerald-500/30 text-emerald-700 dark:text-emerald-300"
                                : "bg-slate-100 dark:bg-zinc-800/60 border-slate-200 dark:border-zinc-700 text-slate-400",
                            )}
                          >
                            <span className="capitalize">{prov}</span>
                            <Power size={14} />
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {allowedKeyEnvs.map((k) => (
                        <span
                          key={k}
                          className={cn(
                            "inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-mono font-medium",
                            keyStatus[k]
                              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                              : "bg-rose-500/10 text-rose-600 dark:text-rose-400",
                          )}
                        >
                          {keyStatus[k] ? <Check size={10} /> : <X size={10} />}
                          {k}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 space-y-3">
                    <h2 className="text-sm font-bold text-slate-800 dark:text-zinc-100">Runtime Settings</h2>
                    <div className="grid grid-cols-2 gap-3">
                      <label className="space-y-1">
                        <span className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                          Timeout (ms)
                        </span>
                        <input
                          type="number"
                          min={3000}
                          max={60000}
                          step={1000}
                          value={aiConfig.requestTimeoutMs}
                          onChange={(e) =>
                            setAiConfig({ ...aiConfig, requestTimeoutMs: Number(e.target.value) || 18000 })
                          }
                          className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-xs font-mono"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                          History window (msgs)
                        </span>
                        <input
                          type="number"
                          min={2}
                          max={60}
                          step={2}
                          value={aiConfig.historyLimit}
                          onChange={(e) =>
                            setAiConfig({ ...aiConfig, historyLimit: Number(e.target.value) || 24 })
                          }
                          className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-xs font-mono"
                        />
                      </label>
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={saveAiConfig}
                        disabled={savingAi}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                      >
                        {savingAi ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                        Save Live Config
                      </button>
                      <Tooltip content="Reset to code defaults" side="top" className="w-auto h-auto inline-flex">
                        <button
                          type="button"
                          onClick={resetAiConfig}
                          disabled={savingAi}
                          className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-600 dark:text-zinc-300 cursor-pointer"
                        >
                          <RotateCcw size={15} />
                        </button>
                      </Tooltip>
                    </div>
                  </div>
                </div>

                {/* Role selector */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                  {ROLES.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setActiveRole(r.id)}
                      className={cn(
                        "p-3 rounded-2xl border text-left transition-all cursor-pointer",
                        activeRole === r.id
                          ? "bg-brand-500/10 border-brand-500/40"
                          : "bg-white dark:bg-zinc-900 border-slate-200/80 dark:border-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700",
                      )}
                    >
                      <div className="text-xs font-bold text-slate-900 dark:text-zinc-100">{r.label}</div>
                      <div className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5 line-clamp-1">{r.desc}</div>
                    </button>
                  ))}
                </div>

                {/* Fallback Chain List */}
                <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-800 dark:text-zinc-100">
                      Fallback Chain · <span className="text-brand-600 dark:text-brand-400">{activeRole}</span>
                    </h3>
                    <span className="text-[11px] text-slate-400">Top model runs first</span>
                  </div>

                  <div className="space-y-2">
                    {(aiConfig.models[activeRole] || []).map((m, idx) => {
                      const tKey = `${activeRole}-${idx}`;
                      const tr = testResult[tKey];
                      return (
                        <div
                          key={`${m.provider}-${m.model}-${idx}`}
                          className={cn(
                            "p-3 rounded-xl border transition-all space-y-2",
                            m.enabled
                              ? "bg-slate-50/80 dark:bg-zinc-950/70 border-slate-200/80 dark:border-zinc-800"
                              : "bg-slate-100/50 dark:bg-zinc-900/40 border-dashed border-slate-300 dark:border-zinc-700 opacity-60",
                          )}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="w-5 h-5 rounded-md bg-slate-200/80 dark:bg-zinc-800 text-[10px] font-bold flex items-center justify-center shrink-0">
                                {idx + 1}
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-brand-500/10 text-brand-600 dark:text-brand-400 text-[10px] font-semibold uppercase">
                                {m.provider}
                              </span>
                              <span className="text-xs font-mono font-semibold text-slate-800 dark:text-zinc-100 truncate">
                                {m.model}
                              </span>
                              <span className="text-[10px] text-slate-400 font-mono hidden sm:inline">
                                ({m.thinkingLevel ? `think:${m.thinkingLevel}` : m.reasoningEffort ? `effort:${m.reasoningEffort}` : "default"})
                              </span>
                            </div>

                            <div className="flex items-center gap-1">
                              <Tooltip content="Test model" side="top" className="w-auto h-auto inline-flex">
                                <button
                                  type="button"
                                  disabled={testingKey === tKey}
                                  onClick={() => handleTestModel(activeRole, idx, m)}
                                  className="p-1.5 rounded-lg text-brand-600 dark:text-brand-400 hover:bg-brand-500/10 cursor-pointer disabled:opacity-50"
                                >
                                  {testingKey === tKey ? <Loader2 size={13} className="animate-spin" /> : <Play size={13} />}
                                </button>
                              </Tooltip>
                              <Tooltip content={m.enabled ? "Disable" : "Enable"} side="top" className="w-auto h-auto inline-flex">
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateRoleModels(activeRole, (list) => {
                                      list[idx] = { ...list[idx], enabled: !list[idx].enabled };
                                      return list;
                                    })
                                  }
                                  className={cn(
                                    "p-1.5 rounded-lg cursor-pointer",
                                    m.enabled
                                      ? "text-emerald-600 hover:bg-emerald-500/10"
                                      : "text-slate-400 hover:bg-slate-200 dark:hover:bg-zinc-800",
                                  )}
                                >
                                  <Power size={13} />
                                </button>
                              </Tooltip>
                              <Tooltip content="Move up" side="top" className="w-auto h-auto inline-flex">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => moveModel(activeRole, idx, -1)}
                                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200 dark:hover:bg-zinc-800 disabled:opacity-30 cursor-pointer"
                                >
                                  <ArrowUp size={13} />
                                </button>
                              </Tooltip>
                              <Tooltip content="Move down" side="top" className="w-auto h-auto inline-flex">
                                <button
                                  type="button"
                                  disabled={idx === aiConfig.models[activeRole].length - 1}
                                  onClick={() => moveModel(activeRole, idx, 1)}
                                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200 dark:hover:bg-zinc-800 disabled:opacity-30 cursor-pointer"
                                >
                                  <ArrowDown size={13} />
                                </button>
                              </Tooltip>
                              <Tooltip content="Remove" side="top" className="w-auto h-auto inline-flex">
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateRoleModels(activeRole, (list) => list.filter((_, i) => i !== idx))
                                  }
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </Tooltip>
                            </div>
                          </div>

                          {tr && (
                            <div
                              className={cn(
                                "text-[11px] font-mono px-2.5 py-1.5 rounded-lg",
                                tr.ok
                                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                                  : "bg-rose-500/10 text-rose-600 dark:text-rose-400",
                              )}
                            >
                              {tr.ok ? `OK (${tr.latencyMs}ms): ${tr.text}` : `ERROR: ${tr.text}`}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Add model row */}
                  <div className="pt-3 border-t border-slate-100 dark:border-zinc-800 grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <select
                      value={newProvider}
                      onChange={(e) => {
                        const p = e.target.value as "google" | "groq";
                        setNewProvider(p);
                        setNewKeyEnv(p === "groq" ? "GROQ_API_KEY" : "GOOGLE_AGENT_KEY");
                        setNewEffort(p === "groq" ? "low" : "minimal");
                      }}
                      className="sm:col-span-2 px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-xs"
                    >
                      <option value="google">Google</option>
                      <option value="groq">Groq</option>
                    </select>
                    <input
                      list={`catalog-${newProvider}`}
                      value={newModel}
                      onChange={(e) => setNewModel(e.target.value)}
                      placeholder="Model ID (e.g. gemini-3.5-flash-lite)"
                      className="sm:col-span-4 px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-xs font-mono"
                    />
                    <datalist id={`catalog-${newProvider}`}>
                      {(liveCatalog?.[newProvider] || []).map((cm) => (
                        <option key={cm.id} value={cm.id} />
                      ))}
                    </datalist>
                    <select
                      value={newKeyEnv}
                      onChange={(e) => setNewKeyEnv(e.target.value)}
                      className="sm:col-span-3 px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-[11px] font-mono"
                    >
                      {allowedKeyEnvs.map((k) => (
                        <option key={k} value={k}>
                          {k}
                        </option>
                      ))}
                    </select>
                    <input
                      value={newEffort}
                      onChange={(e) => setNewEffort(e.target.value)}
                      placeholder={newProvider === "google" ? "minimal" : "low/none"}
                      className="sm:col-span-2 px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-xs font-mono"
                    />
                    <button
                      type="button"
                      onClick={addModelToRole}
                      className="sm:col-span-1 inline-flex items-center justify-center p-2 rounded-xl bg-slate-900 dark:bg-zinc-100 text-white dark:text-zinc-900 cursor-pointer"
                    >
                      <Plus size={15} />
                    </button>
                  </div>
                </div>
              </>
            )}
          </motion.div>
        )}

        {tab === "auth" && (
          <motion.div
            key="tab-auth"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="space-y-4"
          >
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="flex-1 flex items-center gap-2 px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800">
                <Search size={14} className="text-slate-400" />
                <input
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search email, name, or UID…"
                  className="w-full bg-transparent text-xs outline-none"
                />
              </div>
              <button
                type="button"
                onClick={loadAuthUsers}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-xs font-semibold cursor-pointer"
              >
                <RefreshCw size={13} className={loadingUsers ? "animate-spin" : ""} /> Refresh
              </button>
            </div>

            <div className="space-y-2">
              {filteredUsers.map((u) => (
                <div
                  key={u.uid}
                  className="p-4 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900 dark:text-zinc-100 truncate">
                        {u.displayName || u.email || u.uid}
                      </span>
                      {u.role === "admin" && (
                        <span className="px-2 py-0.5 rounded-full bg-brand-500/15 text-brand-600 dark:text-brand-400 text-[10px] font-bold uppercase">
                          Admin
                        </span>
                      )}
                      {u.disabled && (
                        <span className="px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-600 text-[10px] font-bold uppercase">
                          Disabled
                        </span>
                      )}
                      {u.duplicateTxIds?.length > 0 && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[10px] font-bold">
                          <AlertTriangle size={10} /> {u.duplicateTxIds.length} dup ID
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-zinc-400 font-mono truncate">
                      {u.email} · {u.uid}
                    </div>
                    <div className="flex flex-wrap gap-3 text-[11px] text-slate-400">
                      <span>Providers: {u.providers.join(", ") || "—"}</span>
                      <span>Wallets: {u.walletCount}</span>
                      <span>Transactions: {u.txCount}</span>
                      <span>Currency: {u.currency || "—"}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        toggleUserField(u.uid, { role: u.role === "admin" ? "user" : "admin" })
                      }
                      className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-[11px] font-semibold cursor-pointer"
                    >
                      {u.role === "admin" ? "Remove Admin" : "Make Admin"}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleUserField(u.uid, { disabled: !u.disabled })}
                      className={cn(
                        "inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer",
                        u.disabled
                          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                          : "bg-rose-500/10 text-rose-600 dark:text-rose-400",
                      )}
                    >
                      {u.disabled ? <CheckCircle2 size={12} /> : <Ban size={12} />}
                      {u.disabled ? "Enable" : "Disable"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {tab === "database" && (
          <motion.div
            key="tab-db"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-4"
          >
            {/* Collections */}
            <div className="lg:col-span-3 space-y-1.5">
              <div className="flex items-center justify-between px-1 pb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Collections
                </span>
                <button type="button" onClick={loadCollections} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                  <RefreshCw size={12} className={loadingDb ? "animate-spin" : ""} />
                </button>
              </div>
              {collections.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => loadCollectionDocs(c.id)}
                  className={cn(
                    "w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer",
                    activeCol === c.id
                      ? "bg-brand-500/10 text-brand-700 dark:text-brand-300"
                      : "bg-white dark:bg-zinc-900 border border-slate-200/70 dark:border-zinc-800 text-slate-600 dark:text-zinc-300",
                  )}
                >
                  <span className="font-mono truncate">{c.id}</span>
                  <span className="text-[10px] opacity-70">{c.count}</span>
                </button>
              ))}
            </div>

            {/* Docs list + JSON viewer */}
            <div className="lg:col-span-9 space-y-3">
              {!selectedDoc ? (
                <>
                  <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800">
                    <Search size={14} className="text-slate-400" />
                    <input
                      value={docSearch}
                      onChange={(e) => setDocSearch(e.target.value)}
                      placeholder={`Filter ${activeCol} documents…`}
                      className="w-full bg-transparent text-xs outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    {filteredDocs.map((d) => (
                      <button
                        key={d.path}
                        type="button"
                        onClick={() => openDoc(d.path)}
                        className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200/70 dark:border-zinc-800 hover:border-brand-400/50 text-left transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-mono font-semibold text-slate-800 dark:text-zinc-100 truncate">
                              {d.id}
                            </span>
                            {d.role === "admin" && (
                              <span className="px-1.5 py-0.5 rounded bg-brand-500/15 text-brand-600 text-[9px] font-bold uppercase">
                                admin
                              </span>
                            )}
                            {d.duplicateTxIds?.length > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 text-[9px] font-bold">
                                dup IDs
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 truncate mt-0.5">
                            {d.preview || `${d.keys.length} fields`}
                            {d.txCount != null ? ` · ${d.txCount} tx` : ""}
                          </div>
                        </div>
                        <ChevronRight size={14} className="text-slate-400 shrink-0" />
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <div className="p-4 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <button
                        type="button"
                        onClick={() => setSelectedDoc(null)}
                        className="text-[11px] text-brand-600 dark:text-brand-400 hover:underline cursor-pointer"
                      >
                        ← Back to {activeCol}
                      </button>
                      <div className="text-xs font-mono font-bold text-slate-900 dark:text-zinc-100 mt-0.5">
                        {selectedDoc.path}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={saveDocChanges}
                        disabled={savingDoc}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                      >
                        {savingDoc ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />}
                        Save JSON
                      </button>
                      <button
                        type="button"
                        onClick={deleteSelectedDoc}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 text-xs font-semibold cursor-pointer"
                      >
                        <Trash2 size={12} /> Delete
                      </button>
                    </div>
                  </div>
                  {selectedDoc.subcollections.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="text-slate-400">Subcollections:</span>
                      {selectedDoc.subcollections.map((sub) => (
                        <button
                          key={sub}
                          type="button"
                          onClick={() => loadCollectionDocs(`${selectedDoc.path}/${sub}`)}
                          className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-zinc-800 font-mono hover:bg-brand-500/10 hover:text-brand-600 cursor-pointer"
                        >
                          {sub}
                        </button>
                      ))}
                    </div>
                  )}
                  <textarea
                    value={docDraft}
                    onChange={(e) => setDocDraft(e.target.value)}
                    spellCheck={false}
                    className="w-full h-[460px] p-3 rounded-xl bg-slate-950 text-emerald-300 font-mono text-[11.5px] leading-relaxed outline-none border border-slate-800 resize-y"
                  />
                </div>
              )}
            </div>
          </motion.div>
        )}

        {tab === "feedback" && (
          <motion.div key="tab-feedback" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <AdminFeedback />
          </motion.div>
        )}

        {tab === "referrals" && (
          <motion.div key="tab-referrals" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <AdminReferrals />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AdminHub;
