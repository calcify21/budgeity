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
  ArrowUp,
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
  Target,
  User,
  Download
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useData } from "../context/DataContext";
import { useHousehold } from "../context/HouseholdContext";
import { useAiSettings } from "../hooks/useAiSettings";
import { useAvatar } from "../hooks/useAvatar";
import { useToast } from "../context/ToastContext";
import { cn } from "../utils";
import { exportChatToTxt } from "../utils/exportChat";
import { MarkdownRenderer } from "../components/ai/MarkdownRenderer";
import UserAvatar from "../components/ui/UserAvatar";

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
  const { avatarBase64 } = useAvatar();
  const location = useLocation();
  const { wallets, categories, budgets, goals, transactions, defaultWalletId, shoppingList } = useData();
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

  // Editing state for user messages in the chat stream
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editingMessageText, setEditingMessageText] = useState("");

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
      transactions: transactions || [],
      shoppingList: shoppingList || []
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

  const handleEditMessage = async (msgId: string, newText: string) => {
    if (!newText.trim()) return;

    const index = messages.findIndex(m => m.id === msgId);
    if (index === -1) return;

    const priorMessages = messages.slice(0, index);

    const updatedUserMessage: Message = {
      ...messages[index],
      content: newText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    const nextMessages = [...priorMessages, updatedUserMessage];
    setMessages(nextMessages);
    setEditingMessageId(null);
    setEditingMessageText("");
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
      transactions: transactions || [],
      shoppingList: shoppingList || []
    };

    const options = {
      currentScreen: location.pathname,
      screenContext: "user is inside the main workspace AI chat page",
      writeToFirestore: true,
      authorizeWrite: true,
      history: priorMessages.map(m => ({ role: m.role, content: m.content }))
    };

    try {
      const res = await fetch(`${BACKEND_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: newText,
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
        content: "I ran into a temporary network error or rate limit. Please review your connection and try again.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        status: "ERROR",
        payload: { errorMsg: err.message, retryPrompt: newText }
      };

      const finalMessages = [...nextMessages, errorMessage];
      setMessages(finalMessages);
      syncActiveThreadToHistory(finalMessages);
    }
  };

  const handleFeedback = (msgId: string, type: "up" | "down") => {
    setFeedbackGiven(prev => ({
      ...prev,
      [msgId]: prev[msgId] === type ? null : type
    }));
  };

  return (
    <div className="flex flex-col h-[calc(100vh-100px)] border border-slate-200/80 dark:border-zinc-800/80 rounded-[2.5rem] overflow-hidden bg-slate-50 dark:bg-zinc-950 shadow-lg relative text-left transition-all duration-300">
      
      {/* 1. Header & Discussions Deck (Horizontal Capsule Row) */}
      <div className="border-b border-slate-200/60 dark:border-zinc-900/60 bg-white/60 dark:bg-zinc-950/40 backdrop-blur-md px-6 py-4 flex flex-col gap-3 shrink-0 z-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-brand-500/10 rounded-xl text-brand-600 dark:text-brand-400">
              <Sparkles size={16} />
            </div>
            <div>
              <h2 className="text-sm font-bold tracking-tight text-slate-800 dark:text-zinc-200">Financial Canvas</h2>
              <p className="text-[10px] text-slate-400 dark:text-zinc-500">Ask Budgeity Co-Pilot</p>
            </div>
          </div>

          {/* Quick Search & Export */}
          <div className="flex items-center gap-2">
            <div className="relative flex items-center bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800/80 rounded-2xl px-4 py-2.5 w-60 sm:w-72 shadow-sm focus-within:shadow-[0_0_15px_rgba(99,102,241,0.15)] focus-within:border-brand-500/60 dark:focus-within:border-brand-400/50 transition-all duration-300">
              <Search size={14} className="text-slate-400 dark:text-zinc-500 mr-2.5 shrink-0" />
              <input
                type="text"
                placeholder="Search conversations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-transparent text-xs text-slate-800 dark:text-zinc-200 outline-none w-full placeholder-slate-400 dark:placeholder-zinc-650"
              />
            </div>

            <button
              type="button"
              disabled={messages.length === 0}
              onClick={() => {
                const activeTitle =
                  conversations.find((c) => c.id === activeConversationId)?.title || "Conversation";
                if (exportChatToTxt(messages, activeTitle)) {
                  success("Chat exported as .txt");
                }
              }}
              title="Export chat as .txt"
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl border border-slate-200 dark:border-zinc-800/80 bg-white dark:bg-zinc-900 text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm shrink-0 cursor-pointer active:scale-95"
            >
              <Download size={14} />
              <span className="hidden sm:inline">Export</span>
            </button>
          </div>
        </div>

        {/* Discussions Carousel */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
          <button
            onClick={startNewChat}
            className="flex items-center gap-1.5 py-1.5 px-3 bg-brand-500 hover:bg-brand-600 text-white rounded-xl text-xs font-semibold shadow-sm transition-all cursor-pointer shrink-0 active:scale-95"
          >
            <Plus size={13} /> New
          </button>

          <div className="h-6 w-[1px] bg-slate-200 dark:bg-zinc-800 mx-1 shrink-0" />

          <div className="flex items-center gap-2 overflow-x-auto">
            {filteredConversations.map((c) => {
              const isActive = c.id === activeConversationId;
              const isEditing = c.id === editingId;

              return (
                <div
                  key={c.id}
                  onClick={() => {
                    if (!isEditing) {
                      setActiveConversationId(c.id);
                    }
                  }}
                  className={cn(
                    "flex items-center gap-2 px-3.5 py-1.5 rounded-xl border text-xs cursor-pointer transition-all select-none shrink-0 group relative",
                    isActive
                      ? "bg-brand-500/10 dark:bg-brand-500/15 border-brand-500/30 text-brand-600 dark:text-brand-400 font-bold"
                      : "bg-white dark:bg-zinc-900 border-slate-200/80 dark:border-zinc-800/80 text-slate-600 dark:text-zinc-400 hover:bg-slate-50 dark:hover:bg-zinc-900/60 hover:text-slate-800 dark:hover:text-zinc-200"
                  )}
                >
                  {isEditing ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={editTitleValue}
                        onChange={(e) => setEditTitleValue(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && saveRename(c.id)}
                        className="bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-[11px] px-1.5 py-0.5 rounded outline-none w-28 text-slate-800 dark:text-zinc-100"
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
                        <Check size={12} />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingId(null);
                        }}
                        className="text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 p-0.5 rounded"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ) : (
                    <>
                      {c.pinned && <Pin size={9} className="text-brand-500 rotate-[45deg]" />}
                      <span className="max-w-[120px] truncate">{c.title}</span>
                      
                      {/* Hover Actions Menu */}
                      <div className="hidden group-hover:flex items-center gap-1.5 ml-1 border-l border-slate-200 dark:border-zinc-800 pl-1.5 transition-all">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            togglePinConversation(c.id, e);
                          }}
                          className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 p-0.5"
                          title="Pin/Unpin"
                        >
                          {c.pinned ? <PinOff size={10} /> : <Pin size={10} />}
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingId(c.id);
                            setEditTitleValue(c.title);
                          }}
                          className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 p-0.5"
                          title="Rename"
                        >
                          <Edit2 size={10} />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteConversation(c.id, e);
                          }}
                          className="text-slate-400 hover:text-rose-500 p-0.5"
                          title="Delete"
                        >
                          <Trash2 size={10} />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 2. Main Canvas Grid (Full Width Message Stream) */}
      <div className="flex-1 overflow-y-auto px-6 py-8 sm:px-12 bg-white dark:bg-zinc-950/20">
        <div className="max-w-3xl mx-auto space-y-8">
          {messages.length === 0 ? (
            /* Welcome state */
            <div className="h-full flex flex-col justify-center max-w-2xl mx-auto py-12 text-left">
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-8"
              >
                <div>
                  <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-slate-800 dark:text-zinc-100">
                    Hello, <span className="text-brand-600 dark:text-brand-400">{userName}.</span>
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
                          className="p-4 bg-slate-50 hover:bg-brand-50/20 dark:bg-zinc-900 dark:hover:bg-brand-950/15 border border-slate-200/80 dark:border-zinc-800/80 rounded-[1.5rem] transition-all hover:border-brand-500/30 text-left active:scale-[0.98] group flex items-start gap-3 cursor-pointer"
                        >
                          <div className="p-2.5 bg-white dark:bg-zinc-850 rounded-xl text-slate-500 group-hover:text-brand-500 transition-colors shrink-0 shadow-sm border border-slate-100 dark:border-zinc-800">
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
            /* Message Feed styled as journal entries */
            <div className="space-y-6">
              {messages.map((m) => {
                const isUser = m.role === "user";
                return (
                  <div key={m.id} className={cn("flex gap-3.5 items-start", isUser ? "flex-row-reverse" : "flex-row")}>
                    {/* Display Picture (DP) Avatar */}
                    <div className="shrink-0 mt-0.5">
                      {isUser ? (
                        <UserAvatar
                          name={user?.displayName}
                          avatarBase64={avatarBase64}
                          photoURL={user?.photoURL}
                          size={32}
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-brand-500/10 dark:bg-brand-500/25 text-brand-600 dark:text-brand-400 flex items-center justify-center border border-brand-500/20 shadow-sm select-none">
                          <Sparkles size={13} />
                        </div>
                      )}
                    </div>

                    <div
                      className={cn(
                        "transition-all relative group",
                        isUser
                          ? "p-4 rounded-xl border bg-slate-50/70 dark:bg-zinc-900/40 border-slate-200/50 dark:border-zinc-800/30 max-w-[80%]"
                          : "p-6 rounded-2xl border bg-white dark:bg-zinc-900/60 border-slate-200/80 dark:border-zinc-800/80 shadow-sm"
                      )}
                    >
                    {/* Entry Content */}
                    <div className="text-sm text-slate-700 dark:text-zinc-300 leading-relaxed">
                      {isUser && editingMessageId === m.id ? (
                        <div className="space-y-3">
                          <textarea
                            value={editingMessageText}
                            onChange={(e) => setEditingMessageText(e.target.value)}
                            className="w-full p-3 text-xs bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl outline-none focus:border-brand-500 text-slate-800 dark:text-zinc-100"
                            rows={3}
                          />
                          <div className="flex gap-2 justify-end">
                            <button
                              onClick={() => {
                                setEditingMessageId(null);
                                setEditingMessageText("");
                              }}
                              className="px-3 py-1.5 text-xs bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-500 rounded-lg transition-colors cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              onClick={() => handleEditMessage(m.id, editingMessageText)}
                              className="px-3 py-1.5 text-xs bg-brand-500 hover:bg-brand-600 text-white rounded-lg transition-colors cursor-pointer font-bold"
                            >
                              Save & Regenerate
                            </button>
                          </div>
                        </div>
                      ) : m.status === "AWAITING_CONFIRMATION" && m.payload ? (
                        <div className="space-y-4">
                          <div>
                            {markdownRendering ? <MarkdownRenderer content={m.content} /> : m.content}
                          </div>
                          <div className="p-5 bg-rose-500/5 dark:bg-rose-500/10 border border-rose-500/20 dark:border-rose-500/30 rounded-xl space-y-4">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-black text-rose-600 dark:text-rose-400 uppercase tracking-widest">
                                Pending Delete Authorization
                              </span>
                              <AlertCircle size={15} className="text-rose-500" />
                            </div>
                            <div className="space-y-1">
                              <div className="text-2xl font-black text-rose-600 dark:text-rose-400">
                                -${m.payload.transaction?.amount?.toFixed(2)}
                              </div>
                              <div className="text-xs">
                                Note: <span className="font-bold text-slate-800 dark:text-zinc-100">{m.payload.transaction?.note || "N/A"}</span>
                              </div>
                            </div>
                            <div className="flex gap-3 pt-1">
                              <button
                                onClick={() => setMessages(prev => prev.filter(msg => msg.id !== m.id))}
                                className="flex-1 py-2 text-xs bg-white dark:bg-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-700 text-slate-500 dark:text-zinc-400 font-bold border border-slate-200 dark:border-zinc-700 rounded-lg transition-colors cursor-pointer"
                              >
                                Abort
                              </button>
                              <button
                                onClick={() => confirmDeleteTransaction(m.payload.transactionId, m.id)}
                                className="flex-1 py-2 text-xs bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg transition-colors cursor-pointer"
                              >
                                Confirm Delete
                              </button>
                            </div>
                          </div>
                        </div>
                      ) : m.queryFacts?.targetMetrics && !m.isStreaming ? (
                        <div className="space-y-4">
                          <div>
                            {markdownRendering ? <MarkdownRenderer content={m.content} /> : m.content}
                          </div>
                          <div className="grid grid-cols-2 gap-4 mt-2">
                            {m.queryFacts.targetMetrics.totalSpending !== undefined && (
                              <div className="p-4 bg-slate-50 dark:bg-zinc-950 border border-slate-200/50 dark:border-zinc-800/50 rounded-xl">
                                <div className="text-[10px] uppercase font-bold text-slate-400">Total Spending</div>
                                <div className="text-lg font-black text-rose-500 dark:text-rose-400 mt-1">
                                  ${m.queryFacts.targetMetrics.totalSpending.toFixed(2)}
                                </div>
                              </div>
                            )}
                            {m.queryFacts.targetMetrics.totalIncome !== undefined && (
                              <div className="p-4 bg-slate-50 dark:bg-zinc-950 border border-slate-200/50 dark:border-zinc-800/50 rounded-xl">
                                <div className="text-[10px] uppercase font-bold text-slate-400">Total Income</div>
                                <div className="text-lg font-black text-emerald-500 dark:text-emerald-400 mt-1">
                                  ${m.queryFacts.targetMetrics.totalIncome.toFixed(2)}
                                </div>
                              </div>
                            )}
                          </div>

                          {m.queryFacts.targetMetrics.categorySpending && Object.keys(m.queryFacts.targetMetrics.categorySpending).length > 0 && (
                            <div className="p-4 bg-slate-50 dark:bg-zinc-950 border border-slate-200/50 dark:border-zinc-800/50 rounded-xl space-y-3">
                              <div className="text-[10px] uppercase font-bold text-slate-400">Breakdown</div>
                              <div className="space-y-2">
                                {Object.entries(m.queryFacts.targetMetrics.categorySpending).map(([catName, amt]: any) => (
                                  <div key={catName} className="flex justify-between items-center text-xs">
                                    <span className="text-slate-500 dark:text-zinc-400">{catName}</span>
                                    <span className="font-bold text-slate-800 dark:text-zinc-200">${parseFloat(amt).toFixed(2)}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div>
                          {markdownRendering ? <MarkdownRenderer content={m.content} /> : m.content}
                        </div>
                      )}
                    </div>

                    {/* Footer Meta & Actions Row */}
                    <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-slate-100/50 dark:border-zinc-800/40 text-[10px] text-slate-400 select-none">
                      <div className="flex items-center gap-1.5 text-[9px] font-semibold text-slate-400 dark:text-zinc-500 uppercase tracking-wide">
                        {isUser ? (
                          <User size={10} className="text-slate-400 dark:text-zinc-500 mr-0.5" />
                        ) : (
                          <Sparkles size={10} className="text-brand-500/80 mr-0.5" />
                        )}
                        <span>{m.timestamp}</span>
                      </div>
                      
                      {/* Actions */}
                      <div className="flex items-center gap-3 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                        {isUser ? (
                          <>
                            {editingMessageId !== m.id && (
                              <>
                                <button
                                  onClick={() => handleCopy(m.content, m.id)}
                                  className="hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer flex items-center gap-1"
                                  title="Copy Message"
                                >
                                  {copiedMessageId === m.id ? "Copied" : <Copy size={11} />}
                                </button>
                                <button
                                  onClick={() => {
                                    setEditingMessageId(m.id);
                                    setEditingMessageText(m.content);
                                  }}
                                  className="hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer flex items-center gap-1"
                                  title="Edit Message"
                                >
                                  <Edit2 size={11} />
                                </button>
                              </>
                            )}
                          </>
                        ) : (
                          <>
                            {!m.isStreaming && (
                              <>
                                <button
                                  onClick={() => handleCopy(m.content, m.id)}
                                  className="hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer flex items-center gap-1"
                                  title="Copy Response"
                                >
                                  {copiedMessageId === m.id ? "Copied" : <Copy size={11} />}
                                </button>
                                <button
                                  onClick={() => handleFeedback(m.id, "up")}
                                  className={cn("hover:text-emerald-500 cursor-pointer", feedbackGiven[m.id] === "up" && "text-emerald-500")}
                                >
                                  <ThumbsUp size={11} />
                                </button>
                                <button
                                  onClick={() => handleFeedback(m.id, "down")}
                                  className={cn("hover:text-rose-500 cursor-pointer", feedbackGiven[m.id] === "down" && "text-rose-500")}
                                >
                                  <ThumbsDown size={11} />
                                </button>
                              </>
                            )}
                          </>
                        )}
                      </div>
                    </div>

                    {/* Follow-up suggestions */}
                    {!isUser && !m.isStreaming && m.followUps && m.followUps.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-4">
                        {m.followUps.map((fu, idx) => (
                          <button
                            key={idx}
                            onClick={() => {
                              setInputValue(fu);
                              sendMessage(fu);
                            }}
                            className="px-3.5 py-1.5 text-[11px] font-semibold bg-slate-100 hover:bg-brand-500/10 hover:text-brand-600 dark:bg-zinc-900 dark:hover:bg-brand-500/15 text-slate-500 dark:text-zinc-400 rounded-lg transition-all cursor-pointer flex items-center gap-1 active:scale-95 border border-transparent hover:border-brand-500/20"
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
              })}
            </div>
          )}

          {/* Thinking entry block */}
          {isThinking && (
            <div className="p-6 rounded-2xl border bg-white dark:bg-zinc-900/60 border-slate-200/80 dark:border-zinc-800/80 mr-12 shadow-sm animate-pulse flex items-center gap-3">
              <div className="flex space-x-1.5 shrink-0">
                <div className="w-1.5 h-1.5 bg-brand-500 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                <div className="w-1.5 h-1.5 bg-brand-500 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                <div className="w-1.5 h-1.5 bg-brand-500 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
              </div>
              <span className="text-xs text-slate-400 dark:text-zinc-500">{thinkingMessage}</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* 3. Floating Input Composer Deck */}
      <div className="p-6 bg-white dark:bg-zinc-950 shrink-0 border-t border-slate-100 dark:border-zinc-900">
        <div className="max-w-2xl mx-auto relative group">
          {/* Soft ambient glowing aura behind the input on hover/focus */}
          <div className="absolute -inset-1 bg-gradient-to-r from-brand-500 via-indigo-500 to-purple-500 rounded-full blur-xl opacity-0 group-focus-within:opacity-10 group-hover:opacity-5 transition duration-700" />
          
          <div className="relative flex items-center bg-slate-100/50 dark:bg-zinc-900/30 border border-slate-200/80 dark:border-zinc-800/80 rounded-full p-2 pl-5 pr-2 transition-all duration-300 shadow-[0_2px_15px_rgba(0,0,0,0.01)] focus-within:bg-white dark:focus-within:bg-zinc-950 focus-within:border-brand-500/60 dark:focus-within:border-brand-500/60 focus-within:shadow-[0_10px_30px_rgba(99,102,241,0.04)] dark:focus-within:shadow-[0_10px_30px_rgba(0,0,0,0.25)]">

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
              placeholder="Ask Budgeity..."
              className="flex-1 resize-none bg-transparent py-2.5 px-2 text-xs text-slate-800 dark:text-zinc-100 outline-none placeholder-slate-400 dark:placeholder-zinc-500 max-h-[140px] leading-normal"
            />

            <motion.button
              whileHover={inputValue.trim() && !isThinking ? { scale: 1.1 } : {}}
              whileTap={inputValue.trim() && !isThinking ? { scale: 0.9 } : {}}
              transition={{ type: "spring", stiffness: 400, damping: 15 }}
              onClick={() => sendMessage(inputValue)}
              disabled={!inputValue.trim() || isThinking}
              className={cn(
                "w-8 h-8 rounded-full flex items-center justify-center shrink-0 select-none cursor-pointer border border-transparent transition-colors duration-300",
                inputValue.trim() && !isThinking
                  ? "bg-brand-500 hover:bg-brand-600 text-white shadow-md shadow-brand-500/20"
                  : "text-slate-350 dark:text-zinc-650 bg-slate-100 dark:bg-zinc-800 cursor-not-allowed"
              )}
            >
              <ArrowUp size={16} />
            </motion.button>
          </div>
        </div>
        <div className="text-[9px] text-center text-slate-400 dark:text-zinc-500 mt-3">
          Press Enter to send. Shift+Enter for newline.
        </div>
      </div>
    </div>
  );
};

export default AskBudgeity;
