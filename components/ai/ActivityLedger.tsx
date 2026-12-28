import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronDown,
  CheckCircle2,
  AlertCircle,
  Cpu,
  Check,
  Loader2,
  Circle,
  Sparkles,
} from "lucide-react";
import { cn } from "../../utils";
import type { ExecutionStep } from "./types";

/**
 * Formats internal model identifiers into clean, human-readable names
 * and hides internal fallback/provider routing details from end users.
 */
export function formatModelDisplayName(raw?: string): string | null {
  if (!raw) return null;
  const lower = raw.toLowerCase();

  // Never expose internal fallback / OpenRouter details to end users
  if (lower.includes("openrouter") || lower.includes("fallback") || lower.includes(":free")) {
    return null;
  }

  // Known friendly Gemini names
  if (lower.includes("gemini-3.5-flash-lite")) return "Gemini 3.5 Flash Lite";
  if (lower.includes("gemini-3.5-flash")) return "Gemini 3.5 Flash";
  if (lower.includes("gemini-3.1-flash-lite")) return "Gemini 3.1 Flash Lite";
  if (lower.includes("gemini-3.1-pro")) return "Gemini 3.1 Pro";
  if (lower.includes("gemini-2.5-flash-lite")) return "Gemini 2.5 Flash Lite";
  if (lower.includes("gemini-2.5-flash")) return "Gemini 2.5 Flash";
  if (lower.includes("gemini-2.5-pro")) return "Gemini 2.5 Pro";

  // Known friendly Groq / OpenAI-compatible names
  if (lower.includes("gpt-oss-120b")) return "GPT-OSS 120B";
  if (lower.includes("gpt-oss-20b")) return "GPT-OSS 20B";
  if (lower.includes("qwen3.8-27b")) return "Qwen 3.8 27B";
  if (lower.includes("llama-3.3-70b")) return "Llama 3.3 70B";

  // Strip provider prefix (e.g. "openai/", "qwen/", "models/") and format nicely
  const slug = raw.replace(/^models\//i, "").split("/").pop() || raw;
  return slug
    .split(/[-_]+/)
    .filter(Boolean)
    .map((part) => {
      const p = part.toLowerCase();
      if (p === "gpt" || p === "oss" || p === "llm") return p.toUpperCase();
      if (/^\d/.test(part)) return part.toUpperCase();
      return part.charAt(0).toUpperCase() + part.slice(1);
    })
    .join(" ");
}

function getFriendlyModels(modelsUsed: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const m of modelsUsed) {
    const friendly = formatModelDisplayName(m);
    if (friendly && !seen.has(friendly)) {
      seen.add(friendly);
      result.push(friendly);
    }
  }
  return result;
}

interface LiveStepsChecklistProps {
  steps: ExecutionStep[];
}

/**
 * Animated live vertical step checklist fed by real SSE events from /api/chat/stream.
 */
export const LiveStepsChecklist: React.FC<LiveStepsChecklistProps> = ({ steps }) => {
  const displaySteps: ExecutionStep[] =
    steps.length > 0
      ? steps
      : [{ label: "Connecting to Budgeity Co-Pilot…", status: "running" }];

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className="flex items-start gap-2.5 pl-0.5"
    >
      <div className="w-6 h-6 rounded-lg bg-brand-500/10 text-brand-500 flex items-center justify-center shrink-0 mt-0.5">
        <Sparkles size={14} className="animate-pulse" />
      </div>
      <div className="pt-0.5 space-y-1.5">
        <AnimatePresence initial={false}>
          {displaySteps.map((step, i) => {
            const isDone = step.status === "done";
            const isError = step.status === "error";
            const isRunning = step.status === "running";
            return (
              <motion.div
                key={step.label + i}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18, ease: "easeOut" }}
                className="flex items-center gap-2 text-xs"
              >
                {isDone ? (
                  <Check size={13} className="text-emerald-500 shrink-0" />
                ) : isError ? (
                  <AlertCircle size={13} className="text-rose-500 shrink-0" />
                ) : isRunning ? (
                  <Loader2 size={13} className="text-brand-500 animate-spin shrink-0" />
                ) : (
                  <Circle
                    size={11}
                    className="text-slate-300 dark:text-zinc-700 shrink-0 mx-0.5"
                  />
                )}
                <span
                  className={cn(
                    "transition-colors duration-200",
                    isRunning
                      ? "font-medium text-slate-800 dark:text-zinc-100"
                      : isError
                        ? "text-rose-500"
                        : "text-slate-500 dark:text-zinc-400",
                  )}
                >
                  {step.label}
                </span>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};

interface ActivityLedgerProps {
  steps?: ExecutionStep[];
  modelsUsed?: string[];
  latencyMs?: number;
}

export const ActivityLedger: React.FC<ActivityLedgerProps> = ({
  steps = [],
  modelsUsed = [],
  latencyMs,
}) => {
  const [open, setOpen] = useState(false);

  if (!steps.length && !modelsUsed.length) return null;

  const durationText =
    typeof latencyMs === "number" && latencyMs > 0
      ? `${(latencyMs / 1000).toFixed(1)}s`
      : null;

  const friendlyModels = getFriendlyModels(modelsUsed);
  const displayModel = friendlyModels[friendlyModels.length - 1] || null;

  return (
    <div className="mb-1.5">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-400 hover:text-slate-600 dark:text-zinc-500 dark:hover:text-zinc-300 transition-colors cursor-pointer select-none py-0.5 rounded-md"
      >
        <Cpu size={13} className="opacity-75 shrink-0" />
        <span>
          {durationText ? `${durationText}` : "Done"}
          {steps.length > 0 ? ` · ${steps.length} step${steps.length === 1 ? "" : "s"}` : ""}
          {displayModel ? ` · ${displayModel}` : ""}
        </span>
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="inline-flex items-center shrink-0"
        >
          <ChevronDown size={13} />
        </motion.span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="ledger-body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="mt-1.5 mb-1 pl-3 border-l-2 border-slate-200/80 dark:border-zinc-800 space-y-1.5">
              {steps.map((step, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.035, duration: 0.18 }}
                  className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-zinc-400"
                >
                  {step.status === "error" ? (
                    <AlertCircle size={13} className="text-rose-500 shrink-0" />
                  ) : (
                    <CheckCircle2 size={13} className="text-emerald-500/80 shrink-0" />
                  )}
                  <span>{step.label}</span>
                </motion.div>
              ))}
              {friendlyModels.length > 0 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: steps.length * 0.035, duration: 0.2 }}
                  className="text-[11px] text-slate-400 dark:text-zinc-500 pt-0.5"
                >
                  Models: {friendlyModels.join(" → ")}
                </motion.div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
