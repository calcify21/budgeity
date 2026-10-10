import React, { useState, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useHousehold } from "../context/HouseholdContext";
import { useAuth } from "../context/AuthContext";
import { usePermissions } from "../hooks/usePermissions";
import MemberManagementPanel from "../components/MemberManagementPanel";
import ActivityLogViewer from "../components/ActivityLogViewer";
import IconPicker from "../components/IconPicker";
import {
  Settings,
  Users,
  Activity,
  Trash2,
  Edit3,
  Shield,
  ArrowLeft,
  Home,
} from "lucide-react";
import LogOutIconAnimated from "../components/ui/LogOutIconAnimated";
import { useNavigate } from "react-router-dom";
import { ICON_MAP } from "../utils";
import { useEscapeKey } from "../hooks/useEscapeKey";
import { useClickOutside } from "../hooks/useClickOutside";
import { motion, AnimatePresence } from "framer-motion";
import { ConfirmModal } from "../components/ConfirmModal";

const HouseholdSettings: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const {
    activeWorkspace,
    currentHousehold,
    currentMembers,
    updateHousehold,
    deleteHousehold,
    leaveHousehold,
  } = useHousehold();

  const perms = usePermissions(activeWorkspace.type, currentMembers);

  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(currentHousehold?.name || "");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
  const [showIconPicker, setShowIconPicker] = useState(false);
  const [activeTab, setActiveTab] = useState<"members" | "activity">("members");

  const iconPickerRef = useRef<HTMLDivElement>(null);

  useEscapeKey(showIconPicker, () => setShowIconPicker(false));
  useClickOutside(iconPickerRef, () => setShowIconPicker(false));

  if (activeWorkspace.type !== "household" || !currentHousehold) {
    return (
      <div className="p-6 text-center">
        <p className="text-slate-500 text-lg">
          {t("householdSettings.switchWorkspace")}
        </p>
        <button
          onClick={() => navigate("/dashboard")}
          className="mt-4 px-6 py-2 bg-brand-600 text-white rounded-2xl font-semibold"
        >
          {t("householdSettings.goDashboard")}
        </button>
      </div>
    );
  }

  const handleSaveName = async () => {
    if (nameInput.trim() && nameInput !== currentHousehold.name) {
      await updateHousehold(currentHousehold.id, { name: nameInput.trim() });
    }
    setEditingName(false);
  };

  const handleIconChange = async (newIcon: string) => {
    await updateHousehold(currentHousehold.id, { icon: newIcon });
    setShowIconPicker(false);
  };

  const handleDelete = async () => {
    await deleteHousehold(currentHousehold.id);
    navigate("/dashboard");
  };

  const handleLeave = async () => {
    await leaveHousehold(currentHousehold.id);
    navigate("/dashboard");
  };

  const roleBadge = perms.role || "viewer";

  return (
    <div className="space-y-6 pb-24">
      {/* Header */}
      <div className="flex flex-row items-center justify-start text-left gap-4 py-4 mb-2">
        <button
          onClick={() => navigate(-1)}
          className="p-2 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 transition-colors shrink-0"
        >
          <ArrowLeft size={20} />
        </button>
        <div className="flex flex-col items-start gap-1">
          {editingName && perms.canManageHousehold ? (
            <div className="flex items-center gap-1.5 sm:gap-2 justify-start w-full pr-2 sm:pr-0">
              <input
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="text-2xl sm:text-3xl font-bold bg-transparent border-b-2 border-brand-500 outline-none text-left w-full max-w-[140px] sm:max-w-xs"
                autoFocus
                onKeyDown={(e) => e.key === "Enter" && handleSaveName()}
              />
              <button
                onClick={handleSaveName}
                className="px-3 py-1 bg-brand-600 text-white text-sm rounded-xl font-semibold whitespace-nowrap active:scale-95 transition-transform"
              >
                {t("householdSettings.save")}
              </button>
              <button
                onClick={() => setEditingName(false)}
                className="px-3 py-1 bg-slate-200 dark:bg-white/10 text-sm rounded-xl font-semibold whitespace-nowrap active:scale-95 transition-transform"
              >
                {t("common.cancel")}
              </button>
            </div>
          ) : (
            <div className="flex flex-row items-center gap-3 justify-start">
              <div className="relative" ref={iconPickerRef}>
                <span
                  className={`text-3xl flex items-center justify-center w-12 h-12 bg-slate-100 dark:bg-white/5 rounded-2xl ${perms.canManageHousehold ? "cursor-pointer hover:bg-slate-200 dark:hover:bg-white/10 transition-colors" : ""}`}
                  onClick={() => perms.canManageHousehold && setShowIconPicker(!showIconPicker)}
                  title={perms.canManageHousehold ? t("householdSettings.clickChangeIcon") : undefined}
                >
                  {(() => {
                    const IconComp = currentHousehold.icon
                      ? ICON_MAP[currentHousehold.icon]
                      : null;
                    return IconComp ? (
                      <IconComp size={28} className="text-brand-500" />
                    ) : (
                      <Home size={28} className="text-brand-500" />
                    );
                  })()}
                </span>
                <AnimatePresence>
                  {showIconPicker && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95, y: -10, x: "-50%" }}
                      animate={{ opacity: 1, scale: 1, y: 0, x: "-50%" }}
                      exit={{ opacity: 0, scale: 0.95, y: -10, x: "-50%" }}
                      transition={{ type: "spring", damping: 25, stiffness: 300 }}
                      className="absolute top-full left-1/2 mt-2 z-50 bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-white/10 p-4 w-72 sm:left-0 sm:translate-x-0"
                      style={{ originX: 0.5, originY: 0 }}
                    >
                      <IconPicker
                         selectedIcon={currentHousehold.icon || "Home"}
                         onSelect={handleIconChange}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              <div className="flex items-center gap-3 justify-start">
                <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">{currentHousehold.name}</h2>
                {perms.canManageHousehold && (
                  <button
                    onClick={() => {
                      setNameInput(currentHousehold.name);
                      setEditingName(true);
                    }}
                    className="p-1.5 rounded-lg bg-slate-100 dark:bg-white/5 hover:bg-slate-200"
                  >
                    <Edit3 size={14} />
                  </button>
                )}
              </div>
            </div>
          )}
          <div className="flex items-center gap-2 mt-1 justify-start">
            <Shield size={14} className="text-brand-500" />
            <span className="text-sm text-slate-500 capitalize font-medium">
              {t("householdSettings.role", { role: roleBadge })}
            </span>
          </div>
        </div>
      </div>

      <div className="space-y-6">

      {/* Tabs */}
      <div className="flex gap-2">
        <button
          onClick={() => setActiveTab("members")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-semibold transition-all ${
            activeTab === "members"
              ? "bg-brand-600 text-white"
              : "bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-400"
          }`}
        >
          <Users size={16} />
          {t("householdSettings.members")}
        </button>
        <button
          onClick={() => setActiveTab("activity")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-semibold transition-all ${
            activeTab === "activity"
              ? "bg-brand-600 text-white"
              : "bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-400"
          }`}
        >
          <Activity size={16} />
          {t("householdSettings.activity")}
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === "members" && (
        <MemberManagementPanel
          household={currentHousehold}
          currentUserUid={user?.uid || ""}
        />
      )}
      {activeTab === "activity" && (
        <ActivityLogViewer householdId={currentHousehold.id} />
      )}

      {/* Danger Zone */}
      <div className="p-6 bg-rose-50 dark:bg-rose-500/5 rounded-[2rem] border border-rose-200 dark:border-rose-500/20 space-y-4">
        <h3 className="text-lg font-bold text-rose-600">{t("householdSettings.dangerZone")}</h3>

        {perms.canDeleteHousehold ? (
          <div className="flex items-center justify-between">
            <div>
              <p className="font-semibold text-slate-800 dark:text-slate-200">
                {t("householdSettings.deleteHousehold")}
              </p>
              <p className="text-sm text-slate-500">
                {t("householdSettings.deleteDesc")}
              </p>
            </div>
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="flex items-center gap-2 px-4 py-2 bg-rose-100 dark:bg-rose-500/10 text-rose-600 rounded-xl text-sm font-semibold hover:bg-rose-200"
            >
              <Trash2 size={14} />
              {t("common.delete")}
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between">
            <div>
              <p className="font-semibold text-slate-800 dark:text-slate-200">
                {t("householdSettings.leaveHousehold")}
              </p>
              <p className="text-sm text-slate-500">
                {t("householdSettings.leaveDesc")}
              </p>
            </div>
            <button
              onClick={() => setShowLeaveConfirm(true)}
              className="flex items-center gap-2 px-4 py-2 bg-rose-100 dark:bg-rose-500/10 text-rose-600 rounded-xl text-sm font-semibold hover:bg-rose-200 group"
            >
              <LogOutIconAnimated size={14} />
              {t("householdSettings.leaveHousehold").split(" ")[0]}
            </button>
          </div>
        )}
      </div>
      </div>

      <ConfirmModal
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDelete}
        title={t("householdSettings.deleteHousehold")}
        message={t("householdSettings.deleteDesc")}
        confirmText={t("common.delete") || "Delete"}
        isDestructive
      />

      <ConfirmModal
        isOpen={showLeaveConfirm}
        onClose={() => setShowLeaveConfirm(false)}
        onConfirm={handleLeave}
        title={t("householdSettings.leaveHousehold")}
        message={t("householdSettings.leaveDesc")}
        confirmText={t("householdSettings.leaveHousehold").split(" ")[0] || "Leave"}
        isDestructive
      />
    </div>
  );
};

export default HouseholdSettings;
