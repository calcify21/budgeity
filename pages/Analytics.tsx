import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useData } from "../context/DataContext";
import { motion, AnimatePresence } from "framer-motion";
import {
  DndContext,
  DragEndEvent,
  DragOverEvent,
  DragOverlay,
  DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  MeasuringStrategy,
  UniqueIdentifier,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Settings,
  X,
  Plus,
  GripVertical,
  Wallet,
  Users,
  RotateCcw,
  Check,
  ShieldCheck,
  LayoutGrid,
  PieChart as PieChartIcon,
  AlignLeft,
  Activity,
  ArrowLeftRight,
  CalendarDays,
  Flame,
  Layers,
  Target,
  Calculator,
  Droplets,
  TrendingUp,
  PiggyBank,
  BarChart2,
  Crown,
  Hash,
  RefreshCw,
  Sparkles,
  Lightbulb,
  Trash2,
  FolderPlus,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AnalyticsWidgetConfig, AnalyticsSection, TimeRange } from "../types";
import { ANALYTICS_WIDGET_DEFAULTS, ANALYTICS_SECTION_DEFAULTS } from "../constants";
import { cn } from "../utils";
import { filterTransactionsByRange } from "../utils/analytics";
import { PeriodPicker } from "../components/PeriodPicker";
import CustomSelect, { SelectOption } from "../components/CustomSelect";
import { useHousehold } from "../context/HouseholdContext";
import { AnalyticsWidgetSkeleton } from "../components/analytics/AnalyticsWidgetSkeleton";
import { FinancialHealthScore } from "../components/analytics/FinancialHealthScore";
import { SummaryCards } from "../components/analytics/SummaryCards";
import { CategoryDistribution } from "../components/analytics/CategoryDistribution";
import { SubcategoryBreakdown } from "../components/analytics/SubcategoryBreakdown";
import { ExpensesOverTime } from "../components/analytics/ExpensesOverTime";
import { IncomeVsExpense } from "../components/analytics/IncomeVsExpense";
import { SpendingByDay } from "../components/analytics/SpendingByDay";
import { SpendingHeatmap } from "../components/analytics/SpendingHeatmap";
import { BudgetCompliance } from "../components/analytics/BudgetCompliance";
import { DailyAverageSpend } from "../components/analytics/DailyAverageSpend";
import { SmallPurchaseLeak } from "../components/analytics/SmallPurchaseLeak";
import { NetWorthTrend } from "../components/analytics/NetWorthTrend";
import { SavingsGoalsProgress } from "../components/analytics/SavingsGoalsProgress";
import { WalletDistribution } from "../components/analytics/WalletDistribution";
import { CategoryTrend } from "../components/analytics/CategoryTrend";
import { LargestExpense } from "../components/analytics/LargestExpense";
import { TransactionFrequency } from "../components/analytics/TransactionFrequency";
import { RecurringExpenses } from "../components/analytics/RecurringExpenses";
import { SpendingPersonality } from "../components/analytics/SpendingPersonality";
import { SmartInsights } from "../components/analytics/SmartInsights";

// ─── Widget Registry ─────────────────────────────────────────────────────────

