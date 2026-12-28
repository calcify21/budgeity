import React from "react";

export type AiMode = "auto" | "fast" | "deep";

export interface ExecutionStep {
  label: string;
  status: "done" | "error" | "running";
}

export interface ActionReceiptData {
  action: "CREATE" | "UPDATE";
  id?: string;
  type: "expense" | "income" | "transfer";
  amount: number;
  note?: string;
  date: string;
  walletName?: string;
  categoryName?: string;
}

export interface DeleteTarget {
  id: string;
  type?: "expense" | "income" | "transfer";
  amount: number;
  note?: string;
  date?: string;
  walletName?: string;
  categoryName?: string;
}

export interface ModelTraceEntry {
  role: string;
  provider: string;
  model: string;
  latencyMs: number;
  ok: boolean;
  attempt: number;
  error?: string;
}

export interface AiDebugTrace {
  requestId?: string;
  modeRequested?: string;
  modeEffective?: string;
  intents?: string[];
  historySentCount?: number;
  currency?: string;
  defaultWallet?: { id: string; name: string } | null;
  walletOrder?: { index: number; id: string; name: string; balance?: number }[];
  modelTrace?: ModelTraceEntry[];
  toolLogs?: string[];
  validationErrors?: string[];
  missingDeleteNotes?: string[];
  deletedIds?: string[];
  deletedCount?: number;
  error?: string;
}

export interface AiMessageData {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  status?:
    | "SUCCESS"
    | "AWAITING_CONFIRMATION"
    | "SAFETY_VIOLATION"
    | "ERROR"
    | "CLARIFICATION_REQUIRED";
  intents?: string[];
  payload?: any;
  queryFacts?: any;
  receipts?: ActionReceiptData[];
  assumptions?: string[];
  executionSteps?: ExecutionStep[];
  modelsUsed?: string[];
  latencyMs?: number;
  debugTrace?: AiDebugTrace;
  followUps?: string[];
  isStreaming?: boolean;
}

export interface AiConversation {
  id: string;
  title: string;
  pinned?: boolean;
  updatedAt: number;
  messages: AiMessageData[];
}
