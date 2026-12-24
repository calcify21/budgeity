import React, { useState } from "react";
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

interface LiveStepsChecklistProps {
  steps: ExecutionStep[];
}

/**
 * Live vertical step checklist fed by real SSE events from /api/chat/stream.
 */
export const LiveStepsChecklist: React.FC<LiveStepsChecklistProps> = ({ steps }) => {
  const displaySteps: ExecutionStep[] =
    steps.length > 0
      ? steps
      : [{ label: "Connecting to Budgeity Co-Pilot…", status: "running" }];

  return (
    <div className="flex items-start gap-2.5 pl-0.5">
      <div className="w-6 h-6 rounded-lg bg-brand-500/10 text-brand-500 flex items-center justify-center shrink-0 mt-0.5">
        <Sparkles size={13} className="animate-pulse" />
      </div>
      <div className="pt-0.5 space-y-1.5">
        {displaySteps.map((step, i) => {
          const isDone = step.status === "done";
          const isError = step.status === "error";
          const isRunning = step.status === "running";
          return (
            <div key={step.label + i} className="flex items-center gap-2 text-xs">
              {isDone ? (
                <Check size={12} className="text-emerald-500 shrink-0" />
              ) : isError ? (
                <AlertCircle size={12} className="text-rose-500 shrink-0" />
              ) : isRunning ? (
                <Loader2 size={12} className="text-brand-500 animate-spin shrink-0" />
              ) : (
                <Circle
                  size={10}
                  className="text-slate-300 dark:text-zinc-700 shrink-0 mx-0.5"
                />
              )}
              <span
                className={cn(
                  isRunning
                    ? "font-medium text-slate-800 dark:text-zinc-100"
                    : isError
                      ? "text-rose-500"
                      : "text-slate-500 dark:text-zinc-400",
                )}
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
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

  const primaryModel = modelsUsed[modelsUsed.length - 1];

  return (
    <div className="mb-1.5">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-400 hover:text-slate-600 dark:text-zinc-500 dark:hover:text-zinc-300 transition-colors cursor-pointer select-none py-0.5"
      >
        <Cpu size={11} className="opacity-70" />
        <span>
          {durationText ? `${durationText}` : "Done"}
          {steps.length > 0 ? ` · ${steps.length} step${steps.length === 1 ? "" : "s"}` : ""}
          {primaryModel ? ` · ${primaryModel}` : ""}
        </span>
        <ChevronDown
          size={12}
          className={cn("transition-transform duration-200", open && "rotate-180")}
        />
      </button>

      {open && (
        <div className="mt-1.5 pl-3 border-l border-slate-200/80 dark:border-zinc-800 space-y-1">
          {steps.map((step, i) => (
            <div
              key={i}
              className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-zinc-400"
            >
              {step.status === "error" ? (
                <AlertCircle size={11} className="text-rose-500 shrink-0" />
              ) : (
                <CheckCircle2 size={11} className="text-emerald-500/80 shrink-0" />
              )}
              <span>{step.label}</span>
            </div>
          ))}
          {modelsUsed.length > 0 && (
            <div className="text-[10px] text-slate-400 dark:text-zinc-500 pt-0.5">
              Models: {modelsUsed.join(" → ")}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
