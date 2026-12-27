import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUp, Mic, Slash, Square, Check, X, ListPlus } from "lucide-react";
import { cn } from "../../utils";
import Tooltip from "../Tooltip";

interface SlashCommand {
  cmd: string;
  label: string;
  template: string;
}

const SLASH_COMMANDS: SlashCommand[] = [
  { cmd: "/expense", label: "Log an expense", template: "Add an expense of " },
  { cmd: "/income", label: "Log an income", template: "Add an income of " },
  { cmd: "/transfer", label: "Transfer between wallets", template: "Transfer " },
  {
    cmd: "/summary",
    label: "Monthly spending summary",
    template: "Give me my spending summary for this month with a category breakdown",
  },
  {
    cmd: "/budgets",
    label: "Check budget status",
    template: "How am I doing on my budgets this month?",
  },
  {
    cmd: "/goals",
    label: "Savings goals progress",
    template: "What is my progress on my savings goals?",
  },
  { cmd: "/delete", label: "Find & delete transactions", template: "Delete " },
  { cmd: "/export", label: "Export this chat as .txt", template: "" },
];

function formatTimer(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

interface QueuedMessage {
  id: string;
  text: string;
}

interface AiComposerProps {
  value: string;
  onChange: (v: string) => void;
  onSend: (text: string) => void;
  onStop?: () => void;
  onExport?: () => void;
  isThinking: boolean;
  queuedMessages?: QueuedMessage[];
  onRemoveQueued?: (id: string) => void;
  defaultWalletName?: string;
  currency?: string;
  language?: string;
  compact?: boolean;
  placeholder?: string;
}

export const AiComposer: React.FC<AiComposerProps> = ({
  value,
  onChange,
  onSend,
  onStop,
  onExport,
  isThinking,
  queuedMessages = [],
  onRemoveQueued,
  defaultWalletName,
  currency,
  language = "en",
  compact = false,
  placeholder = "Ask anything about your money… (try /)",
}) => {
  const [showSlash, setShowSlash] = useState(false);
  const [listening, setListening] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState("");
  const baseTextRef = useRef("");
  const finalTranscriptRef = useRef("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
  }, [value, listening]);

  useEffect(() => {
    if (!listening) {
      setElapsed(0);
      return;
    }
    const id = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [listening]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop?.();
    };
  }, []);

  const filteredCommands = value.startsWith("/")
    ? SLASH_COMMANDS.filter((c) => c.cmd.includes(value.toLowerCase().trim()))
    : SLASH_COMMANDS;

  const handleSelectCommand = (c: SlashCommand) => {
    setShowSlash(false);
    if (c.cmd === "/export") {
      onChange("");
      onExport?.();
      return;
    }
    onChange(c.template);
    textareaRef.current?.focus();
  };

  const speechLang =
    language === "hi"
      ? "hi-IN"
      : language === "fr"
        ? "fr-FR"
        : currency === "INR"
          ? "en-IN"
          : "en-US";

  const startVoice = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    baseTextRef.current = value.trim();
    finalTranscriptRef.current = "";
    setLiveTranscript("");

    const recognition = new SpeechRecognition();
    recognition.lang = speechLang;
    recognition.interimResults = true;
    recognition.continuous = true;

    recognition.onresult = (event: any) => {
      let interim = "";
      let finalChunk = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const txt = event.results[i][0]?.transcript || "";
        if (event.results[i].isFinal) finalChunk += txt;
        else interim += txt;
      }
      if (finalChunk) {
        finalTranscriptRef.current = `${finalTranscriptRef.current} ${finalChunk}`.trim();
      }
      const preview = `${finalTranscriptRef.current} ${interim}`.trim();
      setLiveTranscript(preview);
    };

    recognition.onerror = () => {
      setListening(false);
    };
    recognition.onend = () => {
      // Keep UI tidy if browser stops recognition naturally
      setListening(false);
    };

    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  };

  const cancelVoice = () => {
    if (recognitionRef.current) {
      recognitionRef.current.onend = null;
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    setListening(false);
    setLiveTranscript("");
    finalTranscriptRef.current = "";
    onChange(baseTextRef.current);
  };

  const confirmVoice = () => {
    if (recognitionRef.current) {
      recognitionRef.current.onend = null;
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    const spoken = liveTranscript.trim() || finalTranscriptRef.current.trim();
    const combined = [baseTextRef.current, spoken].filter(Boolean).join(" ");
    setListening(false);
    setLiveTranscript("");
    finalTranscriptRef.current = "";
    if (combined) onChange(combined);
    setTimeout(() => textareaRef.current?.focus(), 60);
  };

  const hasSpeechApi =
    typeof window !== "undefined" &&
    Boolean(
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition,
    );

  const slashMenuOpen =
    !listening &&
    (showSlash ||
      (value.startsWith("/") && filteredCommands.length > 0 && !value.includes(" ")));

  return (
    <div className={cn("relative w-full", compact ? "" : "max-w-3xl mx-auto")}>
      {/* Animated Slash Command Popover */}
      <AnimatePresence>
        {slashMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className="absolute bottom-full left-0 right-0 mb-2 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xl border border-slate-200/80 dark:border-zinc-800 rounded-2xl shadow-xl p-1.5 z-20 max-h-60 overflow-y-auto"
          >
            {filteredCommands.map((c) => (
              <button
                key={c.cmd}
                type="button"
                onClick={() => handleSelectCommand(c)}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-left text-xs hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <span className="font-mono font-semibold text-brand-600 dark:text-brand-400">
                  {c.cmd}
                </span>
                <span className="text-slate-500 dark:text-zinc-400">{c.label}</span>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Queued Messages Strip (Antigravity-style) */}
      <AnimatePresence>
        {queuedMessages.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.16 }}
            className="mb-2 space-y-1"
          >
            {queuedMessages.map((q, idx) => (
              <div
                key={q.id}
                className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-slate-100/90 dark:bg-zinc-900/90 border border-slate-200/70 dark:border-zinc-800 text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-brand-500/10 text-brand-600 dark:text-brand-400 text-[10px] font-semibold shrink-0">
                    Queued #{idx + 1}
                  </span>
                  <span className="text-slate-600 dark:text-zinc-300 truncate">
                    {q.text}
                  </span>
                </div>
                {onRemoveQueued && (
                  <Tooltip content="Remove from queue" side="top" className="w-auto h-auto inline-flex shrink-0">
                    <button
                      type="button"
                      onClick={() => onRemoveQueued(q.id)}
                      className="p-0.5 rounded-md text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                    >
                      <X size={13} />
                    </button>
                  </Tooltip>
                )}
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Floating Composer / Animated Voice Listening Box */}
      <motion.div
        layout
        transition={{ type: "spring", stiffness: 360, damping: 32 }}
        className="rounded-3xl bg-white dark:bg-zinc-900/95 border border-slate-200/80 dark:border-zinc-800 shadow-[0_8px_32px_rgba(15,23,42,0.07)] dark:shadow-[0_8px_32px_rgba(0,0,0,0.4)] focus-within:border-slate-300 dark:focus-within:border-zinc-700 overflow-hidden"
      >
        <AnimatePresence mode="wait" initial={false}>
          {listening ? (
            <motion.div
              key="voice-recorder"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="px-3.5 py-3 space-y-2.5"
            >
              {/* Live Transcript Preview */}
              <div className="min-h-[24px] px-1 text-[13.5px] leading-relaxed text-slate-800 dark:text-zinc-100">
                {liveTranscript ? (
                  <span>{liveTranscript}</span>
                ) : (
                  <span className="text-slate-400 dark:text-zinc-500">
                    Go ahead, I&apos;m listening…
                  </span>
                )}
              </div>

              {/* Clean Recorder Bar (inspired by reference image 3) */}
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={cancelVoice}
                  className="px-3.5 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-xs font-medium text-slate-600 dark:text-zinc-300 transition-colors cursor-pointer"
                >
                  Cancel
                </button>

                <div className="flex items-center gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                  <span className="text-xs font-semibold tabular-nums text-slate-700 dark:text-zinc-200">
                    {formatTimer(elapsed)}
                  </span>
                  <div className="flex items-center gap-0.5 h-4">
                    {[0, 1, 2, 3, 4].map((bar) => (
                      <motion.span
                        key={bar}
                        className="w-0.5 rounded-full bg-brand-500"
                        animate={{ height: ["25%", "100%", "35%"] }}
                        transition={{
                          duration: 0.75,
                          repeat: Infinity,
                          delay: bar * 0.12,
                          ease: "easeInOut",
                        }}
                      />
                    ))}
                  </div>
                </div>

                <Tooltip content="Use this text" side="top" className="w-auto h-auto inline-flex">
                  <button
                    type="button"
                    onClick={confirmVoice}
                    className="w-8 h-8 rounded-full bg-brand-500 hover:bg-brand-600 text-white flex items-center justify-center shadow-md shadow-brand-500/25 transition-transform active:scale-95 cursor-pointer"
                  >
                    <Check size={16} strokeWidth={2.5} />
                  </button>
                </Tooltip>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="text-composer"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
            >
              <textarea
                ref={textareaRef}
                rows={1}
                value={value}
                onChange={(e) => {
                  onChange(e.target.value);
                  if (showSlash && !e.target.value.startsWith("/")) {
                    setShowSlash(false);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setShowSlash(false);
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    if (value.trim()) {
                      setShowSlash(false);
                      onSend(value);
                    }
                  }
                }}
                placeholder={
                  isThinking
                    ? "Type to queue your next message…"
                    : placeholder
                }
                className="w-full resize-none bg-transparent px-4 pt-3.5 pb-1.5 text-[13.5px] leading-relaxed text-slate-800 dark:text-zinc-100 placeholder-slate-400 dark:placeholder-zinc-500 outline-none max-h-[132px]"
              />

              <div className="flex items-center justify-between px-3 pb-2.5 pt-0.5 gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Tooltip content="Slash commands (/)" side="top" className="w-auto h-auto inline-flex">
                    <button
                      type="button"
                      onClick={() => setShowSlash((v) => !v)}
                      className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 dark:text-zinc-500 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                    >
                      <Slash size={15} />
                    </button>
                  </Tooltip>

                  {defaultWalletName && !compact && (
                    <Tooltip
                      content={`Default wallet: ${defaultWalletName}${currency ? ` (${currency})` : ""}`}
                      side="top"
                      className="hidden sm:inline-flex w-auto h-auto pl-0.5 min-w-0"
                    >
                      <span className="inline-flex items-center text-[11px] font-medium text-slate-400 dark:text-zinc-500 truncate cursor-default">
                        {defaultWalletName}
                        {currency ? ` · ${currency}` : ""}
                      </span>
                    </Tooltip>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {hasSpeechApi && (
                    <Tooltip content="Voice input" side="top" className="w-auto h-auto inline-flex">
                      <button
                        type="button"
                        onClick={startVoice}
                        aria-label="Voice input"
                        className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 dark:text-zinc-500 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                      >
                        <Mic size={16} />
                      </button>
                    </Tooltip>
                  )}

                  {isThinking && value.trim() ? (
                    <>
                      {onStop && (
                        <Tooltip content="Stop generating" side="top" className="w-auto h-auto inline-flex">
                          <button
                            type="button"
                            onClick={onStop}
                            className="w-8 h-8 rounded-full bg-slate-200 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 flex items-center justify-center cursor-pointer transition-transform active:scale-95"
                          >
                            <Square size={10} fill="currentColor" />
                          </button>
                        </Tooltip>
                      )}
                      <Tooltip content="Add to queue (Enter)" side="top" className="w-auto h-auto inline-flex">
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.9 }}
                          onClick={() => {
                            setShowSlash(false);
                            onSend(value);
                          }}
                          className="w-8 h-8 rounded-full bg-brand-500 hover:bg-brand-600 text-white flex items-center justify-center cursor-pointer shadow-sm"
                        >
                          <ListPlus size={15} />
                        </motion.button>
                      </Tooltip>
                    </>
                  ) : isThinking && onStop ? (
                    <Tooltip content="Stop generating" side="top" className="w-auto h-auto inline-flex">
                      <button
                        type="button"
                        onClick={onStop}
                        className="w-8 h-8 rounded-full bg-slate-900 dark:bg-zinc-100 text-white dark:text-zinc-900 flex items-center justify-center cursor-pointer transition-transform active:scale-95"
                      >
                        <Square size={10} fill="currentColor" />
                      </button>
                    </Tooltip>
                  ) : (
                    <Tooltip content="Send (Enter)" side="top" disabled={!value.trim()} className="w-auto h-auto inline-flex">
                      <motion.button
                        type="button"
                        whileTap={value.trim() ? { scale: 0.9 } : {}}
                        disabled={!value.trim()}
                        onClick={() => {
                          setShowSlash(false);
                          onSend(value);
                        }}
                        className={cn(
                          "w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer",
                          value.trim()
                            ? "bg-slate-900 hover:bg-slate-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-900 shadow-sm"
                            : "bg-slate-100 dark:bg-zinc-800 text-slate-400 dark:text-zinc-600 cursor-not-allowed",
                        )}
                      >
                        <ArrowUp size={16} />
                      </motion.button>
                    </Tooltip>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {!compact && (
        <div className="text-[10px] text-center text-slate-400/80 dark:text-zinc-600 mt-2 select-none">
          Enter to send · Shift+Enter newline · / commands
        </div>
      )}
    </div>
  );
};
