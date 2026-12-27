import React, { useState, useEffect } from "react";
import { useData } from "../context/DataContext";
import { useToast } from "../context/ToastContext";
import { motion, AnimatePresence } from "framer-motion";
import {
  Moon,
  Sun,
  Trash2,
  AlertTriangle,
  Coins,
  EyeOff,
  Palette,
  Wallet,
  Globe,
  Route,
  Sparkles,
  Shield,
  SlidersHorizontal,
  Database,
  Check,
  Loader2,
  MessageSquare,
  type LucideIcon,
} from "lucide-react";
import { CURRENCIES, ACCENT_THEMES, APP_VERSION } from "../constants";
import CustomSelect from "../components/CustomSelect";
import { ConfirmModal } from "../components/ConfirmModal";
import WalletModal from "../components/WalletModal";
import Tooltip from "../components/Tooltip";
import { useTour } from "../context/TourContext";
import { useTranslation } from "react-i18next";
import AppLockSettings from "../components/applock/AppLockSettings";
import { useLocation } from "react-router-dom";
import { useAiSettings } from "../hooks/useAiSettings";
import { cn } from "../utils";

type SettingsTab = "general" | "ai" | "security" | "data";

interface ToggleSwitchProps {
  checked: boolean;
  onChange: () => void;
  label: string;
}

const ToggleSwitch: React.FC<ToggleSwitchProps> = ({ checked, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={onChange}
    className={cn(
      "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40",
      checked ? "bg-brand-500" : "bg-slate-200 dark:bg-zinc-700",
    )}
  >
    <span
      className={cn(
        "inline-block h-4.5 w-4.5 rounded-full bg-white shadow-sm transition-transform duration-200",
        checked ? "translate-x-[22px]" : "translate-x-1",
      )}
      style={{ width: 18, height: 18 }}
    />
  </button>
);

interface SettingRowProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  control: React.ReactNode;
  stacked?: boolean;
}

const SettingRow: React.FC<SettingRowProps> = ({
  icon: Icon,
  title,
  description,
  control,
  stacked = false,
}) => (
  <div
    className={cn(
      "px-5 py-4 flex gap-4",
      stacked
        ? "flex-col"
        : "flex-row items-center justify-between",
    )}
  >
    <div className="flex items-start gap-3 min-w-0">
      {Icon && (
        <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-zinc-800/80 text-slate-500 dark:text-zinc-400 flex items-center justify-center shrink-0 mt-0.5">
          <Icon size={16} />
        </div>
      )}
      <div className="min-w-0 text-left">
        <div className="text-sm font-semibold text-slate-800 dark:text-zinc-100 leading-snug">
          {title}
        </div>
        {description && (
          <div className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
            {description}
          </div>
        )}
      </div>
    </div>
    <div className={cn(stacked ? "w-full sm:pl-11" : "shrink-0")}>
      {control}
    </div>
  </div>
);