const WIDGET_META: Record<string, {
  label: string;
  defaultSection: string; // fallback if widget has no section assigned
  icon: React.ElementType;
  color: string;
  fullRow: boolean;
}> = {
  financialHealthScore: { label: "Financial Health Score", defaultSection: "Financial Overview",   icon: ShieldCheck,    color: "text-emerald-500 bg-emerald-500/10", fullRow: false },
  summaryCards:         { label: "Summary Cards",          defaultSection: "Financial Overview",   icon: LayoutGrid,     color: "text-sky-500 bg-sky-500/10",         fullRow: true  },
  categoryDistribution: { label: "Category Distribution",  defaultSection: "Spending Analytics",   icon: PieChartIcon,   color: "text-violet-500 bg-violet-500/10",   fullRow: false },
  subcategoryBreakdown: { label: "Subcategory Breakdown",  defaultSection: "Spending Analytics",   icon: AlignLeft,      color: "text-indigo-500 bg-indigo-500/10",   fullRow: false },
  expensesOverTime:     { label: "Expenses Over Time",     defaultSection: "Spending Analytics",   icon: Activity,       color: "text-rose-500 bg-rose-500/10",       fullRow: true  },
  incomeVsExpense:      { label: "Income vs Expense",      defaultSection: "Spending Analytics",   icon: ArrowLeftRight, color: "text-blue-500 bg-blue-500/10",        fullRow: true  },
  spendingByDay:        { label: "Spending by Day",        defaultSection: "Spending Analytics",   icon: CalendarDays,   color: "text-amber-500 bg-amber-500/10",     fullRow: false },
  spendingHeatmap:      { label: "Spending Heatmap",       defaultSection: "Spending Analytics",   icon: Flame,          color: "text-orange-500 bg-orange-500/10",   fullRow: true  },
  largestExpense:       { label: "Largest Expense",        defaultSection: "Spending Analytics",   icon: Crown,          color: "text-rose-500 bg-rose-500/10",       fullRow: false },
  transactionFrequency: { label: "Transaction Frequency",  defaultSection: "Spending Analytics",   icon: Hash,           color: "text-slate-500 bg-slate-500/10",     fullRow: false },
  budgetCompliance:     { label: "Budget Compliance",      defaultSection: "Budget & Cash Control",icon: Target,         color: "text-emerald-500 bg-emerald-500/10", fullRow: true  },
  dailyAverageSpend:    { label: "Daily Average & Safe Spend", defaultSection: "Budget & Cash Control", icon: Calculator,color: "text-cyan-500 bg-cyan-500/10",       fullRow: false },
  smallPurchaseLeak:    { label: "Small Purchase Leak",    defaultSection: "Budget & Cash Control",icon: Droplets,       color: "text-amber-500 bg-amber-500/10",     fullRow: false },
  subscriptionOverview: { label: "Subscription Overview",  defaultSection: "Budget & Cash Control",icon: RefreshCw,      color: "text-teal-500 bg-teal-500/10",       fullRow: false },
  netWorthTrend:        { label: "Net Worth Trend",        defaultSection: "Wealth & Growth",      icon: TrendingUp,     color: "text-emerald-500 bg-emerald-500/10", fullRow: true  },
  savingsGoalsProgress: { label: "Savings Goals",          defaultSection: "Wealth & Growth",      icon: PiggyBank,      color: "text-violet-500 bg-violet-500/10",   fullRow: false },
  walletDistribution:   { label: "Wallet Distribution",    defaultSection: "Wealth & Growth",      icon: Wallet,         color: "text-blue-500 bg-blue-500/10",        fullRow: false },
  categoryTrend:        { label: "Category Trends",        defaultSection: "Wealth & Growth",      icon: BarChart2,      color: "text-indigo-500 bg-indigo-500/10",   fullRow: true  },
  spendingPersonality:  { label: "Spending Personality",   defaultSection: "Smart AI Insights",    icon: Sparkles,       color: "text-violet-500 bg-violet-500/10",   fullRow: false },
  smartInsights:        { label: "Smart Insights",         defaultSection: "Smart AI Insights",    icon: Lightbulb,      color: "text-amber-500 bg-amber-500/10",     fullRow: true  },
};

const SECTION_ACCENT: Record<string, string> = {
  "Financial Overview":   "from-emerald-500 to-teal-400",
  "Financial Health":     "from-emerald-500 to-teal-400",
  "Spending Analytics":   "from-indigo-500 to-blue-400",
  "Spending Behavior":    "from-indigo-500 to-blue-400",
  "Budget & Cash Control":"from-amber-500 to-orange-400",
  "Budget Control":       "from-amber-500 to-orange-400",
  "Wealth & Growth":      "from-violet-500 to-purple-400",
  "Financial Growth":     "from-violet-500 to-purple-400",
  "Smart AI Insights":    "from-amber-400 to-yellow-300",
  "Smart Insights":       "from-amber-400 to-yellow-300",
};

// ─── ID helpers ───────────────────────────────────────────────────────────────
// Section drag IDs are prefixed so they never collide with widget IDs
const toSectionDndId = (sectionId: string) => `__section__${sectionId}`;
const fromSectionDndId = (dndId: UniqueIdentifier) =>
  String(dndId).startsWith("__section__") ? String(dndId).slice(11) : null;

// ─── Sortable Widget Row ──────────────────────────────────────────────────────

interface SortableAnalyticsRowProps {
  id: string;
  meta: { label: string; icon: React.ElementType; color: string; fullRow: boolean };
  onRemove: (id: string) => void;
  isOverlay?: boolean;
}

