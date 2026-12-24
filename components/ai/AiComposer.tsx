import React, { useState, useRef, useEffect } from "react";
import { ArrowUp, Mic, MicOff, Slash, Square } from "lucide-react";
import { cn } from "../../utils";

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

interface AiComposerProps {
  value: string;
  onChange: (v: string) => void;
  onSend: (text: string) => void;
  onStop?: () => void;
  onExport?: () => void;
  isThinking: boolean;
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
  defaultWalletName,
  currency,
  language = "en",
  compact = false,
  placeholder = "Ask anything about your money… (try /)",
}) => {
  const [showSlash, setShowSlash] = useState(false);
  const [listening, setListening] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
  }, [value]);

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
    language === "hi" ? "hi-IN" : language === "fr" ? "fr-FR" : currency === "INR" ? "en-IN" : "en-US";

  const toggleVoice = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = speechLang;
    recognition.interimResults = false;
    recognition.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";
      if (transcript) {
        onChange(value ? `${value} ${transcript}` : transcript);
        textareaRef.current?.focus();
      }
    };
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);
    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  };

  const hasSpeechApi =
    typeof window !== "undefined" &&
    Boolean(
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition,
    );

  return (
    <div className={cn("relative w-full", compact ? "" : "max-w-3xl mx-auto")}>
      {/* Slash Command Menu */}
      {(showSlash || (value.startsWith("/") && filteredCommands.length > 0 && !value.includes(" "))) && (
        <div className="absolute bottom-full left-0 right-0 mb-2 bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl shadow-xl p-1.5 z-20 max-h-60 overflow-y-auto">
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
        </div>
      )}

      <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 shadow-[0_6px_28px_rgba(15,23,42,0.06)] dark:shadow-[0_6px_28px_rgba(0,0,0,0.35)] focus-within:border-slate-300 dark:focus-within:border-zinc-700 transition-all">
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
              if (value.trim() && !isThinking) {
                setShowSlash(false);
                onSend(value);
              }
            }
          }}
          placeholder={listening ? "Listening…" : placeholder}
          className="w-full resize-none bg-transparent px-4 pt-3 pb-1.5 text-[13.5px] leading-relaxed text-slate-800 dark:text-zinc-100 placeholder-slate-400 dark:placeholder-zinc-500 outline-none max-h-[132px]"
        />

        <div className="flex items-center justify-between px-2.5 pb-2 pt-0.5 gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={() => setShowSlash((v) => !v)}
              title="Slash commands (/)"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:text-zinc-500 dark:hover:text-zinc-200 hover:bg-slate-200/60 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <Slash size={13} />
            </button>

            {defaultWalletName && !compact && (
              <span className="hidden sm:inline-flex items-center text-[11px] text-slate-400 dark:text-zinc-500 truncate">
                {defaultWalletName}
                {currency ? ` · ${currency}` : ""}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {hasSpeechApi && (
              <button
                type="button"
                onClick={toggleVoice}
                title={listening ? "Stop listening" : "Voice input (speech to text)"}
                aria-label={listening ? "Stop listening" : "Voice input"}
                className={cn(
                  "p-1.5 rounded-lg transition-colors cursor-pointer",
                  listening
                    ? "bg-rose-500/15 text-rose-500 animate-pulse"
                    : "text-slate-400 hover:text-slate-700 dark:text-zinc-500 dark:hover:text-zinc-200 hover:bg-slate-200/60 dark:hover:bg-zinc-800",
                )}
              >
                {listening ? <MicOff size={15} /> : <Mic size={15} />}
              </button>
            )}

            {isThinking && onStop ? (
              <button
                type="button"
                onClick={onStop}
                title="Stop generating"
                className="w-7 h-7 rounded-full bg-slate-800 dark:bg-zinc-200 text-white dark:text-zinc-900 flex items-center justify-center cursor-pointer transition-transform active:scale-95"
              >
                <Square size={10} fill="currentColor" />
              </button>
            ) : (
              <button
                type="button"
                disabled={!value.trim() || isThinking}
                onClick={() => {
                  setShowSlash(false);
                  onSend(value);
                }}
                title="Send (Enter)"
                className={cn(
                  "w-7 h-7 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-95",
                  value.trim() && !isThinking
                    ? "bg-brand-500 hover:bg-brand-600 text-white shadow-sm"
                    : "bg-slate-200/80 dark:bg-zinc-800 text-slate-400 dark:text-zinc-600 cursor-not-allowed",
                )}
              >
                <ArrowUp size={15} />
              </button>
            )}
          </div>
        </div>
      </div>

      {!compact && (
        <div className="text-[10px] text-center text-slate-400/80 dark:text-zinc-600 mt-1.5 select-none">
          Enter to send · Shift+Enter newline · / commands
        </div>
      )}
    </div>
  );
};
