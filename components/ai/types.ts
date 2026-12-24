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
  payload?: any;
  queryFacts?: any;
  receipts?: ActionReceiptData[];
  assumptions?: string[];
  executionSteps?: ExecutionStep[];
  modelsUsed?: string[];
  latencyMs?: number;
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