const Settings: React.FC = () => {
  const {
    theme,
    toggleTheme,
    accentTheme,
    setAccentTheme,
    resetData,
    currency,
    setCurrency,
    wallets,
    defaultWalletId,
    setDefaultWallet,
    numberSystem,
    setNumberSystem,
    hideAmounts,
    toggleHideAmounts,
    setLanguage,
  } = useData();
  const { success, error } = useToast();
  const { startTour } = useTour();
  const { t, i18n } = useTranslation();

  const {
    enableAi,
    floatingAssistant,
    suggestedPrompts,
    autoScroll,
    updateSetting,
    clearConversations,
  } = useAiSettings();

  const [activeTab, setActiveTab] = useState<SettingsTab>("general");
  const [confirmResetData, setConfirmResetData] = useState(false);
  const [showAddWallet, setShowAddWallet] = useState(false);
  const [isLoadingLocation, setIsLoadingLocation] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const location = useLocation();

  useEffect(() => {
    if (location.hash === "#security") {
      setActiveTab("security");
      const timer = setTimeout(() => {
        const element = document.getElementById("security");
        element?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 250);
      return () => clearTimeout(timer);
    } else if (location.hash === "#ai") {
      setActiveTab("ai");
    }
  }, [location.hash]);

  const handleResetData = async () => {
    try {
      await resetData();
      success("Data has been reset successfully.");
    } catch (err: any) {
      console.error("Reset failed:", err);
      error("Failed to reset data. Please try again.");
    }
    setConfirmResetData(false);
  };

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      error("Geolocation is not supported by your browser");
      return;
    }

    setIsLoadingLocation(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          let countryCode: string | undefined = undefined;

          try {
            const response = await fetch(
              `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`,
            );
            if (response.ok) {
              const data = await response.json();
              countryCode = data.countryCode;
            }
          } catch (err) {
            console.warn("BigDataCloud API failed, trying fallback...", err);
          }

          if (!countryCode) {
            const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
            if (tz) {
              if (
                tz.includes("Calcutta") ||
                tz.includes("Kolkata") ||
                tz.includes("India")
              )
                countryCode = "IN";
              else if (tz.startsWith("America/")) countryCode = "US";
              else if (tz.startsWith("Europe/London")) countryCode = "GB";
              else if (tz.startsWith("Europe/")) countryCode = "EU";
              else if (tz.startsWith("Australia/")) countryCode = "AU";
              else if (tz.startsWith("Asia/Tokyo")) countryCode = "JP";
            }
          }

          if (countryCode) {
            const countryToCurrency: Record<string, string> = {
              US: "USD",
              GB: "GBP",
              IN: "INR",
              EU: "EUR",
              DE: "EUR",
              FR: "EUR",
              IT: "EUR",
              ES: "EUR",
              JP: "JPY",
              AU: "AUD",
              CA: "CAD",
              AE: "AED",
              CN: "CNY",
              BR: "BRL",
              RU: "RUB",
              ZA: "ZAR",
              CH: "CHF",
              KR: "KRW",
            };

            const detectedCurrency =
              countryToCurrency[countryCode] ||
              (countryCode === "EU" ? "EUR" : undefined);

            if (detectedCurrency) {
              setCurrency(detectedCurrency);
              success(`Currency set to ${detectedCurrency} based on location.`);
            } else {
              error(
                `Could not automatically map ${countryCode} to a currency.`,
              );
            }
          } else {
            error("Could not determine location or country.");
          }
        } catch (err) {
          error("Failed to process location data.");
          console.error(err);
        } finally {
          setIsLoadingLocation(false);
        }
      },
      (err) => {
        setIsLoadingLocation(false);
        error("Failed to get location: " + err.message);
      },
    );
  };

  const currencyOptions = CURRENCIES.map((c) => ({
    value: c.code,
    label: `${c.name} (${c.symbol})`,
    subLabel: c.code,
  }));

  const walletOptions = wallets.map((w) => ({
    value: w.id,
    label: w.name,
    color: w.color,
  }));

  const numberSystemOptions = [
    {
      value: "AUTO",
      label: t("settingsPage.autoSystem"),
      subLabel: t("settingsPage.recommended"),
    },
    {
      value: "IN",
      label: t("settingsPage.indianSystem"),
      subLabel: t("settingsPage.indianExample"),
    },
    {
      value: "INTL",
      label: t("settingsPage.intlSystem"),
      subLabel: t("settingsPage.intlExample"),
    },
  ];

  const languageOptions = [
    { value: "en", label: "English", subLabel: "English" },
    { value: "fr", label: "Français", subLabel: "French" },
    { value: "hi", label: "हिन्दी", subLabel: "Hindi" },
  ];

  const tabs: { id: SettingsTab; label: string; icon: LucideIcon }[] = [
    { id: "general", label: "General", icon: SlidersHorizontal },
    { id: "ai", label: "AI Assistant", icon: Sparkles },
    { id: "security", label: "Security", icon: Shield },
    { id: "data", label: "Data", icon: Database },
  ];

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-24">
      {/* Header */}
      <div className="text-left pt-2">
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {t("settings.title")}
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 mt-1">
          {t(
            "settings.description",
            "Manage your appearance, currency, AI assistant, security, and data.",
          )}
        </p>
      </div>

      {/* Segmented Tab Bar */}
      <div className="flex items-center gap-1 p-1 rounded-2xl bg-slate-100/90 dark:bg-zinc-900/90 border border-slate-200/60 dark:border-zinc-800/80 overflow-x-auto no-scrollbar">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "relative flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 flex-1 cursor-pointer",
                isActive
                  ? "text-slate-900 dark:text-white"
                  : "text-slate-500 hover:text-slate-700 dark:text-zinc-400 dark:hover:text-zinc-200",
              )}
            >
              {isActive && (
                <motion.span
                  layoutId="settings-active-tab"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  className="absolute inset-0 bg-white dark:bg-zinc-800 rounded-xl shadow-xs"
                />
              )}
              <Icon size={14} className="relative z-10 shrink-0" />
              <span className="relative z-10">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Panel */}
      <AnimatePresence mode="wait">
        {activeTab === "general" && (
          <motion.div
            key="general"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="space-y-5"
          >
            {/* Appearance Card */}
            <div className="space-y-2">
              <h3 className="px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500 text-left">
                Appearance
              </h3>
              <section className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/70 dark:border-zinc-800/80 divide-y divide-slate-100 dark:divide-zinc-800/70">
                <SettingRow
                  icon={theme === "dark" ? Moon : Sun}
                  title={t("settings.dark_mode")}
                  description={t("settings.dark_mode_desc")}
                  control={
                    <ToggleSwitch
                      checked={theme === "dark"}
                      onChange={toggleTheme}
                      label={t("settings.dark_mode")}
                    />
                  }
                />

                <SettingRow
                  icon={Palette}
                  title={t("settingsPage.classicAccent", "Accent Theme")}
                  description="Choose your highlight color across charts, buttons, and navigation."
                  stacked
                  control={
                    <div className="flex flex-wrap gap-2.5 pt-1">
                      {ACCENT_THEMES.map((accent) => {
                        const isActive = (accentTheme || "emerald") === accent.id;
                        return (
                          <Tooltip
                            key={accent.id}
                            content={accent.name}
                            side="top"
                            className="w-auto h-auto inline-flex"
                          >
                            <button
                              type="button"
                              onClick={() => setAccentTheme(accent.id)}
                              className={cn(
                                "w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer",
                                isActive
                                  ? "ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-zinc-900 scale-105"
                                  : "opacity-75 hover:opacity-100 hover:scale-105",
                              )}
                              style={{ backgroundColor: accent.color }}
                              aria-label={accent.name}
                            >
                              {isActive && (
                                <Check size={14} strokeWidth={3} className="text-white" />
                              )}
                            </button>
                          </Tooltip>
                        );
                      })}
                    </div>
                  }
                />

                <SettingRow
                  icon={EyeOff}
                  title={t("settingsPage.hideBalances")}
                  description={t("settingsPage.hideBalancesDesc")}
                  control={
                    <ToggleSwitch
                      checked={Boolean(hideAmounts)}
                      onChange={toggleHideAmounts}
                      label={t("settingsPage.hideBalances")}
                    />
                  }
                />
              </section>
            </div>

            {/* Regional & Wallet Defaults */}
            <div className="space-y-2">
              <h3 className="px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500 text-left">
                Regional &amp; Defaults
              </h3>
              <section className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/70 dark:border-zinc-800/80 divide-y divide-slate-100 dark:divide-zinc-800/70">
                <SettingRow
                  icon={Coins}
                  title={t("settings.currency")}
                  description={t("settings.currency_desc")}
                  stacked
                  control={
                    <div className="flex gap-2">
                      <div className="flex-1 min-w-0">
                        <CustomSelect
                          value={currency}
                          onChange={setCurrency}
                          options={currencyOptions}
                          searchable
                          placeholder={t("settingsPage.preferencePlaceholder")}
                        />
                      </div>
                      <Tooltip
                        content={t("settingsPage.useLocation")}
                        side="top"
                        className="w-auto h-auto inline-flex shrink-0"
                      >
                        <button
                          type="button"
                          onClick={handleUseLocation}
                          disabled={isLoadingLocation}
                          className="px-3.5 py-2 bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200/80 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 text-xs font-semibold rounded-xl transition-colors flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50 cursor-pointer"
                        >
                          {isLoadingLocation ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <Globe size={14} />
                          )}
                          <span className="hidden sm:inline">
                            {isLoadingLocation
                              ? t("settingsPage.locating")
                              : t("settingsPage.useLocation")}
                          </span>
                        </button>
                      </Tooltip>
                    </div>
                  }
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 dark:divide-zinc-800/70">
                  <SettingRow
                    icon={Globe}
                    title={t("settings.number_format")}
                    description={t("settings.number_format_desc")}
                    stacked
                    control={
                      <CustomSelect
                        value={numberSystem}
                        onChange={(val) => setNumberSystem(val as any)}
                        options={numberSystemOptions}
                        placeholder={t("settingsPage.selectNumberSystem")}
                      />
                    }
                  />

                  <SettingRow
                    icon={Globe}
                    title={t("settings.language")}
                    description={t("settings.language_desc")}
                    stacked
                    control={
                      <CustomSelect
                        value={i18n.language}
                        onChange={(val) => setLanguage(val as string)}
                        options={languageOptions}
                        placeholder={t("settingsPage.selectLanguage")}
                      />
                    }
                  />
                </div>

                <SettingRow
                  icon={Wallet}
                  title={t("settings.default_wallet")}
                  description={t("settings.default_wallet_desc")}
                  stacked
                  control={
                    <CustomSelect
                      value={defaultWalletId || ""}
                      onChange={setDefaultWallet}
                      options={walletOptions}
                      placeholder={t("settingsPage.selectDefaultWallet")}
                      onAddNew={() => setShowAddWallet(true)}
                    />
                  }
                />
              </section>
            </div>

            {/* Walkthrough */}
            <div className="space-y-2">
              <h3 className="px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500 text-left">
                Help
              </h3>
              <section className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/70 dark:border-zinc-800/80">
                <SettingRow
                  icon={Route}
                  title={t("settingsPage.appTour")}
                  description={t("settingsPage.appTourDesc")}
                  control={
                    <button
                      type="button"
                      onClick={() => startTour()}
                      id="restart-tour-btn"
                      className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200/80 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-xs font-semibold text-slate-700 dark:text-zinc-200 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {t("settingsPage.restartTour")}
                    </button>
                  }
                />
              </section>
            </div>
          </motion.div>
        )}

        {activeTab === "ai" && (
          <motion.div
            key="ai"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="space-y-5"
          >
            <div className="space-y-2">
              <h3 className="px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500 text-left">
                Budgeity Co-Pilot
              </h3>
              <section className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/70 dark:border-zinc-800/80 divide-y divide-slate-100 dark:divide-zinc-800/70">
                <SettingRow
                  icon={Sparkles}
                  title="Enable AI Assistant"
                  description="Show or hide Ask Budgeity across the app."
                  control={
                    <ToggleSwitch
                      checked={enableAi}
                      onChange={() => updateSetting("enableAi", !enableAi)}
                      label="Enable AI Assistant"
                    />
                  }
                />

                {enableAi && (
                  <>
                    <SettingRow
                      icon={MessageSquare}
                      title="Floating AI Button"
                      description="Show a quick-access chat button in the bottom-right corner."
                      control={
                        <ToggleSwitch
                          checked={floatingAssistant}
                          onChange={() =>
                            updateSetting("floatingAssistant", !floatingAssistant)
                          }
                          label="Floating AI Button"
                        />
                      }
                    />

                    <SettingRow
                      title="Suggested Prompts"
                      description="Show quick starter chips when opening a new chat."
                      control={
                        <ToggleSwitch
                          checked={suggestedPrompts}
                          onChange={() =>
                            updateSetting("suggestedPrompts", !suggestedPrompts)
                          }
                          label="Suggested Prompts"
                        />
                      }
                    />

                    <SettingRow
                      title="Auto Scroll"
                      description="Automatically scroll down as new replies arrive."
                      control={
                        <ToggleSwitch
                          checked={autoScroll}
                          onChange={() => updateSetting("autoScroll", !autoScroll)}
                          label="Auto Scroll"
                        />
                      }
                    />
                  </>
                )}
              </section>
            </div>

            {enableAi && (
              <div className="space-y-2">
                <h3 className="px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500 text-left">
                  Chat History
                </h3>
                <section className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/70 dark:border-zinc-800/80">
                  <SettingRow
                    icon={Trash2}
                    title="Clear All Conversations"
                    description="Permanently delete all locally saved AI chat threads."
                    control={
                      <button
                        type="button"
                        onClick={() => setShowClearConfirm(true)}
                        className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/30 dark:hover:bg-rose-950/50 text-rose-600 dark:text-rose-400 text-xs font-semibold border border-rose-200/70 dark:border-rose-900/50 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Clear History
                      </button>
                    }
                  />
                </section>
              </div>
            )}
          </motion.div>
        )}

        {activeTab === "security" && (
          <motion.div
            key="security"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
          >
            <AppLockSettings />
          </motion.div>
        )}

        {activeTab === "data" && (
          <motion.div
            key="data"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="space-y-2"
          >
            <h3 className="px-1 text-[11px] font-semibold uppercase tracking-wider text-rose-500 text-left flex items-center gap-1.5">
              <AlertTriangle size={12} />
              <span>{t("settings.danger_zone")}</span>
            </h3>
            <section className="bg-white dark:bg-zinc-900 rounded-2xl border border-rose-200/70 dark:border-rose-900/40">
              <SettingRow
                icon={Trash2}
                title={t("settings.reset_data")}
                description={t("settings.reset_data_desc")}
                control={
                  <button
                    type="button"
                    onClick={() => setConfirmResetData(true)}
                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer shadow-xs"
                  >
                    {t("settings.reset_button")}
                  </button>
                }
              />
            </section>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="text-center text-[11px] text-slate-400 dark:text-zinc-500 pt-2">
        Budgeity v{APP_VERSION}
      </div>

      <AnimatePresence>
        {showAddWallet && (
          <WalletModal
            onClose={() => setShowAddWallet(false)}
            onImportRequested={() => setShowAddWallet(false)}
          />
        )}
      </AnimatePresence>

      <ConfirmModal
        isOpen={showClearConfirm}
        onClose={() => setShowClearConfirm(false)}
        onConfirm={() => {
          clearConversations();
          success("All AI conversations have been cleared.");
          setShowClearConfirm(false);
        }}
        title="Clear AI Conversations"
        message="Are you sure you want to delete all stored AI chat conversations? This action is permanent and cannot be undone."
        confirmText="Clear History"
        isDestructive
      />

      <ConfirmModal
        isOpen={confirmResetData}
        onClose={() => setConfirmResetData(false)}
        onConfirm={handleResetData}
        title={t("settingsPage.resetDataTitle")}
        message={t("settingsPage.resetDataMsg")}
        confirmText={t("settingsPage.resetEverything")}
        isDestructive
      />
    </div>
  );
};

export default Settings;
