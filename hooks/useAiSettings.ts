import { useState } from "react";

export interface AiSettings {
  enableAi: boolean;
  floatingAssistant: boolean;
  openFloatingAutomatically: boolean;
  suggestedPrompts: boolean;
  markdownRendering: boolean;
  aiAnimations: boolean;
  autoScroll: boolean;
}

const DEFAULT_AI_SETTINGS: AiSettings = {
  enableAi: true,
  floatingAssistant: true,
  openFloatingAutomatically: false,
  suggestedPrompts: true,
  markdownRendering: true,
  aiAnimations: true,
  autoScroll: true,
};

export function useAiSettings() {
  const [settings, setSettings] = useState<AiSettings>(() => {
    try {
      const saved = localStorage.getItem("budgeity_ai_settings");
      if (saved) {
        return { ...DEFAULT_AI_SETTINGS, ...JSON.parse(saved) };
      }
    } catch (e) {
      console.error("Failed to load AI settings:", e);
    }
    return DEFAULT_AI_SETTINGS;
  });

  const updateSetting = <K extends keyof AiSettings>(key: K, value: AiSettings[K]) => {
    setSettings((prev) => {
      const next = { ...prev, [key]: value };
      localStorage.setItem("budgeity_ai_settings", JSON.stringify(next));
      // Dispatch storage event to notify other mounted instances (e.g. FloatingFAB and Page)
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
