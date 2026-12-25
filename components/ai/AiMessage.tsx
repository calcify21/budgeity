import React, { useState, useEffect, useRef, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  Copy,
  Check,
  Edit2,
  ThumbsUp,
  ThumbsDown,
  RotateCw,
  Volume2,
  Pause,
  Play,
  Square,
  ArrowRight,
  Info,
} from "lucide-react";
import { cn } from "../../utils";
import Tooltip from "../Tooltip";
import { MarkdownRenderer } from "./MarkdownRenderer";
import { ActivityLedger } from "./ActivityLedger";
import { ActionReceipts, BatchDeleteCard } from "./ActionReceipt";
import type { AiMessageData, DeleteTarget } from "./types";

const TTS_STOP_EVENT = "budgeity_tts_stop";

function toPlainSpokenText(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, " code block omitted. ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/^\s*\d+\.\s+/gm, "")
    .replace(/[*_~>|]/g, "")
    .replace(/\n{2,}/g, ". ")
    .replace(/\n/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

interface AiMessageProps {
  message: AiMessageData;
  markdownRendering: boolean;
  formatAmount: (amount: number) => string;
  onCopy: (content: string, id: string) => void;
  copiedId: string | null;
  onEditSubmit?: (id: string, newText: string) => void;
  onRegenerate?: () => void;
  onFollowUp?: (text: string) => void;
  onConfirmDelete?: (selectedIds: string[], messageId: string) => void;
  onCancelDelete?: (messageId: string) => void;
  feedback?: "up" | "down";
  onFeedback?: (id: string, val: "up" | "down") => void;
  isBusy?: boolean;
}

export const AiMessage: React.FC<AiMessageProps> = ({
  message: m,
  markdownRendering,
  formatAmount,
  onCopy,
  copiedId,
  onEditSubmit,
  onRegenerate,
  onFollowUp,
  onConfirmDelete,
  onCancelDelete,
  feedback,
  onFeedback,
  isBusy,
}) => {
  const isUser = m.role === "user";
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(m.content);

  // Read-aloud state machine
  const [ttsState, setTtsState] = useState<"idle" | "speaking" | "paused">("idle");
  const [wordRange, setWordRange] = useState<{ start: number; end: number } | null>(
    null,
  );
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const spokenText = useMemo(() => toPlainSpokenText(m.content), [m.content]);

  const stopSpeech = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    utteranceRef.current = null;
    setTtsState("idle");
    setWordRange(null);
  };

  useEffect(() => {
    const onGlobalStop = (e: Event) => {
      const custom = e as CustomEvent<string | undefined>;
      if (!custom.detail || custom.detail !== m.id) {
        setTtsState("idle");
        setWordRange(null);
        utteranceRef.current = null;
      }
    };
    window.addEventListener(TTS_STOP_EVENT, onGlobalStop);
    return () => {
      window.removeEventListener(TTS_STOP_EVENT, onGlobalStop);
      if (utteranceRef.current && typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [m.id]);

  const toggleSpeak = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

    if (ttsState === "speaking") {
      window.speechSynthesis.pause();
      setTtsState("paused");
      return;
    }

    if (ttsState === "paused") {
      window.speechSynthesis.resume();
      setTtsState("speaking");
      return;
    }

    // Stop any other message currently reading aloud
    window.dispatchEvent(new CustomEvent(TTS_STOP_EVENT, { detail: m.id }));
    window.speechSynthesis.cancel();

    const utter = new SpeechSynthesisUtterance(spokenText);
    utter.rate = 1;
    utter.onstart = () => {
      setTtsState("speaking");
    };
    utter.onboundary = (event) => {
      if (event.name === "word" || typeof event.charIndex === "number") {
        const start = event.charIndex;
        let end = start + (event.charLength || 0);
        if (!event.charLength) {
          const nextSpace = spokenText.indexOf(" ", start);
          end = nextSpace === -1 ? spokenText.length : nextSpace;
        }
        setWordRange({ start, end });
      }
    };
    utter.onend = () => {
      utteranceRef.current = null;
      setTtsState("idle");
      setWordRange(null);
    };
    utter.onerror = () => {
      utteranceRef.current = null;
      setTtsState("idle");
      setWordRange(null);
    };

    utteranceRef.current = utter;
    setTtsState("speaking");
    window.speechSynthesis.speak(utter);
  };

  if (isUser) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: "easeOut" }}
        className="flex justify-end group"
      >
        <div className="max-w-[82%] sm:max-w-[72%] space-y-1">
          {editing ? (
            <div className="bg-slate-100 dark:bg-zinc-900 rounded-2xl p-3 space-y-2 border border-slate-200 dark:border-zinc-700">
              <textarea
                rows={2}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                className="w-full bg-transparent text-[13.5px] text-slate-800 dark:text-zinc-100 outline-none resize-none"
                autoFocus
              />
              <div className="flex justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setEditing(false);
                    setDraft(m.content);
                  }}
                  className="px-2.5 py-1 text-[11px] rounded-lg text-slate-500 hover:bg-slate-200/70 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditing(false);
                    if (draft.trim()) onEditSubmit?.(m.id, draft.trim());
                  }}
                  className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-brand-500 text-white hover:bg-brand-600 cursor-pointer"
                >
                  Save &amp; send
                </button>
              </div>
            </div>
          ) : (
            <div className="px-3.5 py-2 rounded-2xl rounded-br-md bg-brand-500/10 dark:bg-brand-500/20 text-slate-800 dark:text-zinc-100 text-[13.5px] leading-relaxed whitespace-pre-wrap">
              {m.content}
            </div>
          )}

          {!editing && (
            <div className="flex items-center justify-end gap-1.5 px-1 opacity-70 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
              <Tooltip content={copiedId === m.id ? "Copied" : "Copy"} side="top" className="w-auto h-auto inline-flex">
                <button
                  type="button"
                  onClick={() => onCopy(m.content, m.id)}
                  className="text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 p-1 rounded-md hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  {copiedId === m.id ? (
                    <Check size={14} className="text-emerald-500" />
                  ) : (
                    <Copy size={14} />
                  )}
                </button>
              </Tooltip>
              {onEditSubmit && (
                <Tooltip content="Edit" side="top" className="w-auto h-auto inline-flex">
                  <button
                    type="button"
                    onClick={() => {
                      setDraft(m.content);
                      setEditing(true);
                    }}
                    className="text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 p-1 rounded-md hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer"
                  >
                    <Edit2 size={14} />
                  </button>
                </Tooltip>
              )}
              <span className="text-[10px] text-slate-400/80 dark:text-zinc-600">
                {m.timestamp}
              </span>
            </div>
          )}
        </div>
      </motion.div>
    );
  }

  const deleteTargets: DeleteTarget[] =
    m.status === "AWAITING_CONFIRMATION" && m.payload
      ? Array.isArray(m.payload.transactions) && m.payload.transactions.length > 0
        ? m.payload.transactions
        : m.payload.transaction
          ? [m.payload.transaction]
          : []
      : [];

  const showOverviewCards =
    Boolean(m.queryFacts?.showOverviewCards) &&
    Boolean(m.queryFacts?.targetMetrics) &&
    !m.isStreaming;

  const showCategoryBreakdown =
    Boolean(m.queryFacts?.showCategoryBreakdown) &&
    m.queryFacts?.targetMetrics?.categorySpending &&
    Object.keys(m.queryFacts.targetMetrics.categorySpending).length > 0 &&
    !m.isStreaming;

  const isTtsActive = ttsState !== "idle";

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.26, ease: "easeOut" }}
      className="flex items-start gap-2.5 group"
    >
      <div className="w-6 h-6 rounded-lg bg-brand-500/10 text-brand-600 dark:text-brand-400 flex items-center justify-center shrink-0 mt-0.5">
        <Sparkles size={14} />
      </div>

      <div className="flex-1 min-w-0">
        {!m.isStreaming && (
          <ActivityLedger
            steps={m.executionSteps}
            modelsUsed={m.modelsUsed}
            latencyMs={m.latencyMs}
          />
        )}

        <div className="text-[14px] leading-relaxed text-slate-800 dark:text-zinc-200">
          {markdownRendering ? <MarkdownRenderer content={m.content} /> : m.content}
        </div>

        {/* Pretty live reading highlight strip when Read Aloud is active */}
        <AnimatePresence>
          {isTtsActive && (
            <motion.div
              initial={{ opacity: 0, y: 6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4, scale: 0.98 }}
              transition={{ duration: 0.18 }}
              className="mt-3 px-3.5 py-2.5 rounded-2xl bg-brand-500/[0.06] dark:bg-brand-500/10 border border-brand-500/15 dark:border-brand-400/20 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[11px] font-semibold text-brand-600 dark:text-brand-300">
                  <span
                    className={cn(
                      "w-2 h-2 rounded-full bg-brand-500",
                      ttsState === "speaking" && "animate-pulse",
                    )}
                  />
                  <span>{ttsState === "paused" ? "Paused" : "Reading aloud"}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Tooltip
                    content={ttsState === "paused" ? "Resume" : "Pause"}
                    side="top"
                    className="w-auto h-auto inline-flex"
                  >
                    <button
                      type="button"
                      onClick={toggleSpeak}
                      className="p-1.5 rounded-lg text-brand-600 dark:text-brand-300 hover:bg-brand-500/15 transition-colors cursor-pointer"
                    >
                      {ttsState === "paused" ? <Play size={13} /> : <Pause size={13} />}
                    </button>
                  </Tooltip>
                  <Tooltip content="Stop" side="top" className="w-auto h-auto inline-flex">
                    <button
                      type="button"
                      onClick={stopSpeech}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                    >
                      <Square size={12} fill="currentColor" />
                    </button>
                  </Tooltip>
                </div>
              </div>

              <div className="text-[12.5px] leading-relaxed text-slate-600 dark:text-zinc-300">
                {wordRange ? (
                  <>
                    <span>{spokenText.slice(0, wordRange.start)}</span>
                    <mark className="bg-brand-500/20 dark:bg-brand-400/25 text-brand-800 dark:text-brand-100 rounded-md px-1 py-0.5 font-medium transition-colors">
                      {spokenText.slice(wordRange.start, wordRange.end)}
                    </mark>
                    <span>{spokenText.slice(wordRange.end)}</span>
                  </>
                ) : (
                  <span>{spokenText}</span>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Compact Action Receipts */}
        {m.receipts && m.receipts.length > 0 && (
          <ActionReceipts receipts={m.receipts} formatAmount={formatAmount} />
        )}

        {/* Explicit Assumptions Disclosure */}
        {m.assumptions && m.assumptions.length > 0 && !m.isStreaming && (
          <div className="mt-2 flex items-start gap-1.5 text-[11px] text-slate-500 dark:text-zinc-400">
            <Info size={13} className="shrink-0 mt-0.5 opacity-75" />
            <span>
              {m.assumptions.map((a) => a.replace(/\*\*/g, "")).join(" · ")}
            </span>
          </div>
        )}

        {/* Batch Delete Confirmation Checklist */}
        {deleteTargets.length > 0 && onConfirmDelete && onCancelDelete && (
          <BatchDeleteCard
            targets={deleteTargets}
            formatAmount={formatAmount}
            disabled={isBusy}
            onConfirm={(ids) => {
              stopSpeech();
              onConfirmDelete(ids, m.id);
            }}
            onCancel={() => {
              stopSpeech();
              onCancelDelete(m.id);
            }}
          />
        )}

        {/* Contextual Overview Cards (ONLY when backend flags showOverviewCards: true) */}
        {showOverviewCards && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-3">
            {m.queryFacts.targetMetrics.totalIncome != null && (
              <div className="px-3 py-2.5 rounded-xl bg-slate-100/70 dark:bg-zinc-900/70">
                <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  Income
                </div>
                <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 tabular-nums">
                  {formatAmount(m.queryFacts.targetMetrics.totalIncome)}
                </div>
              </div>
            )}
            {m.queryFacts.targetMetrics.totalSpending != null && (
              <div className="px-3 py-2.5 rounded-xl bg-slate-100/70 dark:bg-zinc-900/70">
                <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  Spending
                </div>
                <div className="text-sm font-bold text-rose-600 dark:text-rose-400 mt-0.5 tabular-nums">
                  {formatAmount(m.queryFacts.targetMetrics.totalSpending)}
                </div>
              </div>
            )}
            {m.queryFacts.targetMetrics.netCashFlow != null && (
              <div className="px-3 py-2.5 rounded-xl bg-slate-100/70 dark:bg-zinc-900/70 col-span-2 sm:col-span-1">
                <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  Net
                </div>
                <div className="text-sm font-bold text-slate-800 dark:text-zinc-100 mt-0.5 tabular-nums">
                  {formatAmount(m.queryFacts.targetMetrics.netCashFlow)}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Category Breakdown (ONLY when backend flags showCategoryBreakdown: true) */}
        {showCategoryBreakdown && (
          <div className="mt-2.5 px-3 py-2.5 rounded-xl bg-slate-100/70 dark:bg-zinc-900/70 space-y-1.5">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              By category
            </div>
            {Object.entries(m.queryFacts.targetMetrics.categorySpending).map(
              ([cat, amt]: any) => (
                <div
                  key={cat}
                  className="flex items-center justify-between text-xs"
                >
                  <span className="text-slate-600 dark:text-zinc-300">{cat}</span>
                  <span className="font-semibold text-slate-800 dark:text-zinc-100 tabular-nums">
                    {formatAmount(parseFloat(amt) || 0)}
                  </span>
                </div>
              ),
            )}
          </div>
        )}

        {/* Compact Action Row with Budgeity Tooltips & crisp icons */}
        {!m.isStreaming && (
          <div
            className={cn(
              "flex items-center gap-1 mt-2 transition-opacity",
              isTtsActive
                ? "opacity-100"
                : "opacity-75 md:opacity-0 md:group-hover:opacity-100",
            )}
          >
            <Tooltip
              content={copiedId === m.id ? "Copied" : "Copy"}
              side="top"
              className="w-auto h-auto inline-flex"
            >
              <button
                type="button"
                onClick={() => onCopy(m.content, m.id)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                {copiedId === m.id ? (
                  <Check size={14} className="text-emerald-500" />
                ) : (
                  <Copy size={14} />
                )}
              </button>
            </Tooltip>

            {onRegenerate && (
              <Tooltip content="Retry" side="top" className="w-auto h-auto inline-flex">
                <button
                  type="button"
                  onClick={() => {
                    stopSpeech();
                    onRegenerate();
                  }}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  <RotateCw size={14} />
                </button>
              </Tooltip>
            )}

            <Tooltip
              content={
                ttsState === "speaking"
                  ? "Pause reading"
                  : ttsState === "paused"
                    ? "Resume reading"
                    : "Read aloud"
              }
              side="top"
              className="w-auto h-auto inline-flex"
            >
              <button
                type="button"
                onClick={toggleSpeak}
                className={cn(
                  "p-1.5 rounded-lg transition-colors cursor-pointer",
                  isTtsActive
                    ? "bg-brand-500/15 text-brand-600 dark:text-brand-300"
                    : "text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800",
                )}
              >
                {ttsState === "speaking" ? (
                  <Pause size={14} />
                ) : ttsState === "paused" ? (
                  <Play size={14} />
                ) : (
                  <Volume2 size={14} />
                )}
              </button>
            </Tooltip>

            {isTtsActive && (
              <Tooltip content="Stop reading" side="top" className="w-auto h-auto inline-flex">
                <button
                  type="button"
                  onClick={stopSpeech}
                  className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                >
                  <Square size={12} fill="currentColor" />
                </button>
              </Tooltip>
            )}

            {onFeedback && (
              <>
                <Tooltip content="Helpful" side="top" className="w-auto h-auto inline-flex">
                  <button
                    type="button"
                    onClick={() => onFeedback(m.id, "up")}
                    className={cn(
                      "p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer",
                      feedback === "up"
                        ? "text-emerald-500 bg-emerald-500/10"
                        : "text-slate-400 hover:text-emerald-500",
                    )}
                  >
                    <ThumbsUp size={14} />
                  </button>
                </Tooltip>
                <Tooltip content="Not helpful" side="top" className="w-auto h-auto inline-flex">
                  <button
                    type="button"
                    onClick={() => onFeedback(m.id, "down")}
                    className={cn(
                      "p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer",
                      feedback === "down"
                        ? "text-rose-500 bg-rose-500/10"
                        : "text-slate-400 hover:text-rose-500",
                    )}
                  >
                    <ThumbsDown size={14} />
                  </button>
                </Tooltip>
              </>
            )}

            <span className="text-[10px] text-slate-400/80 dark:text-zinc-600 ml-1">
              {m.timestamp}
            </span>
          </div>
        )}

        {/* Follow-up pills */}
        {!m.isStreaming && m.followUps && m.followUps.length > 0 && onFollowUp && (
          <div className="flex flex-wrap gap-1.5 mt-2.5">
            {m.followUps.map((fu, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  stopSpeech();
                  onFollowUp(fu);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-slate-100/80 dark:bg-zinc-900 text-slate-600 dark:text-zinc-300 hover:bg-brand-500/10 hover:text-brand-600 dark:hover:text-brand-400 transition-colors cursor-pointer"
              >
                <span>{fu}</span>
                <ArrowRight size={11} />
              </button>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
};
