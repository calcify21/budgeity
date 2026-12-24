import React, { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  X,
  ArrowUp,
  CornerDownLeft,
  Copy,
  RotateCw,
  ThumbsUp,
  ThumbsDown,
  Volume2,
  Paperclip,
  CheckCircle2,
  Trash2,
  AlertCircle,
  HelpCircle,
  TrendingUp,
  CreditCard,
  Target,
  ArrowRight,
  Download
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useData } from "../context/DataContext";
import { useHousehold } from "../context/HouseholdContext";
import { useAiSettings } from "../hooks/useAiSettings";
import { cn } from "../utils";
import { exportChatToTxt } from "../utils/exportChat";
import { MarkdownRenderer } from "./ai/MarkdownRenderer";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  status?: "SUCCESS" | "AWAITING_CONFIRMATION" | "SAFETY_VIOLATION" | "ERROR" | "CLARIFICATION_REQUIRED";
  payload?: any;
  queryFacts?: any;
  followUps?: string[];
  isStreaming?: boolean;
}

interface Conversation {
  id: string;
  title: string;
  pinned: boolean;
  messages: Message[];
  updatedAt: string;
}

const BACKEND_URL = import.meta.env.VITE_AI_BACKEND_URL || "http://localhost:5001";

export const FloatingAiAssistant: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { wallets, categories, budgets, goals, transactions, defaultWalletId, theme, shoppingList } = useData();
  const { activeWorkspace } = useHousehold();
  const {
    enableAi,
    floatingAssistant,
    suggestedPrompts: showSuggestedSettings,
    markdownRendering,
    aiAnimations,
    autoScroll,
  } = useAiSettings();

  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [thinkingMessage, setThinkingMessage] = useState("Analyzing...");
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  
  // Follow Up state & Feedback states
  const [feedbackGiven, setFeedbackGiven] = useState<Record<string, "up" | "down" | null>>({});
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);

  // Magnetic Hover state
  const [magneticOffset, setMagneticOffset] = useState({ x: 0, y: 0 });

  // Refs for auto-scroll and input resize
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Thinking message rotations
  const thinkingStatuses = [
    "Analyzing your finances...",
    "Reviewing your transactions...",
    "Preparing response...",
    "Calculating...",
    "Structuring financial facts..."
  ];

  // Load active conversation from localStorage or start fresh
  useEffect(() => {
    if (!enableAi) return;
    try {
      const saved = localStorage.getItem("budgeity_chat_conversations");
      if (saved) {
        const parsed: Conversation[] = JSON.parse(saved);
        // Find latest active conversation or create one
        if (parsed.length > 0) {
          const sorted = [...parsed].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
          const latest = sorted[0];
          setActiveConversationId(latest.id);
          setMessages(latest.messages);
          return;
        }
      }
    } catch (e) {
      console.error("Failed to load chat history:", e);
    }
    // Start empty
    setMessages([]);
    setActiveConversationId(null);
  }, [enableAi]);

  // Listen for cleared history events
  useEffect(() => {
    const handleClear = () => {
      setMessages([]);
      setActiveConversationId(null);
      setFeedbackGiven({});
    };
    const handleUpdate = () => {
      // Re-read the latest conversation from localStorage when AskBudgeity updates it
      try {
        const saved = localStorage.getItem("budgeity_chat_conversations");
        if (saved) {
          const parsed: Conversation[] = JSON.parse(saved);
          if (parsed.length > 0) {
            const sorted = [...parsed].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
            const latest = sorted[0];
            setActiveConversationId(latest.id);
            setMessages(latest.messages);
          }
        }
      } catch (e) {
        console.error("Failed to sync conversations:", e);
      }
    };
    window.addEventListener("budgeity_conversations_cleared", handleClear);
    window.addEventListener("budgeity_conversations_updated", handleUpdate);
    return () => {
      window.removeEventListener("budgeity_conversations_cleared", handleClear);
      window.removeEventListener("budgeity_conversations_updated", handleUpdate);
    };
  }, []);

  // Auto-scroll logic
  useEffect(() => {
    if (autoScroll && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: aiAnimations ? "smooth" : "auto" });
    }
  }, [messages, isThinking, autoScroll, aiAnimations]);

  // Adjust textarea height based on content
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
    }
  }, [inputValue]);

  // Thinking statement rotators
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isThinking) {
      let idx = 0;
      setThinkingMessage(thinkingStatuses[0]);
      interval = setInterval(() => {
        idx = (idx + 1) % thinkingStatuses.length;
        setThinkingMessage(thinkingStatuses[idx]);
      }, 2000);
    }
    return () => clearInterval(interval);
  }, [isThinking]);

  // Return empty (AI FAB is hidden for now as requested)
  return null;
  /*
  const hideFABPages = ["/login", "/logout", "/onboarding", "/privacy-policy", "/terms-of-service", "/ask-budgeity"];
  if (!enableAi || !floatingAssistant || hideFABPages.includes(location.pathname)) {
    return null;
  }
  */

  // Get first name for welcome screen
  const userName = user?.displayName?.split(" ")[0] || "there";

  // Helper: Save conversation thread to localStorage
  const saveConversation = (updatedMessages: Message[]) => {
    try {
      const saved = localStorage.getItem("budgeity_chat_conversations");
      let threads: Conversation[] = saved ? JSON.parse(saved) : [];
      
      let currentId = activeConversationId;
      if (!currentId) {
        currentId = crypto.randomUUID();
        setActiveConversationId(currentId);
      }

      const existingIndex = threads.findIndex(t => t.id === currentId);
      const firstUserMsg = updatedMessages.find(m => m.role === "user")?.content || "AI Chat Thread";
      const title = firstUserMsg.length > 25 ? firstUserMsg.slice(0, 25) + "..." : firstUserMsg;

      const updatedThread: Conversation = {
        id: currentId,
        title: existingIndex !== -1 ? threads[existingIndex].title : title,
        pinned: existingIndex !== -1 ? threads[existingIndex].pinned : false,
        messages: updatedMessages,
        updatedAt: new Date().toISOString()
      };

      if (existingIndex !== -1) {
        threads[existingIndex] = updatedThread;
      } else {
        threads.unshift(updatedThread);
      }

      localStorage.setItem("budgeity_chat_conversations", JSON.stringify(threads));
      window.dispatchEvent(new Event("budgeity_conversations_updated"));
    } catch (e) {
      console.error("Failed to save conversation:", e);
    }
  };

  // Magnetic hover handler
  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    setMagneticOffset({ x: x * 0.25, y: y * 0.25 });
  };

  const handleMouseLeave = () => {
    setMagneticOffset({ x: 0, y: 0 });
  };

  // Helper: Progressive Streaming simulation (makes the chat feel extremely responsive)
  const streamResponse = (responseId: string, fullText: string, finalMessageObj: Message) => {
    let currentText = "";
    const words = fullText.split(" ");
    let index = 0;

    const interval = setInterval(() => {
      if (index < words.length) {
        currentText += (index === 0 ? "" : " ") + words[index];
        setMessages(prev =>
          prev.map(m =>
            m.id === responseId
              ? { ...m, content: currentText }
              : m
          )
        );
        index++;
      } else {
        clearInterval(interval);
        // Stream completed: finalize details and remove isStreaming flag
        setMessages(prev => {
          const final = prev.map(m =>
            m.id === responseId
              ? { ...m, isStreaming: false, ...finalMessageObj }
              : m
          );
          saveConversation(final);
          return final;
        });
      }
    }, 45); // Speed multiplier per word
  };

  // Action Handler: Call Multi-Agent API Chat Engine
  const sendMessage = async (text: string) => {
    if (!text.trim()) return;

    // Reset feedback states
    setFeedbackGiven({});

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setInputValue("");
    setIsThinking(true);

    // Build context parameters to send along
    const userContext = {
      uid: user?.uid,
      email: user?.email,
      defaultWalletId,
      activeWorkspaceId: activeWorkspace?.id || user?.uid,
      activeWorkspaceType: activeWorkspace?.type || "personal",
      wallets,
      categories,
      budgets,
      goals,
      transactions: transactions || [],
      shoppingList: shoppingList || []
    };

    // Current page context inclusion
    const pageContexts: Record<string, string> = {
      "/wallets": "user is viewing the Wallets screen",
      "/budgets": "user is viewing the Budgets screen",
      "/goals": "user is viewing the Savings Goals screen",
      "/reports": "user is viewing the Financial Reports charts screen",
      "/transactions": "user is viewing the ledger Transactions list"
    };

    const options = {
      currentScreen: location.pathname,
      screenContext: pageContexts[location.pathname] || "user is on the dashboard",
      writeToFirestore: true,
      authorizeWrite: true,
      history: messages.map(m => ({ role: m.role, content: m.content }))
    };

    try {
      const res = await fetch(`${BACKEND_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: text,
          userContext,
          options
        })
      });

      if (!res.ok) {
        throw new Error(`Server returned status ${res.status}`);
      }

      const data = await res.json();
      setIsThinking(false);

      const aiResponseId = crypto.randomUUID();
      const initialAiMsg: Message = {
        id: aiResponseId,
        role: "assistant",
        content: "",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isStreaming: true
      };

      setMessages(prev => [...prev, initialAiMsg]);

      // Map backend status response schema into client view message structure
      const followUps = getFollowUpsForIntent(data.intents || [], data.status);
      const finalMessageObj: Message = {
        id: aiResponseId,
        role: "assistant",
        content: data.tldr,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        status: data.status,
        payload: data.payload || null,
        queryFacts: data.responseData?.queryFacts || null,
        followUps
      };

      // Play word-by-word streaming animation
      streamResponse(aiResponseId, data.tldr, finalMessageObj);

    } catch (err: any) {
      console.error("[FAB Chat Error]:", err.message);
      setIsThinking(false);

      // Render standard client-side error card
      const aiResponseId = crypto.randomUUID();
      const errorMessage: Message = {
        id: aiResponseId,
        role: "assistant",
        content: "I ran into a temporary network error or rate limit limit. Please review your connection and try again.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        status: "ERROR",
        payload: { errorMsg: err.message, retryPrompt: text }
      };

      const finalMessages = [...nextMessages, errorMessage];
      setMessages(finalMessages);
      saveConversation(finalMessages);
    }
  };

  // Helper: Resolve dynamic follow-ups based on parsed intents
  const getFollowUpsForIntent = (intents: string[], status: string): string[] => {
    if (status === "AWAITING_CONFIRMATION") return [];
    if (intents.includes("TRANSACTION")) {
      return ["Explain this month's spending", "Compare with last month", "Show budgets status"];
    }
    if (intents.includes("QUERY")) {
      return ["Show category breakdown", "Find biggest expense", "Help me create a budget"];
    }
    return ["Add an expense", "Calculate loan EMI", "Search my guide"];
  };

  // Action Handler: Confirmed transaction delete callback
  const confirmDeleteTransaction = async (txId: string, msgId: string) => {
    setIsThinking(true);
    setThinkingMessage("Confirming deletion...");

    const userContext = {
      uid: user?.uid,
      email: user?.email,
      defaultWalletId,
      activeWorkspaceId: activeWorkspace?.id || user?.uid,
      activeWorkspaceType: activeWorkspace?.type || "personal",
      wallets,
      categories,
      budgets,
      goals,
      transactions: transactions || []
    };

    try {
      const res = await fetch(`${BACKEND_URL}/api/delete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transactionId: txId,
          userContext,
          options: { authorizeWrite: true, writeToFirestore: true }
        })
      });

      if (!res.ok) throw new Error("Delete API failed");
      const data = await res.json();
      setIsThinking(false);

      // Update messages replacing the confirmation warning message with success feedback
      setMessages(prev => {
        const next = prev.map(m => {
          if (m.id === msgId) {
            return {
              ...m,
              status: "SUCCESS" as const,
              content: data.tldr || "Transaction deleted successfully.",
              payload: null
            };
          }
          return m;
        });
        saveConversation(next);
        return next;
      });

    } catch (e: any) {
      console.error(e);
      setIsThinking(false);
      setMessages(prev => {
        const next = prev.map(m => {
          if (m.id === msgId) {
            return {
              ...m,
              status: "ERROR" as const,
              content: "Failed to confirm deletion. Please retry."
            };
          }
          return m;
        });
        saveConversation(next);
        return next;
      });
    }
  };

  // Feedback Action Handlers
  const handleCopy = (text: string, msgId: string) => {
    navigator.clipboard.writeText(text);
    setCopiedMessageId(msgId);
    setTimeout(() => setCopiedMessageId(null), 2000);
  };

  const handleFeedback = (msgId: string, type: "up" | "down") => {
    setFeedbackGiven(prev => ({
      ...prev,
      [msgId]: prev[msgId] === type ? null : type
    }));
  };

  return (
    <>
      {/* 1. Global Floating action button (FAB) */}
      <motion.button
        onClick={() => setIsOpen(true)}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        animate={isOpen ? { scale: 0, opacity: 0 } : { scale: 1, opacity: 1 }}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.95 }}
        className="fixed z-40 bottom-24 right-4 lg:bottom-6 lg:right-6 w-14 h-14 bg-gradient-to-br from-brand-500 to-indigo-600 rounded-full shadow-xl shadow-brand-500/25 flex items-center justify-center text-white border border-white/20 select-none cursor-pointer"
        style={{
          transform: `translate(${magneticOffset.x}px, ${magneticOffset.y}px)`
        }}
      >
        {/* Floating pulse ring */}
        <div className="absolute inset-0 rounded-full bg-brand-400/30 animate-ping opacity-70 pointer-events-none" />
        <Sparkles size={24} className="relative z-10" />
      </motion.button>

      {/* 2. Side Drawer sliding from right (Mode 1) */}
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50 flex justify-end pointer-events-none">
            {/* Backdrop overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="absolute inset-0 bg-slate-950/20 dark:bg-black/45 backdrop-blur-sm pointer-events-auto cursor-pointer"
            />

            {/* Drawer Container */}
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 220 }}
              className="relative w-full sm:max-w-[460px] h-full bg-white dark:bg-zinc-950 border-l border-slate-200 dark:border-zinc-800 shadow-2xl flex flex-col pointer-events-auto select-none"
            >
              {/* Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-zinc-800/80">
                <div className="flex items-center gap-2 text-left">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-500 to-indigo-600 flex items-center justify-center text-white shadow-sm">
                    <Sparkles size={16} />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800 dark:text-zinc-100">Ask Budgeity</h3>
                    <p className="text-[10px] text-slate-400 font-medium">Hardened Agent Platform v1.1</p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={messages.length === 0}
                    onClick={() => {
                      const firstUserMsg = messages.find((m) => m.role === "user")?.content;
                      const title = firstUserMsg ? firstUserMsg.slice(0, 40) : "Ask Budgeity";
                      exportChatToTxt(messages, title);
                    }}
                    title="Export chat as .txt"
                    aria-label="Export chat as .txt"
                    className="p-2 hover:bg-slate-100 dark:hover:bg-zinc-800/50 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <Download size={18} />
                  </button>
                  <button
                    onClick={() => setIsOpen(false)}
                    className="p-2 hover:bg-slate-100 dark:hover:bg-zinc-800/50 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 transition-colors"
                  >
                    <X size={20} />
                  </button>
                </div>
              </div>

              {/* Messages Viewport */}
              <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
                {messages.length === 0 ? (
                  /* Welcome empty state */
                  <div className="h-full flex flex-col justify-center text-left py-6">
                    <motion.div
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-6"
                    >
                      <div>
                        <h2 className="text-3xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-brand-600 to-indigo-500 dark:from-brand-400 dark:to-indigo-400">
                          Hello, {userName}.
                        </h2>
                        <h3 className="text-xl font-bold text-slate-700 dark:text-zinc-300 mt-1">
                          How can I help with your finances today?
                        </h3>
                      </div>

                      {showSuggestedSettings && (
                        <div className="space-y-3">
                          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                            Suggested Queries
                          </p>
                          <div className="flex flex-wrap gap-2.5">
                            {[
                              "Add an expense of $15 on lunch",
                              "How much did I spend this month?",
                              "Explain my spending habits",
                              "Delete my coffee transaction",
                              "Calculate EMI on loan of $10000",
                              "Search my product guide docs"
                            ].map((promptText, i) => (
                              <button
                                key={i}
                                onClick={() => {
                                  setInputValue(promptText);
                                  sendMessage(promptText);
                                }}
                                className="px-4 py-2 text-xs bg-slate-50 hover:bg-brand-50 dark:bg-zinc-900 dark:hover:bg-brand-950/20 text-slate-600 hover:text-brand-600 dark:text-zinc-300 dark:hover:text-brand-400 border border-slate-200 dark:border-zinc-800 rounded-2xl transition-all font-semibold active:scale-[0.98] text-left"
                              >
                                {promptText}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </motion.div>
                  </div>
                ) : (
                  /* Message thread list */
                  messages.map((m) => {
                    const isUser = m.role === "user";
                    return (
                      <div
                        key={m.id}
                        className={cn(
                          "flex gap-3 text-left w-full",
                          isUser ? "justify-end" : "justify-start"
                        )}
                      >
                        {!isUser && (
                          <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-zinc-800 flex items-center justify-center text-slate-500 dark:text-zinc-400 shrink-0">
                            <Sparkles size={16} className="text-brand-500" />
                          </div>
                        )}

                        <div className="max-w-[85%] space-y-1.5">
                          {/* Message bubble */}
                          <div
                            className={cn(
                              "px-4 py-3 rounded-2xl text-sm leading-relaxed relative",
                              isUser
                                ? "bg-brand-500 text-white rounded-tr-none font-medium shadow-sm shadow-brand-500/10"
                                : "bg-slate-50 dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800/80 rounded-tl-none text-slate-800 dark:text-zinc-200"
                            )}
                          >
                            {/* Rich Cards presentation based on intents/status */}
                            {m.status === "AWAITING_CONFIRMATION" && m.payload ? (
                              <div className="space-y-4">
                                <div className="text-slate-700 dark:text-zinc-300 font-medium">
                                  {markdownRendering ? <MarkdownRenderer content={m.content} /> : m.content}
                                </div>
                                
                                {/* Transaction Delete Confirmation Card */}
                                <div className="p-4 bg-rose-50 dark:bg-rose-950/15 border border-rose-100 dark:border-rose-950/30 rounded-xl space-y-3">
                                  <div className="flex items-center justify-between">
                                    <span className="text-xs font-bold text-rose-500 uppercase tracking-wider">
                                      Confirm Deletion
                                    </span>
                                    <AlertCircle size={16} className="text-rose-500" />
                                  </div>
                                  <div className="space-y-1 text-slate-800 dark:text-zinc-300">
                                    <div className="text-lg font-black text-rose-600 dark:text-rose-400">
                                      -${m.payload.transaction?.amount?.toFixed(2)}
                                    </div>
                                    <div className="text-xs font-medium">
                                      Note: <span className="font-bold">{m.payload.transaction?.note || "N/A"}</span>
                                    </div>
                                    <div className="text-[10px] text-slate-400">
                                      Date: {m.payload.transaction?.date}
                                    </div>
                                  </div>
                                  
                                  <div className="flex gap-2 pt-2">
                                    <button
                                      onClick={() => {
                                        // Revert/Cancel Confirmation block
                                        setMessages(prev => prev.filter(msg => msg.id !== m.id));
                                      }}
                                      className="flex-1 py-2 text-xs bg-white dark:bg-zinc-900 hover:bg-slate-100 text-slate-600 dark:text-zinc-400 font-bold border border-slate-200 dark:border-zinc-800 rounded-lg transition-colors cursor-pointer"
                                    >
                                      Cancel
                                    </button>
                                    <button
                                      onClick={() => confirmDeleteTransaction(m.payload.transactionId, m.id)}
                                      className="flex-1 py-2 text-xs bg-rose-500 hover:bg-rose-600 text-white font-bold rounded-lg transition-colors cursor-pointer"
                                    >
                                      Confirm Delete
                                    </button>
                                  </div>
                                </div>
                              </div>
                            ) : m.queryFacts?.targetMetrics && !m.isStreaming ? (
                              /* Rich Financial query details card */
                              <div className="space-y-3">
                                <div className="font-medium text-slate-800 dark:text-zinc-200 leading-relaxed">
                                  {markdownRendering ? <MarkdownRenderer content={m.content} /> : m.content}
                                </div>
                                
                                {/* Metrics visual cards container */}
                                <div className="grid grid-cols-2 gap-2 mt-2">
                                  {m.queryFacts.targetMetrics.totalSpending !== undefined && (
                                    <div className="p-3 bg-white dark:bg-zinc-800 border border-slate-100 dark:border-zinc-700/50 rounded-xl">
                                      <div className="text-[10px] uppercase font-bold text-slate-400">Total Spending</div>
                                      <div className="text-sm font-black text-rose-500 mt-0.5">
                                        ${m.queryFacts.targetMetrics.totalSpending.toFixed(2)}
                                      </div>
                                    </div>
                                  )}
                                  {m.queryFacts.targetMetrics.totalIncome !== undefined && (
                                    <div className="p-3 bg-white dark:bg-zinc-800 border border-slate-100 dark:border-zinc-700/50 rounded-xl">
                                      <div className="text-[10px] uppercase font-bold text-slate-400">Total Income</div>
                                      <div className="text-sm font-black text-emerald-500 mt-0.5">
                                        ${m.queryFacts.targetMetrics.totalIncome.toFixed(2)}
                                      </div>
                                    </div>
                                  )}
                                </div>

                                {/* Category breakdown card if parsed */}
                                {m.queryFacts.targetMetrics.categorySpending && Object.keys(m.queryFacts.targetMetrics.categorySpending).length > 0 && (
                                  <div className="p-3 bg-white dark:bg-zinc-800 border border-slate-100 dark:border-zinc-700/50 rounded-xl space-y-2">
                                    <div className="text-[10px] uppercase font-bold text-slate-400">Category Breakdown</div>
                                    <div className="space-y-1.5">
                                      {Object.entries(m.queryFacts.targetMetrics.categorySpending).map(([catName, amt]: any) => (
                                        <div key={catName} className="flex justify-between items-center text-xs">
                                          <span className="font-semibold text-slate-600 dark:text-zinc-300">{catName}</span>
                                          <span className="font-bold text-slate-800 dark:text-zinc-100">${parseFloat(amt).toFixed(2)}</span>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            ) : (
                              /* Standard Markdown response */
                              <div className="font-medium">
                                {markdownRendering ? <MarkdownRenderer content={m.content} /> : m.content}
                              </div>
                            )}
                          </div>

                          {/* Message Footer Actions */}
                          <div className="flex items-center justify-between text-[10px] text-slate-400 px-1">
                            <span>{m.timestamp}</span>
                            {!isUser && !m.isStreaming && (
                              <div className="flex items-center gap-2.5 opacity-60 hover:opacity-100 transition-opacity">
                                <button
                                  onClick={() => handleCopy(m.content, m.id)}
                                  className="hover:text-slate-600 dark:hover:text-zinc-200"
                                  title="Copy text"
                                >
                                  {copiedMessageId === m.id ? "Copied!" : <Copy size={11} />}
                                </button>
                                <button
                                  onClick={() => handleFeedback(m.id, "up")}
                                  className={cn("hover:text-emerald-500", feedbackGiven[m.id] === "up" && "text-emerald-500")}
                                >
                                  <ThumbsUp size={11} />
                                </button>
                                <button
                                  onClick={() => handleFeedback(m.id, "down")}
                                  className={cn("hover:text-rose-500", feedbackGiven[m.id] === "down" && "text-rose-500")}
                                >
                                  <ThumbsDown size={11} />
                                </button>
                              </div>
                            )}
                          </div>

                          {/* Follow-up question chips */}
                          {!isUser && !m.isStreaming && m.followUps && m.followUps.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-2">
                              {m.followUps.map((fu, idx) => (
                                <button
                                  key={idx}
                                  onClick={() => {
                                    setInputValue(fu);
                                    sendMessage(fu);
                                  }}
                                  className="px-3 py-1.5 text-[11px] font-bold bg-brand-50/50 hover:bg-brand-100/70 dark:bg-brand-950/15 dark:hover:bg-brand-950/30 text-brand-600 dark:text-brand-400 border border-brand-500/10 rounded-xl transition-all cursor-pointer flex items-center gap-1"
                                >
                                  {fu}
                                  <ArrowRight size={10} />
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}

                {/* Thinking indicator state */}
                {isThinking && (
                  <div className="flex gap-3 text-left w-full justify-start animate-pulse">
                    <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-zinc-800 flex items-center justify-center shrink-0">
                      <Sparkles size={16} className="text-brand-500 animate-spin" />
                    </div>
                    <div className="max-w-[85%] space-y-1">
                      <div className="px-4 py-3 bg-slate-50 dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800/80 rounded-2xl rounded-tl-none flex items-center gap-3">
                        <div className="flex space-x-1.5">
                          <div className="w-2.5 h-2.5 bg-brand-500 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                          <div className="w-2.5 h-2.5 bg-brand-500 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                          <div className="w-2.5 h-2.5 bg-brand-500 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                        </div>
                        <span className="text-xs font-semibold text-slate-500 dark:text-zinc-400">{thinkingMessage}</span>
                      </div>
                    </div>
                  </div>
                )}
                
                {/* Anchor ref for scroll snapping */}
                <div ref={messagesEndRef} />
              </div>

              {/* Input Composer section */}
              <div className="p-4 border-t border-slate-100 dark:border-zinc-900 bg-white dark:bg-zinc-950">
                <div className="relative flex items-end gap-2 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-1.5 focus-within:border-brand-500 dark:focus-within:border-brand-500 transition-colors">
                  

                  <textarea
                    ref={textareaRef}
                    rows={1}
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        sendMessage(inputValue);
                      }
                    }}
                    placeholder="Ask anything about your finances..."
                    className="flex-1 resize-none bg-transparent py-2 px-1 text-sm text-slate-800 dark:text-zinc-200 outline-none placeholder-slate-400 max-h-[120px]"
                  />

                  {/* Send Action Trigger */}
                  <motion.button
                    whileHover={inputValue.trim() && !isThinking ? { scale: 1.1, translateY: -1 } : {}}
                    whileTap={inputValue.trim() && !isThinking ? { scale: 0.9, translateY: 1 } : {}}
                    transition={{ type: "spring", stiffness: 400, damping: 15 }}
                    onClick={() => sendMessage(inputValue)}
                    disabled={!inputValue.trim() || isThinking}
                    className={cn(
                      "w-8 h-8 rounded-full flex items-center justify-center shrink-0 select-none cursor-pointer border border-transparent transition-colors duration-300",
                      inputValue.trim() && !isThinking
                        ? "bg-brand-500 hover:bg-brand-600 text-white shadow-md shadow-brand-500/25"
                        : "text-slate-350 dark:text-zinc-650 bg-slate-100 dark:bg-zinc-800 cursor-not-allowed"
                    )}
                  >
                    <ArrowUp size={16} />
                  </motion.button>
                </div>
                <div className="text-[10px] text-center text-slate-400 mt-2">
                  Press Enter to send. Shift+Enter for newline.
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
