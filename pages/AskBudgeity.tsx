import React, { useState, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  PanelLeft,
  Download,
  Bug,
  SquarePen,
  TrendingUp,
  CreditCard,
  Target,
  Wallet,
  X,
  ArrowDown,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useData } from "../context/DataContext";
import { useHousehold } from "../context/HouseholdContext";
import { useAiSettings } from "../hooks/useAiSettings";
import { useToast } from "../context/ToastContext";
import { exportChatToTxt, exportChatDebugToTxt } from "../utils/exportChat";
import { streamAiChat } from "../utils/aiStream";
import Tooltip from "../components/Tooltip";
import { AiSidebar } from "../components/ai/AiSidebar";
import { AiMessage } from "../components/ai/AiMessage";
import { AiComposer } from "../components/ai/AiComposer";
import { LiveStepsChecklist } from "../components/ai/ActivityLedger";
import type { AiConversation, AiMessageData, ExecutionStep } from "../components/ai/types";

const BACKEND_URL = import.meta.env.VITE_AI_BACKEND_URL || "http://localhost:5001";
const STORAGE_KEY = "budgeity_chat_conversations";

function getLocalDateString() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

export const AskBudgeity: React.FC = () => {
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
  const { suggestedPrompts, autoScroll } = useAiSettings();
  const { success, error: toastError } = useToast();
  const location = useLocation();

  const [conversations, setConversations] = useState<AiConversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<AiMessageData[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [queuedMessages, setQueuedMessages] = useState<{ id: string; text: string }[]>([]);
  const [liveSteps, setLiveSteps] = useState<ExecutionStep[]>([]);
  const [showScrollDown, setShowScrollDown] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [feedbackGiven, setFeedbackGiven] = useState<Record<string, "up" | "down">>({});
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 1024 : true,
  );
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const defaultWallet = wallets.find((w) => w.id === defaultWalletId) || wallets[0];
  const activeConv = conversations.find((c) => c.id === activeConversationId);

  const loadThreads = () => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed: AiConversation[] = JSON.parse(saved);
        const sorted = [...parsed].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        setConversations(sorted);
        if (sorted.length > 0 && !activeConversationId) {
          setActiveConversationId(sorted[0].id);
          setMessages(sorted[0].messages || []);
        }
      }
    } catch (e) {
      console.error("Failed to load conversations:", e);
    }
  };

  useEffect(() => {
    loadThreads();
    const onCleared = () => {
      setConversations([]);
      setActiveConversationId(null);
      setMessages([]);
    };
    window.addEventListener("budgeity_conversations_cleared", onCleared);
    return () => window.removeEventListener("budgeity_conversations_cleared", onCleared);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stopAllSpeech = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      window.dispatchEvent(new CustomEvent("budgeity_tts_stop"));
    }
  };

  useEffect(() => {
    stopAllSpeech();
    if (!activeConversationId) return;
    const found = conversations.find((c) => c.id === activeConversationId);
    if (found) setMessages(found.messages || []);
  }, [activeConversationId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (autoScroll && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isThinking, autoScroll]);

  // Automatically process next queued message when current reply finishes
  useEffect(() => {
    if (!isThinking && queuedMessages.length > 0) {
      const [next, ...rest] = queuedMessages;
      setQueuedMessages(rest);
      sendMessage(next.text);
    }
  }, [isThinking, queuedMessages]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollDown(distanceFromBottom > 160);
  };

  const persistConversation = (id: string, nextMessages: AiMessageData[]) => {
    const firstUser = nextMessages.find((m) => m.role === "user")?.content || "New chat";
    const title = firstUser.slice(0, 38) + (firstUser.length > 38 ? "…" : "");

    setConversations((prev) => {
      const exists = prev.find((c) => c.id === id);
      const next = exists
        ? prev.map((c) =>
            c.id === id
              ? { ...c, title: c.title === "New chat" || !c.title ? title : c.title, updatedAt: Date.now(), messages: nextMessages }
              : c,
          )
        : [{ id, title, updatedAt: Date.now(), messages: nextMessages }, ...prev];

      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        window.dispatchEvent(new Event("budgeity_conversations_updated"));
      } catch (e) {
        console.error(e);
      }
      return next;
    });
  };

  const startNewChat = () => {
    stopAllSpeech();
    abortRef.current?.abort();
    const id = crypto.randomUUID();
    setActiveConversationId(id);
    setMessages([]);
    setInputValue("");
    setMobileDrawerOpen(false);
  };

  const buildHeaders = async () => {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (user) {
      try {
        const token = await user.getIdToken();
        headers.Authorization = `Bearer ${token}`;
      } catch {
        // continue without token if unavailable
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
    stopAllSpeech();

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
    // Persist immediately so refreshing the page never loses the user's message
    persistConversation(convId, nextMessages);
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
            screenContext: "user is inside the main workspace AI chat page",
            writeToFirestore: true,
            authorizeWrite: true,
            history: prior.slice(-8).map((m) => ({ role: m.role, content: m.content })),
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
      persistConversation(convId, finalMessages);
    } catch (err: any) {
      if (err?.name === "AbortError") {
        setInputValue(trimmed);
        setMessages(prior);
        persistConversation(convId, prior);
      } else {
        toastError(err?.message || "Failed to reach AI server");
        // Restore draft prompt so user never loses what they typed
        setInputValue(trimmed);
        const errMsg: AiMessageData = {
          id: crypto.randomUUID(),
          role: "assistant",
          content: "Couldn't complete that right now — I kept your message in the box so you can retry.",
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          status: "ERROR",
        };
        const withErr = [...nextMessages, errMsg];
        setMessages(withErr);
        persistConversation(convId, withErr);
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
      if (activeConversationId) persistConversation(activeConversationId, updated);
      success("Deleted successfully");
    } catch (err: any) {
      toastError(err?.message || "Delete failed");
    } finally {
      setIsThinking(false);
    }
  };

  const cancelDelete = (messageId: string) => {
    const updated = messages.filter((m) => m.id !== messageId);
    setMessages(updated);
    if (activeConversationId) persistConversation(activeConversationId, updated);
  };

  const handleCopy = (content: string, id: string) => {
    navigator.clipboard.writeText(content);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const handleExportConv = (conv?: AiConversation) => {
    const targetMsgs = conv ? conv.messages : messages;
    const title = conv?.title || activeConv?.title || "Conversation";
    if (exportChatToTxt(targetMsgs, title)) {
      success("Chat exported as .txt");
    }
  };

  const handleExportDebugConv = (conv?: AiConversation) => {
    if (!isAdmin) return;
    const targetMsgs = conv ? conv.messages : messages;
    const title = conv?.title || activeConv?.title || "Conversation";
    const meta = {
      currency,
      defaultWallet: defaultWallet ? `${defaultWallet.name} (${defaultWallet.id})` : undefined,
      workspace: activeWorkspace?.name || activeWorkspace?.type || "personal",
    };
    if (exportChatDebugToTxt(targetMsgs, title, meta)) {
      success("Debug log exported as .txt");
    }
  };

  const handleDeleteConv = (id: string) => {
    setConversations((prev) => {
      const next = prev.filter((c) => c.id !== id);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      if (activeConversationId === id) {
        setActiveConversationId(next[0]?.id || null);
        setMessages(next[0]?.messages || []);
      }
      return next;
    });
  };

  const handleTogglePin = (id: string) => {
    setConversations((prev) => {
      const next = prev.map((c) => (c.id === id ? { ...c, pinned: !c.pinned } : c));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  };

  const starters = [
    { icon: TrendingUp, text: "Give me my spending summary this month" },
    { icon: CreditCard, text: "Add an expense of 150 for coffee today" },
    { icon: Target, text: "How am I doing on my savings goals?" },
    { icon: Wallet, text: "What are all my current wallet balances?" },
  ];

  const firstName = user?.displayName?.split(" ")[0] || "there";

  return (
    <div className="flex h-full w-full overflow-hidden bg-transparent relative">
      {/* Desktop Animated Collapsible Sidebar (single toggle button lives in header) */}
      <AnimatePresence initial={false}>
        {sidebarOpen && (
          <motion.aside
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 256, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            className="hidden lg:block h-full overflow-hidden shrink-0"
          >
            <AiSidebar
              conversations={conversations}
              activeId={activeConversationId}
              onSelect={setActiveConversationId}
              onNewChat={startNewChat}
              onTogglePin={handleTogglePin}
              onDelete={handleDeleteConv}
              onExport={handleExportConv}
              onExportDebug={isAdmin ? handleExportDebugConv : undefined}
            />
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Mobile / Tablet Animated Slide-over Sidebar */}
      <AnimatePresence>
        {mobileDrawerOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/40 backdrop-blur-xs"
              onClick={() => setMobileDrawerOpen(false)}
            />
            <motion.div
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ type: "spring", stiffness: 340, damping: 34 }}
              className="relative z-10 h-full shadow-2xl bg-white dark:bg-zinc-950"
            >
              <AiSidebar
                conversations={conversations}
                activeId={activeConversationId}
                onSelect={(id) => {
                  setActiveConversationId(id);
                  setMobileDrawerOpen(false);
                }}
                onNewChat={startNewChat}
                onTogglePin={handleTogglePin}
                onDelete={handleDeleteConv}
                onExport={handleExportConv}
                onExportDebug={isAdmin ? handleExportDebugConv : undefined}
              />
            </motion.div>
            <motion.button
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.85 }}
              type="button"
              onClick={() => setMobileDrawerOpen(false)}
              className="relative z-10 m-3 p-2 h-fit rounded-full bg-white/90 dark:bg-zinc-900 text-slate-700 dark:text-zinc-200 cursor-pointer shadow-lg"
            >
              <X size={16} />
            </motion.button>
          </div>
        )}
      </AnimatePresence>

      {/* Main Borderless Canvas */}
      <div className="flex-1 flex flex-col min-w-0 h-full">
        {/* Slim Minimal Header */}
        <header className="h-12 px-3 sm:px-5 flex items-center justify-between border-b border-slate-200/60 dark:border-zinc-900 shrink-0 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-md">
          <div className="flex items-center gap-2 min-w-0">
            <Tooltip content={sidebarOpen ? "Hide sidebar" : "Conversations"} side="bottom" className="w-auto h-auto inline-flex">
              <button
                type="button"
                onClick={() => {
                  if (window.innerWidth >= 1024) setSidebarOpen((v) => !v);
                  else setMobileDrawerOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-2 lg:p-1.5 py-1.5 rounded-lg bg-slate-100/80 lg:bg-transparent text-slate-600 hover:text-slate-900 dark:bg-zinc-900 lg:dark:bg-transparent dark:text-zinc-300 dark:hover:text-zinc-100 hover:bg-slate-200/70 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <PanelLeft size={17} />
                <span className="lg:hidden text-xs font-semibold">Chats</span>
              </button>
            </Tooltip>
            <h1 className="text-[13px] font-semibold text-slate-800 dark:text-zinc-100 truncate">
              {activeConv?.title || "Ask Budgeity"}
            </h1>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {defaultWallet && (
              <Tooltip
                content={`Default wallet: ${defaultWallet.name} (${currency})`}
                side="bottom"
                className="hidden md:inline-flex w-auto h-auto mr-1"
              >
                <span className="inline-flex items-center px-2 py-1 rounded-lg text-[11px] font-medium text-slate-500 dark:text-zinc-400 bg-slate-100/70 dark:bg-zinc-900 cursor-default">
                  {defaultWallet.name} · {currency}
                </span>
              </Tooltip>
            )}
            <Tooltip content="Export chat as .txt" side="bottom" disabled={messages.length === 0} className="w-auto h-auto inline-flex">
              <button
                type="button"
                disabled={messages.length === 0}
                onClick={() => handleExportConv()}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-slate-100 dark:hover:bg-zinc-900 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <Download size={16} />
              </button>
            </Tooltip>
            {isAdmin && (
              <Tooltip content="Export debug log (.txt)" side="bottom" disabled={messages.length === 0} className="w-auto h-auto inline-flex">
                <button
                  type="button"
                  disabled={messages.length === 0}
                  onClick={() => handleExportDebugConv()}
                  className="p-1.5 rounded-lg text-amber-600/90 hover:text-amber-700 dark:text-amber-400 dark:hover:text-amber-300 hover:bg-amber-500/10 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <Bug size={16} />
                </button>
              </Tooltip>
            )}
            <Tooltip content="New chat" side="bottom" className="w-auto h-auto inline-flex">
              <button
                type="button"
                onClick={startNewChat}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-slate-100 dark:hover:bg-zinc-900 transition-colors cursor-pointer"
              >
                <SquarePen size={16} />
              </button>
            </Tooltip>
          </div>
        </header>

        {/* Scrollable Messages Viewport */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto px-4 sm:px-6 py-6 relative"
        >
          {messages.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              className="max-w-xl mx-auto h-full flex flex-col justify-center items-center text-center py-8"
            >
              <motion.div
                initial={{ scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 280, damping: 20, delay: 0.05 }}
                className="w-11 h-11 rounded-2xl bg-gradient-to-br from-brand-500/15 to-indigo-500/15 text-brand-600 dark:text-brand-400 flex items-center justify-center mb-4"
              >
                <Sparkles size={21} />
              </motion.div>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-800 dark:text-zinc-100">
                Hey {firstName}, how can I help?
              </h2>
              <p className="text-xs sm:text-[13px] text-slate-400 dark:text-zinc-500 mt-1.5">
                Log expenses, check balances, plan budgets, or ask anything in{" "}
                {currency}
                {defaultWallet ? ` · Default: ${defaultWallet.name}` : ""}
              </p>

              {suggestedPrompts && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full mt-8">
                  {starters.map((s, idx) => (
                    <motion.button
                      key={s.text}
                      type="button"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.1 + idx * 0.05, duration: 0.25 }}
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => sendMessage(s.text)}
                      className="flex items-center gap-2.5 px-3.5 py-3 rounded-2xl bg-white/80 hover:bg-white dark:bg-zinc-900/60 dark:hover:bg-zinc-900 border border-slate-200/60 dark:border-zinc-800/60 text-left text-xs font-medium text-slate-700 dark:text-zinc-300 shadow-xs transition-all cursor-pointer"
                    >
                      <s.icon size={14} className="text-brand-500 shrink-0" />
                      <span className="truncate">{s.text}</span>
                    </motion.button>
                  ))}
                </div>
              )}
            </motion.div>
          ) : (
            <div className="max-w-3xl mx-auto space-y-6">
              {messages.map((m, idx) => (
                <AiMessage
                  key={m.id}
                  message={m}
                  markdownRendering
                  formatAmount={formatAmount}
                  onCopy={handleCopy}
                  copiedId={copiedId}
                  onEditSubmit={handleEditSubmit}
                  onRegenerate={m.role === "assistant" ? () => handleRegenerate(idx) : undefined}
                  onFollowUp={sendMessage}
                  onConfirmDelete={confirmDelete}
                  onCancelDelete={cancelDelete}
                  feedback={feedbackGiven[m.id]}
                  onFeedback={(id, val) => setFeedbackGiven((p) => ({ ...p, [id]: val }))}
                  isBusy={isThinking}
                />
              ))}

              {isThinking && <LiveStepsChecklist steps={liveSteps} />}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Floating Composer + Animated Scroll-to-Bottom Pill */}
        <div className="px-4 sm:px-6 pb-24 lg:pb-5 pt-2 shrink-0 relative">
          <AnimatePresence>
            {showScrollDown && (
              <motion.button
                initial={{ opacity: 0, y: 8, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.9 }}
                transition={{ duration: 0.16 }}
                type="button"
                onClick={() =>
                  messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
                }
                title="Scroll to latest"
                className="absolute -top-9 left-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-700 shadow-md flex items-center justify-center text-slate-500 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-zinc-100 transition-colors cursor-pointer z-10"
              >
                <ArrowDown size={14} />
              </motion.button>
            )}
          </AnimatePresence>
          <AiComposer
            value={inputValue}
            onChange={setInputValue}
            onSend={handleComposerSend}
            onStop={() => abortRef.current?.abort()}
            onExport={() => handleExportConv()}
            isThinking={isThinking}
            queuedMessages={queuedMessages}
            onRemoveQueued={(id) =>
              setQueuedMessages((prev) => prev.filter((q) => q.id !== id))
            }
            defaultWalletName={defaultWallet?.name}
            currency={currency}
            language={language}
          />
        </div>
      </div>
    </div>
  );
};

export default AskBudgeity;
