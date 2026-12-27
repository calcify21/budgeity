import { useState, useEffect } from "react";

export interface AiSettings {
  enableAi: boolean;
  floatingAssistant: boolean;
  suggestedPrompts: boolean;
  autoScroll: boolean;
}

const STORAGE_KEY = "budgeity_ai_settings";

const DEFAULT_AI_SETTINGS: AiSettings = {
  enableAi: true,
  floatingAssistant: true,
  suggestedPrompts: true,
  autoScroll: true,
};

function readSettings(): AiSettings {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        enableAi: parsed.enableAi ?? DEFAULT_AI_SETTINGS.enableAi,
        floatingAssistant: parsed.floatingAssistant ?? DEFAULT_AI_SETTINGS.floatingAssistant,
        suggestedPrompts: parsed.suggestedPrompts ?? DEFAULT_AI_SETTINGS.suggestedPrompts,
        autoScroll: parsed.autoScroll ?? DEFAULT_AI_SETTINGS.autoScroll,
      };
    }
  } catch (e) {
    console.error("Failed to load AI settings:", e);
  }
  return DEFAULT_AI_SETTINGS;
}

export function useAiSettings() {
  const [settings, setSettings] = useState<AiSettings>(readSettings);

  useEffect(() => {
    const sync = () => setSettings(readSettings());
    window.addEventListener("budgeity_ai_settings_updated", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("budgeity_ai_settings_updated", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const updateSetting = <K extends keyof AiSettings>(key: K, value: AiSettings[K]) => {
    setSettings((prev) => {
      const next = { ...prev, [key]: value };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch (e) {
        console.error("Failed to save AI settings:", e);
      }
      window.dispatchEvent(new Event("budgeity_ai_settings_updated"));
      return next;
    });
  };

  const clearConversations = () => {
    localStorage.removeItem("budgeity_chat_conversations");
    window.dispatchEvent(new Event("budgeity_conversations_cleared"));
  };

  return {
    ...settings,
    updateSetting,
    clearConversations,
  };
}