const SortableAnalyticsRow: React.FC<SortableAnalyticsRowProps> = ({
  id, meta, onRemove, isOverlay = false,
}) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const Icon = meta.icon;

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0 : 1,
        zIndex: isOverlay ? 9999 : undefined,
      }}
      className={cn(
        "flex items-center gap-3 px-4 py-3.5 bg-white dark:bg-zinc-900 border rounded-2xl shadow-sm select-none",
        isOverlay
          ? "shadow-2xl ring-2 ring-brand-500/40 rotate-[0.5deg] border-brand-300 dark:border-brand-500/40"
          : "border-slate-200 dark:border-white/[0.08] hover:shadow-md",
      )}
    >
      <div
        {...attributes}
        {...listeners}
        className="cursor-grab active:cursor-grabbing touch-none text-slate-300 dark:text-zinc-600 hover:text-slate-400 dark:hover:text-zinc-500 transition-colors shrink-0"
      >
        <GripVertical size={18} />
      </div>
      <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${meta.color}`}>
        <Icon size={15} />
      </div>
      <span className="flex-1 text-sm font-semibold text-slate-700 dark:text-zinc-200">{meta.label}</span>
      {meta.fullRow && (
        <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 bg-slate-100 dark:bg-white/5 px-2 py-0.5 rounded-full hidden sm:block">
          full width
        </span>
      )}
      <button
        onPointerDown={(e) => e.stopPropagation()}
        onClick={() => onRemove(id)}
        className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors shrink-0"
        title="Hide widget"
      >
        <X size={15} />
      </button>
    </div>
  );
};

// ─── Sortable Section Card ────────────────────────────────────────────────────

interface SortableSectionCardProps {
  section: AnalyticsSection;
  widgets: AnalyticsWidgetConfig[];
  onRename: (id: string, name: string) => void;
  onDelete: (id: string) => void;
  onRemoveWidget: (id: string) => void;
  isOverlay?: boolean;
  children?: React.ReactNode;
}

const SortableSectionCard: React.FC<SortableSectionCardProps> = ({
  section, widgets, onRename, onDelete, onRemoveWidget, isOverlay = false, children,
}) => {
  const { t } = useTranslation();
  const dndId = toSectionDndId(section.id);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: dndId });
  const gradient = SECTION_ACCENT[section.id] || "from-brand-500 to-indigo-400";

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0 : 1,
        zIndex: isOverlay ? 9999 : undefined,
      }}
      className={cn(
        "bg-slate-50/50 dark:bg-white/[0.01] border rounded-3xl p-5",
        isOverlay
          ? "shadow-2xl ring-2 ring-brand-500/30 border-brand-300 dark:border-brand-500/30"
          : "border-slate-100 dark:border-white/[0.04]",
      )}
    >
      {/* Section header row */}
      <div className="flex items-center gap-2 mb-4 px-1 group">
        {/* Section drag handle */}
        <div
          {...attributes}
          {...listeners}
          className="cursor-grab active:cursor-grabbing touch-none shrink-0 p-1 -ml-1 text-slate-300 dark:text-zinc-600 hover:text-slate-500 dark:hover:text-zinc-400 transition-colors rounded-lg hover:bg-slate-100 dark:hover:bg-white/5"
          title={t("analytics.drag_to_reorder_section", "Drag to reorder section")}
        >
          <GripVertical size={16} />
        </div>

        <div className={`w-1 h-5 rounded-full bg-gradient-to-b ${gradient} shrink-0`} />

        {/* Editable section name */}
        <input
          type="text"
          value={section.name}
          onChange={(e) => onRename(section.id, e.target.value)}
          placeholder={t("analytics.section_name_placeholder", "Section name…")}
          className="flex-1 text-xs font-black text-slate-600 dark:text-zinc-300 uppercase tracking-widest bg-transparent border-b border-transparent hover:border-slate-300 dark:hover:border-zinc-700 focus:border-brand-500 dark:focus:border-brand-500 focus:outline-none py-0.5 px-1 transition-all cursor-text"
          onPointerDown={(e) => e.stopPropagation()}
        />
        {/* Delete section button */}
        <button
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => onDelete(section.id)}
          className="w-6 h-6 flex items-center justify-center rounded-lg text-slate-400 dark:text-zinc-500 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-all shrink-0"
          title={t("analytics.delete_section_tooltip", "Delete section (widgets will be hidden)")}
        >
          <Trash2 size={13} />
        </button>
      </div>

      {/* Widget rows */}
      {children}

      {/* Empty state */}
      {widgets.length === 0 && !isOverlay && (
        <div className="flex items-center justify-center py-5 border-2 border-dashed border-slate-200 dark:border-white/[0.06] rounded-2xl text-slate-400 dark:text-zinc-500 text-xs font-semibold">
          {t("analytics.drop_widget_placeholder", "Drop a widget here")}
        </div>
      )}
    </div>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────

const Analytics: React.FC = () => {
  const {
    isLoadingData,
    transactions,
    wallets,
    analyticsWidgets = [],
    analyticsSections: savedSections,
    updateAnalyticsLayout,
    currency,
  } = useData();

  const navigate = useNavigate();
  const { t } = useTranslation();
  const { activeWorkspace, currentMembers } = useHousehold();

  // ── State ──
  const [isEditing, setIsEditing]             = useState(false);
  const [localWidgets, setLocalWidgets]       = useState<AnalyticsWidgetConfig[]>([]);
  const [localSections, setLocalSections]     = useState<AnalyticsSection[]>([]);
  const [timeRange, setTimeRange]             = useState<TimeRange>(() => {
    return (localStorage.getItem("budgeity_timeRange") as TimeRange) || "this_month";
  });
  const [customStartDate, setCustomStartDate] = useState(() => {
    return localStorage.getItem("budgeity_customStartDate") || "";
  });
  const [customEndDate, setCustomEndDate]     = useState(() => {
    return localStorage.getItem("budgeity_customEndDate") || "";
  });

  useEffect(() => {
    localStorage.setItem("budgeity_timeRange", timeRange);
    localStorage.setItem("budgeity_customStartDate", customStartDate);
    localStorage.setItem("budgeity_customEndDate", customEndDate);
  }, [timeRange, customStartDate, customEndDate]);
  const [walletFilter, setWalletFilter]       = useState("all");
  const [memberFilter, setMemberFilter]       = useState("all");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  // ── dnd-kit state ──
  const [activeId, setActiveId]       = useState<UniqueIdentifier | null>(null);
  const [overId, setOverId]           = useState<UniqueIdentifier | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  // ── Sync widget + section config ──
  const allWidgetIds = ANALYTICS_WIDGET_DEFAULTS.map((w) => w.id);

  useEffect(() => {
    if (isEditing) return;
    const source = analyticsWidgets.length > 0 ? analyticsWidgets : ANALYTICS_WIDGET_DEFAULTS;

    // Migrate: if widget lacks a section, assign from WIDGET_META.defaultSection
    const migrated = source.map((w) => ({
      ...w,
      section: w.section || WIDGET_META[w.id]?.defaultSection || ANALYTICS_SECTION_DEFAULTS[0].id,
    }));

    const existingIds = new Set(migrated.map((w) => w.id));
    const missing = allWidgetIds
      .filter((id) => !existingIds.has(id))
      .map((id, i) => ({
        id,
        enabled: false,
        order: 999 + i,
        section: WIDGET_META[id]?.defaultSection || ANALYTICS_SECTION_DEFAULTS[0].id,
      }));

    const merged = [...migrated, ...missing].sort((a, b) => a.order - b.order);
    setLocalWidgets(merged);
  }, [analyticsWidgets, isEditing]);

  useEffect(() => {
    if (isEditing) return;
    const sections = savedSections && savedSections.length > 0
      ? savedSections
      : ANALYTICS_SECTION_DEFAULTS;
    setLocalSections([...sections].sort((a, b) => a.order - b.order));
  }, [savedSections, isEditing]);

  // ── Filtered transactions ──
  const filteredTransactions = useMemo(() => {
    let txs = transactions;
    if (memberFilter !== "all") txs = txs.filter((t) => t.createdBy === memberFilter);
    if (walletFilter !== "all") txs = txs.filter((t) => t.fromWalletId === walletFilter || t.toWalletId === walletFilter);
    return filterTransactionsByRange(txs, timeRange, customStartDate, customEndDate);
  }, [transactions, timeRange, customStartDate, customEndDate, walletFilter, memberFilter]);

  // ── Drill-down ──
  const handleDrillDown = useCallback((filters: { category?: string; type?: string; wallet?: string }) => {
    const params = new URLSearchParams();
    if (filters.category) params.append("category", filters.category);
    if (filters.type)     params.append("type", filters.type);
    if (filters.wallet)   params.append("wallet", filters.wallet);
    else if (walletFilter !== "all") params.append("wallet", walletFilter);

    const now = new Date();
    let s = new Date(); let e = new Date();
    e.setHours(23, 59, 59, 999);
    switch (timeRange) {
      case "this_month":    s = new Date(now.getFullYear(), now.getMonth(), 1); break;
      case "last_month":    s = new Date(now.getFullYear(), now.getMonth() - 1, 1); e = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999); break;
      case "last_30_days":  s.setDate(now.getDate() - 30); break;
      case "last_3_months": s.setMonth(now.getMonth() - 3); s.setDate(1); break;
      case "last_6_months": s.setMonth(now.getMonth() - 6); s.setDate(1); break;
      case "this_year":     s = new Date(now.getFullYear(), 0, 1); break;
      case "all_time":      s = transactions.length > 0 ? new Date([...transactions].sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime())[0].date) : new Date(2000,0,1); break;
      case "custom":        if (customStartDate && customEndDate) { s = new Date(customStartDate); e = new Date(customEndDate); } break;
    }
    params.append("from", s.toISOString().split("T")[0]);
    params.append("to",   e.toISOString().split("T")[0]);
    navigate(`/transactions?${params.toString()}`);
  }, [timeRange, customStartDate, customEndDate, walletFilter, navigate, transactions]);

  // ── Edit mode handlers ──
  const handleSave = () => {
    const updatedWidgets = localWidgets.map((w, i) => ({ ...w, order: i + 1 }));
    const updatedSections = localSections.map((s, i) => ({ ...s, order: i + 1 }));
    updateAnalyticsLayout(updatedWidgets, updatedSections);
    setIsEditing(false);
  };

  const handleReset = () => {
    setLocalWidgets(ANALYTICS_WIDGET_DEFAULTS.map((w) => ({ ...w })));
    setLocalSections(ANALYTICS_SECTION_DEFAULTS.map((s) => ({ ...s })));
  };

  const handleToggle = (id: string) =>
    setLocalWidgets((prev) => prev.map((w) => w.id === id ? { ...w, enabled: !w.enabled } : w));

  const handleEnableWidget = (id: string) => {
    setLocalWidgets((prev) => {
      const firstSection = localSections[0];
      const updated = prev.map((w) => w.id === id
        ? { ...w, enabled: true, section: firstSection?.id || w.section }
        : w,
      );
      const enabled  = updated.filter((w) => w.enabled);
      const disabled = updated.filter((w) => !w.enabled);
      return [...enabled, ...disabled].map((w, i) => ({ ...w, order: i + 1 }));
    });
  };

  const handleRenameSection = (id: string, name: string) => {
    setLocalSections((prev) => prev.map((s) => s.id === id ? { ...s, name } : s));
  };

  const handleDeleteSection = (id: string) => {
    if (localSections.length <= 1) return; // can't delete last section
    setLocalSections((prev) => prev.filter((s) => s.id !== id));
    // Widgets in this section get hidden (enabled: false) — same as clicking ×
    setLocalWidgets((prev) =>
      prev.map((w) => w.section === id ? { ...w, enabled: false } : w),
    );
  };

  const handleAddSection = () => {
    const newSection: AnalyticsSection = {
      id: `sec_${Date.now()}`,
      name: "New Section",
      order: localSections.length + 1,
    };
    setLocalSections((prev) => [...prev, newSection]);
  };

  // ── dnd-kit drag helpers ──

  // Determine which section a widget or section-dnd-id belongs to
  const findWidgetSection = useCallback((widgetId: UniqueIdentifier): string | null => {
    const w = localWidgets.find((w) => w.id === widgetId);
    return w?.section ?? null;
  }, [localWidgets]);

  const handleDragStart = useCallback((event: DragStartEvent) => {
    setActiveId(event.active.id);
  }, []);

  const handleDragOver = useCallback((event: DragOverEvent) => {
    const { active, over } = event;
    setOverId(over?.id ?? null);
    if (!over || active.id === over.id) return;

    const activeIsSection = fromSectionDndId(active.id) !== null;
    const overIsSection   = fromSectionDndId(over.id) !== null;

    // ── Section reorder while dragging ────────────────────────────────────────
    if (activeIsSection && overIsSection) {
      const activeSectionId = fromSectionDndId(active.id)!;
      const overSectionId   = fromSectionDndId(over.id)!;
      setLocalSections((prev) => {
        const ids = prev.map((s) => toSectionDndId(s.id));
        const oldIdx = ids.indexOf(toSectionDndId(activeSectionId));
        const newIdx = ids.indexOf(toSectionDndId(overSectionId));
        if (oldIdx === -1 || newIdx === -1 || oldIdx === newIdx) return prev;
        return arrayMove(prev, oldIdx, newIdx).map((s, i) => ({ ...s, order: i + 1 }));
      });
      return;
    }

    // ── Cross-section widget move while dragging ──────────────────────────────
    if (!activeIsSection) {
      const widgetId      = active.id as string;
      const activeSection = findWidgetSection(widgetId);
      const targetSection = overIsSection
        ? fromSectionDndId(over.id)
        : findWidgetSection(over.id);

      if (activeSection && targetSection && activeSection !== targetSection) {
        setLocalWidgets((prev) => {
          const moved = prev.map((w) =>
            w.id === widgetId ? { ...w, section: targetSection, enabled: true } : w,
          );
          const allEnabled = localSections.flatMap((s) =>
            moved.filter((w) => w.enabled && w.section === s.id),
          );
          return [...allEnabled, ...moved.filter((w) => !w.enabled)].map((w, i) => ({ ...w, order: i + 1 }));
        });
      }
    }
  }, [findWidgetSection, localSections]);

  const handleDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);
    setOverId(null);
    if (!over || active.id === over.id) return;

    const activeIsSection = fromSectionDndId(active.id) !== null;
    const overIsSection   = fromSectionDndId(over.id) !== null;

    if (activeIsSection && overIsSection) {
      const activeSectionId = fromSectionDndId(active.id)!;
      const overSectionId   = fromSectionDndId(over.id)!;
      setLocalSections((prev) => {
        const ids = prev.map((s) => toSectionDndId(s.id));
        const oldIdx = ids.indexOf(toSectionDndId(activeSectionId));
        const newIdx = ids.indexOf(toSectionDndId(overSectionId));
        if (oldIdx === -1 || newIdx === -1 || oldIdx === newIdx) return prev;
        return arrayMove(prev, oldIdx, newIdx).map((s, i) => ({ ...s, order: i + 1 }));
      });
      return;
    }

    if (!activeIsSection) {
      const widgetId = active.id as string;
      setLocalWidgets((prev) => {
        const activeWidget = prev.find((w) => w.id === widgetId);
        if (!activeWidget) return prev;

        const targetSection = overIsSection
          ? fromSectionDndId(over.id)
          : prev.find((w) => w.id === over.id)?.section;

        if (!targetSection) return prev;

        const sectionWidgets = prev.filter((w) => w.enabled && w.section === targetSection);
        const oldIdx = sectionWidgets.findIndex((w) => w.id === widgetId);
        const newIdx = overIsSection ? sectionWidgets.length - 1 : sectionWidgets.findIndex((w) => w.id === over.id);

        if (oldIdx === -1 || newIdx === -1 || oldIdx === newIdx) return prev;

        const reordered = arrayMove(sectionWidgets, oldIdx, newIdx);
        const allEnabled = localSections.flatMap((s) =>
          s.id === targetSection ? reordered : prev.filter((w) => w.enabled && w.section === s.id),
        );
        return [...allEnabled, ...prev.filter((w) => !w.enabled)].map((w, i) => ({ ...w, order: i + 1 }));
      });
    }
  }, [localSections]);

  // ── Derived values ──
  const enabledWidgets  = useMemo(() => localWidgets.filter((w) => w.enabled),  [localWidgets]);
  const disabledWidgets = useMemo(() => localWidgets.filter((w) => !w.enabled), [localWidgets]);
  const activeWallets   = useMemo(() => wallets.filter((w) => !w.archived && !w.isGoalWallet), [wallets]);

  const groupedBySection = useMemo(() => {
    const map: Record<string, AnalyticsWidgetConfig[]> = {};
    enabledWidgets.forEach((w) => {
      if (!map[w.section]) map[w.section] = [];
      map[w.section].push(w);
    });
    return localSections
      .filter((s) => map[s.id] && map[s.id].length > 0)
      .map((s) => ({ section: s, widgets: map[s.id] }));
  }, [enabledWidgets, localSections]);

  const walletOptions: SelectOption[] = useMemo(() => [
    { value: "all", label: t("analytics.all_wallets", "All wallets") },
    ...activeWallets.map((w) => ({
      value: w.id, label: w.name,
      icon: w.icon || "Wallet", color: w.color,
      subLabel: `${w.balance.toLocaleString()} ${currency}`,
    })),
  ], [activeWallets, currency, t]);

  const memberOptions: SelectOption[] = useMemo(() => [
    { value: "all", label: t("analytics.all_members", "All members") },
    ...currentMembers.map((m) => ({
      value: m.email, label: m.displayName || m.email, icon: "User",
    })),
  ], [currentMembers, t]);

  const renderWidget = (id: string): React.ReactNode => {
    const txProps = { transactions: filteredTransactions, onDrillDown: handleDrillDown };
    switch (id) {
      case "financialHealthScore": return <FinancialHealthScore {...txProps} />;
      case "summaryCards":         return <SummaryCards {...txProps} />;
      case "categoryDistribution": return <CategoryDistribution {...txProps} onCategorySelect={setSelectedCategory} />;
      case "subcategoryBreakdown": return <SubcategoryBreakdown {...txProps} selectedCategoryId={selectedCategory} />;
      case "expensesOverTime":     return <ExpensesOverTime {...txProps} />;
      case "incomeVsExpense":      return <IncomeVsExpense {...txProps} />;
      case "spendingByDay":        return <SpendingByDay {...txProps} />;
      case "spendingHeatmap":      return <SpendingHeatmap {...txProps} />;
      case "budgetCompliance":     return <BudgetCompliance {...txProps} />;
      case "dailyAverageSpend":    return <DailyAverageSpend {...txProps} />;
      case "smallPurchaseLeak":    return <SmallPurchaseLeak {...txProps} />;
      case "netWorthTrend":        return <NetWorthTrend {...txProps} />;
      case "savingsGoalsProgress": return <SavingsGoalsProgress />;
      case "walletDistribution":   return <WalletDistribution />;
      case "categoryTrend":        return <CategoryTrend {...txProps} />;
      case "largestExpense":       return <LargestExpense {...txProps} />;
      case "transactionFrequency": return <TransactionFrequency {...txProps} />;
      case "subscriptionOverview": return <RecurringExpenses />;
      case "spendingPersonality":  return <SpendingPersonality {...txProps} />;
      case "smartInsights":        return <SmartInsights {...txProps} />;
      default: return null;
    }
  };

  // Determine what is being dragged for the DragOverlay
  const activeWidget  = activeId && !fromSectionDndId(activeId) ? localWidgets.find((w) => w.id === activeId) : null;
  const activeSection = activeId && fromSectionDndId(activeId) ? localSections.find((s) => toSectionDndId(s.id) === activeId) : null;

  // ─── Loading skeleton ─────────────────────────────────────────────────────

  if (isLoadingData || localWidgets.length === 0) {
    return (
      <div className="space-y-6 pb-32 px-1 lg:pr-8">
        <div className="flex items-center justify-between py-2">
          <div className="w-36 h-9 bg-slate-200 dark:bg-white/10 rounded-xl animate-pulse" />
          <div className="w-32 h-9 bg-slate-200 dark:bg-white/10 rounded-xl animate-pulse" />
        </div>
        <div className="flex gap-3">
          <div className="h-9 w-48 bg-slate-200 dark:bg-white/10 rounded-xl animate-pulse" />
          <div className="h-9 w-36 bg-slate-200 dark:bg-white/10 rounded-xl animate-pulse" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="glass-card rounded-2xl p-4 space-y-3 animate-pulse">
              <div className="w-8 h-8 bg-slate-200 dark:bg-white/10 rounded-xl" />
              <div className="h-2.5 w-16 bg-slate-200 dark:bg-white/10 rounded-full" />
              <div className="h-5 w-20 bg-slate-200 dark:bg-white/10 rounded-lg" />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <AnalyticsWidgetSkeleton className="h-[320px]" />
          <AnalyticsWidgetSkeleton className="h-[320px]" />
          <AnalyticsWidgetSkeleton className="col-span-1 lg:col-span-2 h-[280px]" />
        </div>
      </div>
    );
  }

  // ─── RENDER ───────────────────────────────────────────────────────────────

  return (
    <div className="space-y-8 pb-32 px-1 lg:pr-8">

      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between text-left gap-4 py-4 mb-2">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t("common.analytics", "Analytics")}
          </h2>
          <p className="text-sm text-slate-500 dark:text-zinc-400 font-medium mt-0.5">
            {t("analytics.description", "Deep insights into your money")}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center sm:justify-end gap-3">
          {!isEditing && (
            <>
              <PeriodPicker
                timeRange={timeRange}
                onChangeTimeRange={setTimeRange}
                customStartDate={customStartDate}
                onChangeCustomStartDate={setCustomStartDate}
                customEndDate={customEndDate}
                onChangeCustomEndDate={setCustomEndDate}
              />
              <CustomSelect
                value={walletFilter}
                onChange={setWalletFilter}
                options={walletOptions}
                icon={Wallet}
                className="min-w-[160px]"
                compact
              />
              {activeWorkspace.type === "household" && (
                <CustomSelect
                  value={memberFilter}
                  onChange={setMemberFilter}
                  options={memberOptions}
                  icon={Users}
                  className="min-w-[160px]"
                  compact
                />
              )}
            </>
          )}

          {isEditing ? (
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={handleReset}
                className="flex items-center gap-1.5 px-3 py-2 text-sm font-bold text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-500/10 rounded-xl transition-colors"
              >
                <RotateCcw size={14} /> {t("common.reset", "Reset")}
              </button>
              <button
                onClick={() => setIsEditing(false)}
                className="px-3 py-2 text-sm font-bold text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10 rounded-xl transition-colors"
              >
                {t("common.cancel", "Cancel")}
              </button>
              <button
                onClick={handleSave}
                className="flex items-center gap-2 px-4 py-2 text-sm font-bold bg-brand-500 hover:bg-brand-600 text-white rounded-xl shadow-sm transition-colors"
              >
                <Check size={15} /> {t("common.save_layout", "Save Layout")}
              </button>
            </div>
          ) : (
            <button
              onClick={() => setIsEditing(true)}
              className="flex items-center gap-2 px-4 py-2 text-sm font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 rounded-xl transition-colors shrink-0 border border-slate-200/50 dark:border-white/5"
            >
              <Settings size={16} /> {t("common.edit", "Edit")}
            </button>
          )}
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════ */}
      {/* EDIT MODE                                                          */}
      {/* ══════════════════════════════════════════════════════════════════ */}
      {isEditing && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6 py-2"
        >
          {/* Available (disabled) widgets panel */}
          {disabledWidgets.length > 0 && (
            <div className="bg-gradient-to-br from-brand-500/5 via-indigo-500/5 to-purple-500/5 dark:from-brand-500/10 dark:to-purple-500/10 border border-brand-500/20 rounded-3xl p-5 shadow-xs backdrop-blur-md">
              <p className="text-xs font-extrabold text-brand-600 dark:text-brand-300 uppercase tracking-widest mb-3.5 flex items-center gap-2">
                <Plus size={14} className="text-brand-500" /> {t("analytics.add_widgets", "Available Widgets")}
              </p>
              <div className="flex flex-wrap gap-2.5">
                {disabledWidgets.map((w) => {
                  const meta = WIDGET_META[w.id];
                  if (!meta) return null;
                  const Icon = meta.icon;
                  return (
                    <button
                      key={w.id}
                      onClick={() => handleEnableWidget(w.id)}
                      className="flex items-center gap-2.5 px-3.5 py-2.5 bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-white/10 hover:border-brand-400 dark:hover:border-brand-500 hover:text-brand-600 dark:hover:text-brand-400 rounded-2xl text-xs font-bold text-slate-700 dark:text-slate-300 shadow-xs hover:shadow-md transition-all active:scale-95"
                    >
                      <div className={`w-5 h-5 rounded-lg flex items-center justify-center ${meta.color}`}>
                        <Icon size={12} />
                      </div>
                      {meta.label}
                      <Plus size={13} className="text-brand-500 ml-1" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <p className="text-[11px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider px-1 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-brand-500 inline-block animate-pulse" />
            {t("analytics.drag_instructions", "Drag widgets to reorder · Drag section headers · Click × to hide")}
          </p>

          {/* ── Single DndContext for everything ── */}
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDragEnd={handleDragEnd}
          >
            {/* Outer SortableContext: sections */}
            <SortableContext
              items={localSections.map((s) => toSectionDndId(s.id))}
              strategy={verticalListSortingStrategy}
            >
              <div className="flex flex-col gap-5">
                {localSections.map((section) => {
                  const sectionWidgets = localWidgets.filter(
                    (w) => w.enabled && w.section === section.id,
                  );
                  return (
                    <SortableSectionCard
                      key={section.id}
                      section={section}
                      widgets={sectionWidgets}
                      onRename={handleRenameSection}
                      onDelete={handleDeleteSection}
                      onRemoveWidget={handleToggle}
                    >
                      {/* Inner SortableContext: widgets within this section */}
                      <SortableContext
                        items={sectionWidgets.map((w) => w.id)}
                        strategy={verticalListSortingStrategy}
                      >
                        <div className="flex flex-col gap-3">
                          {sectionWidgets.map((w) => {
                            const meta = WIDGET_META[w.id];
                            if (!meta) return null;
                            return (
                              <SortableAnalyticsRow
                                key={w.id}
                                id={w.id}
                                meta={meta}
                                onRemove={handleToggle}
                              />
                            );
                          })}
                        </div>
                      </SortableContext>
                    </SortableSectionCard>
                  );
                })}
              </div>
            </SortableContext>

            {/* DragOverlay */}
            <DragOverlay dropAnimation={{ duration: 200, easing: "ease" }}>
              {activeWidget && WIDGET_META[activeWidget.id] ? (
                <SortableAnalyticsRow
                  id={activeWidget.id}
                  meta={WIDGET_META[activeWidget.id]}
                  onRemove={() => {}}
                  isOverlay
                />
              ) : activeSection ? (
                <SortableSectionCard
                  section={activeSection}
                  widgets={localWidgets.filter((w) => w.enabled && w.section === activeSection.id)}
                  onRename={() => {}}
                  onDelete={() => {}}
                  onRemoveWidget={() => {}}
                  isOverlay
                >
                  <div className="text-xs text-slate-400 dark:text-zinc-500 text-center py-2">
                    {t("analytics.widgets_count", "{{count}} widget(s)", { count: localWidgets.filter((w) => w.enabled && w.section === activeSection.id).length })}
                  </div>
                </SortableSectionCard>
              ) : null}
            </DragOverlay>
          </DndContext>

          {/* Add section button */}
          <button
            onClick={handleAddSection}
            className="w-full flex items-center justify-center gap-2 px-4 py-3.5 border-2 border-dashed border-slate-200 dark:border-white/10 hover:border-brand-400 dark:hover:border-brand-500 text-slate-500 dark:text-zinc-400 hover:text-brand-500 dark:hover:text-brand-400 rounded-2xl text-xs font-bold transition-all hover:bg-brand-50/40 dark:hover:bg-brand-500/5"
          >
            <FolderPlus size={16} />
            {t("analytics.add_section", "Add Section")}
          </button>

          {enabledWidgets.length === 0 && (
            <div className="text-center py-12 text-slate-400 dark:text-zinc-500">
              <LayoutGrid size={32} className="mx-auto mb-3 opacity-30" />
              <p className="text-sm font-medium">{t("analytics.all_widgets_hidden", "All widgets are hidden. Add some above.")}</p>
            </div>
          )}
        </motion.div>
      )}

      {/* ══════════════════════════════════════════════════════════════════ */}
      {/* VIEW MODE — bento grid with section headers                        */}
      {/* ══════════════════════════════════════════════════════════════════ */}
      {!isEditing && (
        <div className="space-y-10">
          {groupedBySection.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-center space-y-4">
              <div className="w-20 h-20 rounded-full bg-slate-100 dark:bg-white/5 flex items-center justify-center">
                <LayoutGrid size={32} className="text-slate-300 dark:text-white/20" />
              </div>
              <p className="text-slate-500 dark:text-zinc-400 font-medium text-lg">
                {t("analytics.no_widgets_enabled", "No widgets enabled")}
              </p>
              <p className="text-sm text-slate-400 dark:text-zinc-500">
                {t("analytics.click_edit_instructions", "Click Edit to add analytics widgets.")}
              </p>
            </div>
          ) : (
            groupedBySection.map(({ section, widgets }) => {
              const gradient = SECTION_ACCENT[section.id] || "from-brand-500 to-indigo-400";
              return (
                <div key={section.id} className="space-y-5">
                  {/* Styled Section Heading */}
                  <div className="flex items-center justify-between gap-4 pt-2">
                    <div className="flex items-center gap-3">
                      <div className={`w-1.5 h-6 rounded-full bg-gradient-to-b ${gradient} shadow-xs shrink-0`} />
                      <h3 className="text-sm font-extrabold text-slate-800 dark:text-zinc-100 tracking-wider uppercase flex items-center gap-2.5">
                        {section.name}
                        <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 bg-slate-100 dark:bg-white/5 px-2.5 py-0.5 rounded-full normal-case border border-slate-200/50 dark:border-white/5">
                          {widgets.length} {widgets.length === 1 ? "widget" : "widgets"}
                        </span>
                      </h3>
                    </div>
                    <div className="flex-1 h-px bg-gradient-to-r from-slate-200/80 via-slate-200/30 to-transparent dark:from-white/10 dark:via-white/5 dark:to-transparent ml-2" />
                  </div>

                  {/* Widget Bento Grid */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <AnimatePresence mode="popLayout">
                      {widgets.map((w) => {
                        const meta = WIDGET_META[w.id];
                        if (!meta) return null;
                        return (
                          <motion.div
                            key={w.id}
                            layout
                            initial={{ opacity: 0, y: 16, scale: 0.98 }}
                            animate={{ opacity: 1, y: 0,  scale: 1    }}
                            exit={{    opacity: 0, y: -8, scale: 0.98 }}
                            transition={{ type: "spring", damping: 26, stiffness: 210 }}
                            className={cn(
                              "min-h-0 rounded-3xl transition-all duration-200",
                              meta.fullRow ? "col-span-1 lg:col-span-2" : "col-span-1",
                            )}
                          >
                            {renderWidget(w.id)}
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

    </div>
  );
};

export default Analytics;
