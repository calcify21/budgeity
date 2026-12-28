import React, { useState, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, X, Download, Bug, SquarePen } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useData } from "../context/DataContext";
import { useHousehold } from "../context/HouseholdContext";
import { useAiSettings } from "../hooks/useAiSettings";
import { exportChatToTxt, exportChatDebugToTxt } from "../utils/exportChat";
import { streamAiChat } from "../utils/aiStream";
import Tooltip from "./Tooltip";
import { AiMessage } from "./ai/AiMessage";
import { AiComposer } from "./ai/AiComposer";
import { LiveStepsChecklist } from "./ai/ActivityLedger";
import type { AiConversation, AiMessageData, ExecutionStep } from "./ai/types";

const BACKEND_URL = import.meta.env.VITE_AI_BACKEND_URL || "http://localhost:5001";
const STORAGE_KEY = "budgeity_chat_conversations";

function getLocalDateString() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

export const FloatingAiAssistant: React.FC = () => {
  const { user } = useAuth();
  const {
    wallets,
    categories,
    budgets,
    goals,
    transactions,
    defaultWalletId,
    shoppingList,
    currency,
    numberSystem,
    language,
    hideAmounts,
    formatAmount,
    isAdmin,
  } = useData();
  const { activeWorkspace } = useHousehold();
  const {
    enableAi,
    floatingAssistant,
    autoScroll,
  } = useAiSettings();
  const location = useLocation();

  const [isOpen, setIsOpen] = useState(false);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<AiMessageData[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [queuedMessages, setQueuedMessages] = useState<{ id: string; text: string }[]>([]);
  const [liveSteps, setLiveSteps] = useState<ExecutionStep[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const defaultWallet = wallets.find((w) => w.id === defaultWalletId) || wallets[0];

  const loadLatest = () => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const list: AiConversation[] = JSON.parse(saved);
        if (list.length > 0) {
          const latest = [...list].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))[0];
          setActiveConversationId(latest.id);
          setMessages(latest.messages || []);
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadLatest();
    const onUpdated = () => loadLatest();
    const onCleared = () => {
      setActiveConversationId(null);
      setMessages([]);
    };
    window.addEventListener("budgeity_conversations_updated", onUpdated);
    window.addEventListener("budgeity_conversations_cleared", onCleared);
    return () => {
      window.removeEventListener("budgeity_conversations_updated", onUpdated);
      window.removeEventListener("budgeity_conversations_cleared", onCleared);
    };
  }, []);

  useEffect(() => {
    if (autoScroll && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isThinking, autoScroll]);

  useEffect(() => {
    if (!isThinking && queuedMessages.length > 0) {
      const [next, ...rest] = queuedMessages;
      setQueuedMessages(rest);
      sendMessage(next.text);
    }
  }, [isThinking, queuedMessages]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!enableAi || !floatingAssistant || location.pathname === "/ask-budgeity") {
    return null;
  }

  const persist = (id: string, nextMessages: AiMessageData[]) => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const list: AiConversation[] = raw ? JSON.parse(raw) : [];
      const firstUser = nextMessages.find((m) => m.role === "user")?.content || "Quick chat";
      const title = firstUser.slice(0, 38) + (firstUser.length > 38 ? "…" : "");
      const idx = list.findIndex((c) => c.id === id);
      if (idx !== -1) {
        list[idx] = { ...list[idx], updatedAt: Date.now(), messages: nextMessages };
      } else {
        list.unshift({ id, title, updatedAt: Date.now(), messages: nextMessages });
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
      window.dispatchEvent(new Event("budgeity_conversations_updated"));
    } catch (e) {
      console.error(e);
    }
  };

  const buildHeaders = async () => {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (user) {
      try {
        headers.Authorization = `Bearer ${await user.getIdToken()}`;
      } catch {
        // ignore
      }
    }
    return headers;
  };

  const buildUserContext = () => ({
    uid: user?.uid,
    email: user?.email,
    defaultWalletId: defaultWallet?.id || defaultWalletId,
    activeWorkspaceId: activeWorkspace?.id || user?.uid,
    activeWorkspaceType: activeWorkspace?.type || "personal",
    wallets,
    categories,
    budgets,
    goals,
    transactions: transactions || [],
    shoppingList: shoppingList || [],
    settings: {
      currency,
      numberSystem: numberSystem || "AUTO",
      language: language || "en",
      hideAmounts: Boolean(hideAmounts),
      localDate: getLocalDateString(),
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    },
  });

  const sendMessage = async (text: string, baseHistory?: AiMessageData[]) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    const convId = activeConversationId || crypto.randomUUID();
    if (!activeConversationId) setActiveConversationId(convId);

    const prior = baseHistory ?? messages;
    const userMsg: AiMessageData = {
      id: crypto.randomUUID(),
      role: "user",
      content: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    const nextMessages = [...prior, userMsg];
    setMessages(nextMessages);
    persist(convId, nextMessages);
    setInputValue("");
    setIsThinking(true);
    setLiveSteps([]);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const headers = await buildHeaders();
      const data = await streamAiChat({
        url: `${BACKEND_URL}/api/chat/stream`,
        headers,
        signal: controller.signal,
        body: {
          prompt: trimmed,
          userContext: buildUserContext(),
          options: {
            mode: "auto",
            currentScreen: location.pathname,
            writeToFirestore: true,
            authorizeWrite: true,
            history: prior.slice(-24).map((m) => ({ role: m.role, content: m.content })),
          },
        },
        onStep: (steps) => setLiveSteps(steps),
      });

      const aiMsg: AiMessageData = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: data.tldr || "Done.",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        status: data.status,
        intents: data.intents,
        payload: data.payload,
        queryFacts: data.responseData?.queryFacts,
        receipts: data.receipts,
        assumptions: data.assumptions,
        executionSteps: data.executionSteps,
        modelsUsed: data.modelsUsed,
        latencyMs: data.latencyMs,
        debugTrace: data.debugTrace,
      };
      const finalMessages = [...nextMessages, aiMsg];
      setMessages(finalMessages);
      persist(convId, finalMessages);
    } catch (err: any) {
      if (err?.name === "AbortError") {
        setInputValue(trimmed);
        setMessages(prior);
        persist(convId, prior);
      } else {
        setInputValue(trimmed);
        const withErr: AiMessageData[] = [
          ...nextMessages,
          {
            id: crypto.randomUUID(),
            role: "assistant",
            content: "Couldn't reach the AI right now — your message is still in the box.",
            timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            status: "ERROR",
          },
        ];
        setMessages(withErr);
        persist(convId, withErr);
      }
    } finally {
      setIsThinking(false);
      setLiveSteps([]);
      abortRef.current = null;
    }
  };

  const handleComposerSend = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    if (isThinking) {
      setQueuedMessages((prev) => [...prev, { id: crypto.randomUUID(), text: trimmed }]);
      setInputValue("");
      return;
    }
    sendMessage(trimmed);
  };

  const handleEditSubmit = (id: string, newText: string) => {
    const idx = messages.findIndex((m) => m.id === id);
    if (idx === -1) return;
    abortRef.current?.abort();
    setQueuedMessages([]);
    sendMessage(newText, messages.slice(0, idx));
  };

  const handleRegenerate = (aiIdx: number) => {
    const prevUser = [...messages.slice(0, aiIdx)].reverse().find((m) => m.role === "user");
    if (!prevUser) return;
    const userIdx = messages.findIndex((m) => m.id === prevUser.id);
    sendMessage(prevUser.content, messages.slice(0, userIdx));
  };

  const confirmDelete = async (selectedIds: string[], messageId: string) => {
    setIsThinking(true);
    try {
      const headers = await buildHeaders();
      const res = await fetch(`${BACKEND_URL}/api/delete`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          transactionIds: selectedIds,
          userContext: buildUserContext(),
          options: { authorizeWrite: true, writeToFirestore: true },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Delete failed");
      const updated: AiMessageData[] = messages.map((m) =>
        m.id === messageId
          ? {
              ...m,
              status: "SUCCESS",
              content: data.tldr,
              payload: null,
              executionSteps: data.executionSteps,
              latencyMs: data.latencyMs,
              debugTrace: data.debugTrace || m.debugTrace,
            }
          : m,
      );
      setMessages(updated);
      if (activeConversationId) persist(activeConversationId, updated);
    } finally {
      setIsThinking(false);
    }
  };

  const handleExport = () => {
    const firstUser = messages.find((m) => m.role === "user")?.content;
    exportChatToTxt(messages, firstUser ? firstUser.slice(0, 40) : "Ask Budgeity");
  };

  const handleExportDebug = () => {
    if (!isAdmin) return;
    const firstUser = messages.find((m) => m.role === "user")?.content;
    exportChatDebugToTxt(messages, firstUser ? firstUser.slice(0, 40) : "Ask Budgeity", {
      currency,
      defaultWallet: defaultWallet ? `${defaultWallet.name} (${defaultWallet.id})` : undefined,
      workspace: activeWorkspace?.name || activeWorkspace?.type || "personal",
    });
  };

  return (
    <>
      <motion.button
        onClick={() => setIsOpen(true)}
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.94 }}
        aria-label="Open Ask Budgeity"
        className="fixed z-40 bottom-24 right-4 lg:bottom-6 lg:right-6 w-12 h-12 bg-gradient-to-br from-brand-500 to-indigo-600 rounded-full shadow-lg shadow-brand-500/25 flex items-center justify-center text-white cursor-pointer"
      >
        <Sparkles size={20} />
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50 flex justify-end pointer-events-none">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="absolute inset-0 bg-slate-950/20 dark:bg-black/45 backdrop-blur-xs pointer-events-auto cursor-pointer"
            />

            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 240 }}
              className="relative w-full sm:max-w-[440px] h-full bg-white dark:bg-zinc-950 border-l border-slate-200/70 dark:border-zinc-800/80 shadow-2xl flex flex-col pointer-events-auto"
            >
              <div className="h-12 flex items-center justify-between px-4 border-b border-slate-100 dark:border-zinc-900 shrink-0">
                <div className="flex items-center gap-2">
                  <Sparkles size={15} className="text-brand-500" />
                  <h3 className="text-sm font-semibold text-slate-800 dark:text-zinc-100">
                    Ask Budgeity
                  </h3>
                </div>
                <div className="flex items-center gap-1">
                  <Tooltip content="Export chat as .txt" side="bottom" disabled={messages.length === 0} className="w-auto h-auto inline-flex">
                    <button
                      type="button"
                      disabled={messages.length === 0}
                      onClick={handleExport}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 disabled:opacity-35 cursor-pointer"
                    >
                      <Download size={16} />
                    </button>
                  </Tooltip>
                  {isAdmin && (
                    <Tooltip content="Export debug log (.txt)" side="bottom" disabled={messages.length === 0} className="w-auto h-auto inline-flex">
                      <button
                        type="button"
                        disabled={messages.length === 0}
                        onClick={handleExportDebug}
                        className="p-1.5 rounded-lg text-amber-600/90 hover:text-amber-700 dark:text-amber-400 dark:hover:text-amber-300 hover:bg-amber-500/10 disabled:opacity-35 cursor-pointer"
                      >
                        <Bug size={16} />
                      </button>
                    </Tooltip>
                  )}
                  <Tooltip content="New chat" side="bottom" className="w-auto h-auto inline-flex">
                    <button
                      type="button"
                      onClick={() => {
                        if (typeof window !== "undefined" && "speechSynthesis" in window) {
                          window.speechSynthesis.cancel();
                          window.dispatchEvent(new CustomEvent("budgeity_tts_stop"));
                        }
                        setActiveConversationId(crypto.randomUUID());
                        setMessages([]);
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 cursor-pointer"
                    >
                      <SquarePen size={16} />
                    </button>
                  </Tooltip>
                  <Tooltip content="Close" side="bottom" className="w-auto h-auto inline-flex">
                    <button
                      type="button"
                      onClick={() => {
                        if (typeof window !== "undefined" && "speechSynthesis" in window) {
                          window.speechSynthesis.cancel();
                          window.dispatchEvent(new CustomEvent("budgeity_tts_stop"));
                        }
                        setIsOpen(false);
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 cursor-pointer"
                    >
                      <X size={18} />
                    </button>
                  </Tooltip>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto px-4 py-5 space-y-5">
                {messages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center text-xs text-slate-400 dark:text-zinc-500 px-4">
                    <Sparkles size={20} className="text-brand-500 mb-2" />
                    <p className="font-medium text-slate-600 dark:text-zinc-300">
                      Quick assistant
                    </p>
                    <p className="mt-1">
                      Ask about spending, balances, or log an expense in {currency}.
                    </p>
                  </div>
                ) : (
                  messages.map((m, idx) => (
                    <AiMessage
                      key={m.id}
                      message={m}
                      markdownRendering
                      formatAmount={formatAmount}
                      onCopy={(c, id) => {
                        navigator.clipboard.writeText(c);
                        setCopiedId(id);
                        setTimeout(() => setCopiedId(null), 1500);
                      }}
                      copiedId={copiedId}
                      onEditSubmit={handleEditSubmit}
                      onRegenerate={m.role === "assistant" ? () => handleRegenerate(idx) : undefined}
                      onConfirmDelete={confirmDelete}
                      onCancelDelete={(id) => {
                        const updated = messages.filter((msg) => msg.id !== id);
                        setMessages(updated);
                        if (activeConversationId) persist(activeConversationId, updated);
                      }}
                      isBusy={isThinking}
                    />
                  ))
                )}

                {isThinking && <LiveStepsChecklist steps={liveSteps} />}

                <div ref={messagesEndRef} />
              </div>

              <div className="px-3 pb-3 pt-1 shrink-0">
                <AiComposer
                  value={inputValue}
                  onChange={setInputValue}
                  onSend={handleComposerSend}
                  onStop={() => abortRef.current?.abort()}
                  onExport={handleExport}
                  isThinking={isThinking}
                  queuedMessages={queuedMessages}
                  onRemoveQueued={(id) =>
                    setQueuedMessages((prev) => prev.filter((q) => q.id !== id))
                  }
                  currency={currency}
                  language={language}
                  compact
                />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};

export default FloatingAiAssistant;
