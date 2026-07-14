import React, { useState, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  Search,
  Plus,
  Pin,
  PinOff,
  Edit2,
  Trash2,
  Check,
  X,
  Send,
  Paperclip,
  Copy,
  ThumbsUp,
  ThumbsDown,
  AlertCircle,
  Menu,
  ChevronRight,
  ArrowRight,
  TrendingUp,
  CreditCard,
  Target
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useData } from "../context/DataContext";
import { useHousehold } from "../context/HouseholdContext";
import { useAiSettings } from "../hooks/useAiSettings";
import { useToast } from "../context/ToastContext";
import { cn } from "../utils";
import { MarkdownRenderer } from "../components/ai/MarkdownRenderer";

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

const AskBudgeity: React.FC = () => {
  const { user } = useAuth();
  const location = useLocation();
  const { wallets, categories, budgets, goals, transactions, defaultWalletId } = useData();
  const { activeWorkspace } = useHousehold();
  const { success, error: toastError } = useToast();
  const {
    enableAi,
    suggestedPrompts: showSuggestedSettings,
    markdownRendering,
    aiAnimations,
    autoScroll,
  } = useAiSettings();

  // Conversations Lists
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSidebarOpen, setIsSidebarOpen] = useState(true); // Mobile Collapsible

  // Chat Area States
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [thinkingMessage, setThinkingMessage] = useState("Analyzing...");

  // Editing state for conversation titles
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitleValue, setEditTitleValue] = useState("");

  // Feedback Action logs
  const [feedbackGiven, setFeedbackGiven] = useState<Record<string, "up" | "down" | null>>({});
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);

  // Refs for scrolling and input resizing
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const thinkingStatuses = [
    "Analyzing your finances...",
    "Reviewing your transactions...",
    "Preparing response...",
    "Calculating...",
    "Structuring financial facts..."
  ];

  // Load conversations from local storage on mount
  const loadThreads = () => {
    try {
      const saved = localStorage.getItem("budgeity_chat_conversations");
      if (saved) {
        const parsed: Conversation[] = JSON.parse(saved);
        setConversations(parsed);
        if (parsed.length > 0 && !activeConversationId) {
          // Default to latest updated thread
          const sorted = [...parsed].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
          setActiveConversationId(sorted[0].id);
          setMessages(sorted[0].messages);
        }
      }
    } catch (e) {
      console.error("Failed to load threads:", e);
    }
  };

  useEffect(() => {
    loadThreads();

    const handleUpdate = () => {
      loadThreads();
    };
    window.addEventListener("budgeity_conversations_updated", handleUpdate);
    window.addEventListener("budgeity_conversations_cleared", () => {
      setConversations([]);
      setMessages([]);
      setActiveConversationId(null);
    });

    return () => {
      window.removeEventListener("budgeity_conversations_updated", handleUpdate);
    };
  }, []);

  // Set messages whenever active conversation changes
  useEffect(() => {
    if (activeConversationId) {
      const active = conversations.find(c => c.id === activeConversationId);
      if (active) {
        setMessages(active.messages);
      }
    } else {
      setMessages([]);
    }
  }, [activeConversationId, conversations]);

  // Auto-scroll when messages or thinking changes
  useEffect(() => {
    if (autoScroll && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: aiAnimations ? "smooth" : "auto" });
    }
  }, [messages, isThinking, autoScroll, aiAnimations]);

  // Adjust textarea height
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 140)}px`;
    }
  }, [inputValue]);

  // Rotator for thinking text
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

  if (!enableAi) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-8 bg-slate-50 dark:bg-zinc-950">
        <AlertCircle size={40} className="text-slate-400 mb-4" />
        <h3 className="text-xl font-bold text-slate-800 dark:text-zinc-200">AI Assistant is Disabled</h3>
        <p className="text-sm text-slate-500 max-w-sm mt-2">
          You can enable the AI assistant anytime by heading to your settings page.
        </p>
      </div>
    );
  }

  // Get user name
  const userName = user?.displayName?.split(" ")[0] || "there";

  // Search and Sort Thread Calculation
  const filteredConversations = conversations
    .filter(c => c.title.toLowerCase().includes(searchQuery.toLowerCase()))
    .sort((a, b) => {
      // Pinned items stay at the top
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;
      // Secondary: sort by latest updated time
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });

  // Action: Create New Conversation Thread
  const startNewChat = () => {
    setActiveConversationId(null);
    setMessages([]);
    setInputValue("");
    if (window.innerWidth < 1024) {
      setIsSidebarOpen(false); // Collapses sidebar on mobile
    }
  };

  // Helper: Persist updated threads list
  const saveAllThreads = (updatedThreads: Conversation[]) => {
    localStorage.setItem("budgeity_chat_conversations", JSON.stringify(updatedThreads));
    setConversations(updatedThreads);
    // Notify Floating FAB instance
    window.dispatchEvent(new Event("budgeity_conversations_updated"));
  };

  // Action: Pin/Unpin Conversation Thread
  const togglePinConversation = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = conversations.map(c => c.id === id ? { ...c, pinned: !c.pinned } : c);
    saveAllThreads(updated);
    success(conversations.find(c => c.id === id)?.pinned ? "Thread unpinned" : "Thread pinned to top");
  };

  // Action: Delete Conversation Thread
  const deleteConversation = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = conversations.filter(c => c.id !== id);
    saveAllThreads(updated);
    if (activeConversationId === id) {
      if (updated.length > 0) {
        setActiveConversationId(updated[0].id);
      } else {
        setActiveConversationId(null);
        setMessages([]);
      }
    }
    success("Conversation deleted.");
  };

  // Action: Rename Conversation Title
  const saveRename = (id: string) => {
    if (!editTitleValue.trim()) return;
    const updated = conversations.map(c => c.id === id ? { ...c, title: editTitleValue.trim() } : c);
    saveAllThreads(updated);
    setEditingId(null);
    success("Conversation renamed successfully.");
  };

  // Streaming Text Animator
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
        setMessages(prev => {
          const final = prev.map(m =>
            m.id === responseId
              ? { ...m, isStreaming: false, ...finalMessageObj }
              : m
          );
          // Sync thread to history
          syncActiveThreadToHistory(final);
          return final;
        });
      }
    }, 40);
  };

  // Synchronizes the current active messages state back into local storage threads
  const syncActiveThreadToHistory = (updatedMessages: Message[]) => {
    try {
      const saved = localStorage.getItem("budgeity_chat_conversations");
      let threads: Conversation[] = saved ? JSON.parse(saved) : [];
      let currentId = activeConversationId;

      if (!currentId) {
        currentId = crypto.randomUUID();
        setActiveConversationId(currentId);
      }

      const existingIndex = threads.findIndex(t => t.id === currentId);
      const firstUserMsg = updatedMessages.find(m => m.role === "user")?.content || "AI Conversation";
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
      setConversations(threads);
      // Notify other instances
      window.dispatchEvent(new Event("budgeity_conversations_updated"));
    } catch (e) {
      console.error(e);
    }
  };

  // Send Message workflow call
  const sendMessage = async (text: string) => {
    if (!text.trim()) return;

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

    const options = {
      currentScreen: location.pathname,
      screenContext: "user is inside the main workspace AI chat page",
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

      if (!res.ok) throw new Error(`Server returned code ${res.status}`);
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

      // Resolve follow-up prompts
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

      streamResponse(aiResponseId, data.tldr, finalMessageObj);

    } catch (err: any) {
      console.error("[Workspace Chat Error]:", err.message);
      setIsThinking(false);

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
      syncActiveThreadToHistory(finalMessages);
    }
  };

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

  // Confirm delete handler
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
        syncActiveThreadToHistory(next);
        return next;
      });

      success("Transaction deleted.");
    } catch (e: any) {
      console.error(e);
      setIsThinking(false);
      setMessages(prev => {
        const next = prev.map(m => {
          if (m.id === msgId) {
            return {
              ...m,
              status: "ERROR" as const,
              content: "Failed to confirm deletion. Please try again."
            };
          }
          return m;
        });
        syncActiveThreadToHistory(next);
        return next;
      });
      toastError("Failed to delete transaction.");
    }
  };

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
    <div className="flex h-[calc(100vh-100px)] border border-slate-200 dark:border-zinc-800/80 rounded-3xl overflow-hidden bg-white dark:bg-zinc-950 shadow-sm relative text-left">
      {/* 1. Left Sidebar: Conversation History */}
      <AnimatePresence initial={false}>
        {isSidebarOpen && (
          <motion.div
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 260, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ type: "spring", stiffness: 220, damping: 26 }}
            className="h-full border-r border-slate-200 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-900/20 flex flex-col shrink-0 overflow-hidden relative"
          >
            {/* Sidebar Header */}
            <div className="flex items-center justify-between px-4 pt-4 pb-2">
              <span className="text-[11px] font-black uppercase tracking-widest text-slate-400">Discussions</span>
              <button
                onClick={() => setIsSidebarOpen(false)}
                className="p-1.5 hover:bg-slate-200 dark:hover:bg-zinc-800 rounded-lg transition-colors text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200"
                title="Collapse sidebar"
              >
                <ChevronRight size={14} />
              </button>
            </div>

            {/* New Chat Button */}
            <div className="px-3 pb-2 space-y-2">
              <button
                onClick={startNewChat}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-brand-500 hover:bg-brand-600 active:scale-95 text-white rounded-2xl text-xs font-bold transition-all shadow-sm shadow-brand-500/10 cursor-pointer"
              >
                <Plus size={15} /> New Discussion
              </button>

              <div className="relative flex items-center bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl px-3 py-1.5 focus-within:border-brand-500 transition-colors">
                <Search size={13} className="text-slate-400 mr-2 shrink-0" />
                <input
                  type="text"
                  placeholder="Search discussions..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-transparent text-xs text-slate-800 dark:text-zinc-200 outline-none w-full placeholder-slate-400"
                />
              </div>
            </div>

            {/* Thread list */}
            <div className="flex-1 overflow-y-auto px-3 pb-4 space-y-0.5">
              {filteredConversations.length === 0 ? (
                <div className="text-center text-xs text-slate-400 py-8">
                  No conversations found.
                </div>
              ) : (
                filteredConversations.map((c) => {
                  const isActive = c.id === activeConversationId;
                  const isEditing = c.id === editingId;

                  return (
                    <div
                      key={c.id}
                      onClick={() => {
                        if (!isEditing) {
                          setActiveConversationId(c.id);
                          if (window.innerWidth < 1024) {
                            setIsSidebarOpen(false); // Collapses sidebar on mobile
                          }
                        }
                      }}
                      className={cn(
                        "w-full flex items-center justify-between py-2.5 px-3 rounded-xl transition-all cursor-pointer group text-slate-700 dark:text-zinc-300 relative",
                        isActive
                          ? "bg-brand-500/10 dark:bg-brand-500/15 text-brand-600 dark:text-brand-400 font-bold border-l-4 border-brand-500 pl-2 rounded-l-none"
                          : "hover:bg-slate-100 dark:hover:bg-zinc-900/60"
                      )}
                    >
                      {isEditing ? (
                        <div className="flex items-center gap-1.5 w-full pr-2">
                          <input
                            type="text"
                            value={editTitleValue}
                            onChange={(e) => setEditTitleValue(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && saveRename(c.id)}
                            className="bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs px-1.5 py-0.5 rounded outline-none w-full font-normal"
                            autoFocus
                            onClick={(e) => e.stopPropagation()}
                          />
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              saveRename(c.id);
                            }}
                            className="text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 p-0.5 rounded"
                          >
                            <Check size={14} />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingId(null);
                            }}
                            className="text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 p-0.5 rounded"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2.5 overflow-hidden w-full select-none">
                          <Sparkles size={13} className={isActive ? "text-brand-500 animate-pulse" : "text-slate-400"} />
                          <span className="text-[13px] tracking-tight truncate flex-1">
                            {c.title}
                          </span>
                          
                          {/* Thread pins indicator */}
                          {c.pinned && (
                            <Pin size={10} className="text-brand-500 shrink-0 rotate-[45deg]" />
                          )}

                          {/* Quick Actions Panel */}
                          <div className="hidden group-hover:flex items-center gap-1.5 shrink-0 bg-gradient-to-l from-slate-100 dark:from-zinc-900 via-slate-100 pl-4 py-0.5">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                togglePinConversation(c.id, e);
                              }}
                              className="text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 transition-colors"
                              title={c.pinned ? "Unpin thread" : "Pin thread"}
                            >
                              {c.pinned ? <PinOff size={11} /> : <Pin size={11} />}
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingId(c.id);
                                setEditTitleValue(c.title);
                              }}
                              className="text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 transition-colors"
                              title="Rename discussion"
                            >
                              <Edit2 size={11} />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteConversation(c.id, e);
                              }}
                              className="text-slate-400 hover:text-rose-600 transition-colors"
                              title="Delete discussion"
                            >
                              <Trash2 size={11} />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 2. Right Main Chat Workspace */}
      <div className="flex-1 flex flex-col h-full bg-white dark:bg-zinc-950 overflow-hidden relative">

        {/* Top bar: toggle + title when sidebar is collapsed */}
        <div className="flex items-center gap-3 px-6 py-3 border-b border-slate-100 dark:border-zinc-800/80 shrink-0">
          {!isSidebarOpen && (
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="p-1.5 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-lg transition-colors text-slate-400 hover:text-slate-600 dark:hover:text-zinc-300"
              title="Open discussion history"
            >
              <Menu size={16} />
            </button>
          )}
          <div className="flex items-center gap-2 text-slate-500 dark:text-zinc-400">
            <Sparkles size={15} className="text-brand-500" />
            <span className="text-sm font-semibold">Ask Budgeity</span>
          </div>
        </div>

        {/* Scrollable chat messages area */}
        <div className="flex-1 overflow-y-auto px-6 py-6 sm:px-10 space-y-6">
          {messages.length === 0 ? (
            /* Welcome empty state */
            <div className="h-full flex flex-col justify-center max-w-2xl mx-auto py-12 text-left">
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-8"
              >
                <div>
                  <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-brand-600 via-indigo-500 to-purple-500 dark:from-brand-400 dark:to-purple-400">
                    Hello, {userName}.
                  </h1>
                  <h2 className="text-2xl font-bold text-slate-600 dark:text-zinc-300 mt-2">
                    How can I help with your finances today?
                  </h2>
                </div>

                {showSuggestedSettings && (
                  <div className="space-y-4">
                    <p className="text-xs font-black uppercase tracking-widest text-slate-400">
                      Suggested Actions & Scenarios
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {[
                        { title: "Record Transaction", desc: "spent $25 on food from cash wallet", icon: CreditCard },
                        { title: "Review Budgets", desc: "Compare my spending with budgets", icon: TrendingUp },
                        { title: "Goal Tracking", desc: "Check goal progress on car fund", icon: Target },
                        { title: "EMI Calculation", desc: "calculate monthly EMI for $12000 loan at 7%", icon: Sparkles }
                      ].map((item, i) => (
                        <button
                          key={i}
                          onClick={() => {
                            setInputValue(item.desc);
                            sendMessage(item.desc);
                          }}
                          className="p-4 bg-slate-50 hover:bg-brand-50/20 dark:bg-zinc-900 dark:hover:bg-brand-950/15 border border-slate-200 dark:border-zinc-800 rounded-[1.5rem] transition-all hover:border-brand-500/30 text-left active:scale-[0.98] group flex items-start gap-3 cursor-pointer"
                        >
                          <div className="p-2.5 bg-white dark:bg-zinc-800 rounded-xl text-slate-500 group-hover:text-brand-500 transition-colors shrink-0">
                            <item.icon size={16} />
                          </div>
                          <div>
                            <div className="text-sm font-bold text-slate-800 dark:text-zinc-200">{item.title}</div>
                            <div className="text-xs text-slate-500 mt-0.5 line-clamp-1">{item.desc}</div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            </div>
          ) : (
            /* Chat message thread container */
            <div className="max-w-3xl mx-auto space-y-6">
              {messages.map((m) => {
                const isUser = m.role === "user";
                return (
                  <div
                    key={m.id}
                    className={cn(
                      "flex gap-4 text-left w-full",
                      isUser ? "justify-end" : "justify-start"
                    )}
                  >
                    {!isUser && (
                      <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-zinc-900 flex items-center justify-center text-slate-500 dark:text-zinc-400 shrink-0 border border-slate-200/50 dark:border-zinc-800">
                        <Sparkles size={20} className="text-brand-500" />
                      </div>
                    )}

                    <div className="max-w-[80%] space-y-2">
                      <div
                        className={cn(
                          "px-5 py-3.5 rounded-[1.75rem] text-[15px] leading-relaxed relative border",
                          isUser
                            ? "bg-brand-500 text-white rounded-tr-none font-medium border-transparent shadow-sm"
                            : "bg-slate-50 dark:bg-zinc-900 border-slate-100 dark:border-zinc-800/80 rounded-tl-none text-slate-800 dark:text-zinc-200"
                        )}
                      >
                        {m.status === "AWAITING_CONFIRMATION" && m.payload ? (
                          <div className="space-y-4">
                            <div className="font-semibold text-slate-700 dark:text-zinc-300">
                              {markdownRendering ? <MarkdownRenderer content={m.content} /> : m.content}
                            </div>
                            <div className="p-4 bg-rose-50 dark:bg-rose-950/15 border border-rose-100 dark:border-rose-950/30 rounded-2xl space-y-3">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-rose-500 uppercase tracking-widest">
                                  Confirm Delete Transaction
                                </span>
                                <AlertCircle size={18} className="text-rose-500" />
                              </div>
                              <div className="space-y-1.5 text-slate-800 dark:text-zinc-300">
                                <div className="text-2xl font-black text-rose-600 dark:text-rose-400">
                                  -${m.payload.transaction?.amount?.toFixed(2)}
                                </div>
                                <div className="text-xs font-medium">
                                  Note: <span className="font-bold">{m.payload.transaction?.note || "N/A"}</span>
                                </div>
                                <div className="text-[10px] text-slate-400">
                                  Date: {m.payload.transaction?.date}
                                </div>
                              </div>
                              <div className="flex gap-3 pt-2">
                                <button
                                  onClick={() => setMessages(prev => prev.filter(msg => msg.id !== m.id))}
                                  className="flex-1 py-2 text-xs bg-white dark:bg-zinc-900 hover:bg-slate-100 text-slate-600 dark:text-zinc-400 font-bold border border-slate-200 dark:border-zinc-800 rounded-xl transition-colors cursor-pointer"
                                >
                                  Cancel
                                </button>
                                <button
                                  onClick={() => confirmDeleteTransaction(m.payload.transactionId, m.id)}
                                  className="flex-1 py-2 text-xs bg-rose-500 hover:bg-rose-600 text-white font-bold rounded-xl transition-colors cursor-pointer"
                                >
                                  Confirm Delete
                                </button>
                              </div>
                            </div>
                          </div>
                        ) : m.queryFacts?.targetMetrics && !m.isStreaming ? (
                          <div className="space-y-3">
                            <div className="font-medium text-slate-800 dark:text-zinc-200">
                              {markdownRendering ? <MarkdownRenderer content={m.content} /> : m.content}
                            </div>
                            <div className="grid grid-cols-2 gap-3 mt-2">
                              {m.queryFacts.targetMetrics.totalSpending !== undefined && (
                                <div className="p-4 bg-white dark:bg-zinc-800 border border-slate-100 dark:border-zinc-700/50 rounded-2xl shadow-sm">
                                  <div className="text-[10px] uppercase font-bold text-slate-400">Total Spending</div>
                                  <div className="text-base font-black text-rose-500 mt-0.5">
                                    ${m.queryFacts.targetMetrics.totalSpending.toFixed(2)}
                                  </div>
                                </div>
                              )}
                              {m.queryFacts.targetMetrics.totalIncome !== undefined && (
                                <div className="p-4 bg-white dark:bg-zinc-800 border border-slate-100 dark:border-zinc-700/50 rounded-2xl shadow-sm">
                                  <div className="text-[10px] uppercase font-bold text-slate-400">Total Income</div>
                                  <div className="text-base font-black text-emerald-500 mt-0.5">
                                    ${m.queryFacts.targetMetrics.totalIncome.toFixed(2)}
                                  </div>
                                </div>
                              )}
                            </div>

                            {m.queryFacts.targetMetrics.categorySpending && Object.keys(m.queryFacts.targetMetrics.categorySpending).length > 0 && (
                              <div className="p-4 bg-white dark:bg-zinc-800 border border-slate-100 dark:border-zinc-700/50 rounded-2xl shadow-sm space-y-2.5">
                                <div className="text-[10px] uppercase font-bold text-slate-400">Category Breakdown</div>
                                <div className="space-y-2">
                                  {Object.entries(m.queryFacts.targetMetrics.categorySpending).map(([catName, amt]: any) => (
                                    <div key={catName} className="flex justify-between items-center text-sm">
                                      <span className="font-semibold text-slate-600 dark:text-zinc-300">{catName}</span>
                                      <span className="font-bold text-slate-800 dark:text-zinc-100">${parseFloat(amt).toFixed(2)}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="font-medium">
                            {markdownRendering ? <MarkdownRenderer content={m.content} /> : m.content}
                          </div>
                        )}
                      </div>

                      {/* Footer Actions */}
                      <div className="flex items-center justify-between text-[11px] text-slate-400 px-2">
                        <span>{m.timestamp}</span>
                        {!isUser && !m.isStreaming && (
                          <div className="flex items-center gap-3 opacity-60 hover:opacity-100 transition-opacity">
                            <button
                              onClick={() => handleCopy(m.content, m.id)}
                              className="hover:text-slate-600 dark:hover:text-zinc-200"
                              title="Copy text"
                            >
                              {copiedMessageId === m.id ? "Copied!" : <Copy size={12} />}
                            </button>
                            <button
                              onClick={() => handleFeedback(m.id, "up")}
                              className={cn("hover:text-emerald-500", feedbackGiven[m.id] === "up" && "text-emerald-500")}
                            >
                              <ThumbsUp size={12} />
                            </button>
                            <button
                              onClick={() => handleFeedback(m.id, "down")}
                              className={cn("hover:text-rose-500", feedbackGiven[m.id] === "down" && "text-rose-500")}
                            >
                              <ThumbsDown size={12} />
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Contextual Follow-up Chips */}
                      {!isUser && !m.isStreaming && m.followUps && m.followUps.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-2">
                          {m.followUps.map((fu, idx) => (
                            <button
                              key={idx}
                              onClick={() => {
                                setInputValue(fu);
                                sendMessage(fu);
                              }}
                              className="px-4 py-2 text-xs font-bold bg-brand-50/50 hover:bg-brand-100/70 dark:bg-brand-950/10 dark:hover:bg-brand-950/30 text-brand-600 dark:text-brand-400 border border-brand-500/10 rounded-2xl transition-all cursor-pointer flex items-center gap-1.5"
                            >
                              {fu}
                              <ArrowRight size={12} />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Thinking Status Indicator */}
          {isThinking && (
            <div className="max-w-3xl mx-auto flex gap-4 text-left w-full justify-start animate-pulse">
              <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-zinc-900 flex items-center justify-center shrink-0 border border-slate-200/50 dark:border-zinc-800">
                <Sparkles size={20} className="text-brand-500 animate-spin" />
              </div>
              <div className="max-w-[80%] space-y-1">
                <div className="px-5 py-3.5 bg-slate-50 dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800/80 rounded-[1.75rem] rounded-tl-none flex items-center gap-3">
                  <div className="flex space-x-1.5">
                    <div className="w-2.5 h-2.5 bg-brand-500 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                    <div className="w-2.5 h-2.5 bg-brand-500 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                    <div className="w-2.5 h-2.5 bg-brand-500 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                  </div>
                  <span className="text-sm font-semibold text-slate-500 dark:text-zinc-400">{thinkingMessage}</span>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input area composer */}
        <div className="p-6 border-t border-slate-100 dark:border-zinc-900 bg-white dark:bg-zinc-950">
          <div className="max-w-3xl mx-auto">
            <div className="relative flex items-end gap-2 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-3xl p-2 focus-within:border-brand-500 dark:focus-within:border-brand-500 transition-colors shadow-sm">
              <button
                className="p-3 hover:bg-slate-200/50 dark:hover:bg-zinc-800 text-slate-400 dark:text-zinc-500 rounded-2xl transition-all shrink-0 cursor-not-allowed"
                title="Upload receipt (Future)"
              >
                <Paperclip size={20} />
              </button>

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
                className="flex-1 resize-none bg-transparent py-2.5 px-1.5 text-sm text-slate-800 dark:text-zinc-200 outline-none placeholder-slate-400 max-h-[140px]"
              />

              <button
                onClick={() => sendMessage(inputValue)}
                disabled={!inputValue.trim() || isThinking}
                className={cn(
                  "p-3 rounded-2xl flex items-center justify-center transition-all shrink-0 select-none cursor-pointer",
                  inputValue.trim() && !isThinking
                    ? "bg-brand-500 hover:bg-brand-600 text-white shadow-sm"
                    : "text-slate-300 dark:text-zinc-700 bg-transparent cursor-not-allowed"
                )}
              >
                <Send size={18} />
              </button>
            </div>
            <div className="text-[11px] text-center text-slate-400 mt-2">
              Press Enter to send. Shift+Enter for newline.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AskBudgeity;
