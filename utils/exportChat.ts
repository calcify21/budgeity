import type { AiDebugTrace, ActionReceiptData, ExecutionStep } from "../components/ai/types";

export interface ExportableMessage {
  id?: string;
  role: "user" | "assistant";
  content: string;
  timestamp?: string;
  status?: string;
  intents?: string[];
  payload?: any;
  queryFacts?: any;
  receipts?: ActionReceiptData[];
  assumptions?: string[];
  executionSteps?: ExecutionStep[];
  modelsUsed?: string[];
  latencyMs?: number;
  debugTrace?: AiDebugTrace;
}

export interface DebugExportMeta {
  currency?: string;
  defaultWallet?: string;
  workspace?: string;
}

function buildFileSlug(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40) || "chat"
  );
}

function downloadTxt(filename: string, content: string) {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportChatToTxt(
  messages: ExportableMessage[],
  title = "Conversation",
): boolean {
  if (!messages.length) return false;

  const exportedAt = new Date().toLocaleString();
  const header = [
    "Budgeity Chat Export",
    `Conversation: ${title}`,
    `Exported: ${exportedAt}`,
    "-".repeat(40),
    "",
  ].join("\n");

  const body = messages
    .map((m) => {
      const speaker = m.role === "user" ? "User" : "AI";
      const timePrefix = m.timestamp ? `[${m.timestamp}] ` : "";
      return `${timePrefix}${speaker}:\n${m.content.trim()}\n`;
    })
    .join("\n");

  const dateStamp = new Date().toISOString().slice(0, 10);
  downloadTxt(`budgeity-${buildFileSlug(title)}-${dateStamp}.txt`, `${header}${body}`);
  return true;
}

export function exportChatDebugToTxt(
  messages: ExportableMessage[],
  title = "Conversation",
  meta: DebugExportMeta = {},
): boolean {
  if (!messages.length) return false;

  const exportedAt = new Date().toISOString();
  const headerLines = [
    "Budgeity AI Detailed Debug Export (ADMIN ONLY)",
    `Conversation: ${title}`,
    `Exported (UTC): ${exportedAt}`,
    `Messages: ${messages.length}`,
  ];
  if (meta.workspace) headerLines.push(`Workspace: ${meta.workspace}`);
  if (meta.currency) headerLines.push(`Currency: ${meta.currency}`);
  if (meta.defaultWallet) headerLines.push(`Default Wallet: ${meta.defaultWallet}`);
  headerLines.push("=".repeat(60), "");

  const body = messages
    .map((m, idx) => {
      const speaker = m.role === "user" ? "USER" : "AI";
      const lines: string[] = [
        `--- #${idx + 1} [${m.timestamp || "no-time"}] ${speaker}${m.status ? ` | status=${m.status}` : ""} ---`,
      ];
      if (m.id) lines.push(`Message ID: ${m.id}`);
      const trace = m.debugTrace;
      if (trace?.requestId || m.payload?.requestId) {
        lines.push(`Request ID: ${trace?.requestId || m.payload?.requestId}`);
      }

      lines.push("", "Content:", m.content.trim());

      if (m.role === "assistant") {
        lines.push("", "Diagnostics:");

        const intents = m.intents || trace?.intents;
        lines.push(`  Intents: ${intents?.length ? intents.join(", ") : "(not recorded)"}`);

        if (typeof m.latencyMs === "number") {
          lines.push(`  Total Latency: ${m.latencyMs}ms (${(m.latencyMs / 1000).toFixed(2)}s)`);
        }
        if (trace?.modeRequested || trace?.modeEffective) {
          lines.push(
            `  Mode: requested=${trace.modeRequested || "?"} -> effective=${trace.modeEffective || "?"}`,
          );
        }
        if (typeof trace?.historySentCount === "number") {
          lines.push(`  History Messages Sent: ${trace.historySentCount}`);
        }
        if (trace?.defaultWallet) {
          lines.push(`  Default Wallet (at run): ${trace.defaultWallet.name} (${trace.defaultWallet.id})`);
        }
        if (trace?.walletOrder?.length) {
          lines.push(
            `  Wallet Order (at run): ${trace.walletOrder
              .map((w) => `[${w.index}] ${w.name} (id=${w.id}, bal=${w.balance ?? "?"})`)
              .join(" | ")}`,
          );
        }

        if (m.modelsUsed?.length) {
          lines.push(`  Models Used: ${m.modelsUsed.join(" -> ")}`);
        }

        if (trace?.modelTrace?.length) {
          lines.push("  Model Trace:");
          trace.modelTrace.forEach((mt) => {
            const status = mt.ok ? "OK" : `FAILED (${mt.error || "unknown"})`;
            lines.push(
              `    - [${mt.role}] #${mt.attempt} ${mt.provider}/${mt.model} | ${mt.latencyMs}ms | ${status}`,
            );
          });
        }

        if (m.executionSteps?.length) {
          lines.push("  Execution Steps:");
          m.executionSteps.forEach((st) => {
            lines.push(`    - [${st.status}] ${st.label}`);
          });
        }

        if (m.receipts?.length) {
          lines.push("  Receipts:");
          m.receipts.forEach((r) => {
            lines.push(
              `    - ${r.action} id=${r.id || "?"} type=${r.type} amount=${r.amount} wallet="${r.walletName || "?"}" category="${r.categoryName || "?"}" date=${r.date} note="${r.note || ""}"`,
            );
          });
        }

        if (m.assumptions?.length) {
          lines.push("  Assumptions:");
          m.assumptions.forEach((a) => lines.push(`    - ${a}`));
        }

        if (trace?.missingDeleteNotes?.length) {
          lines.push(`  Missing Delete Notes: ${trace.missingDeleteNotes.join(", ")}`);
        }
        if (trace?.validationErrors?.length) {
          lines.push(`  Validation Errors: ${trace.validationErrors.join(" | ")}`);
        }
        if (trace?.deletedIds?.length) {
          lines.push(`  Deleted IDs (${trace.deletedCount ?? trace.deletedIds.length}): ${trace.deletedIds.join(", ")}`);
        }
        if (trace?.toolLogs?.length) {
          lines.push("  Tool Logs:");
          trace.toolLogs.forEach((tl) => lines.push(`    - ${tl}`));
        }
        if (trace?.error) {
          lines.push(`  Error: ${trace.error}`);
        }
        if (m.queryFacts) {
          lines.push(`  Query Facts: ${JSON.stringify(m.queryFacts)}`);
        }
        if (m.payload) {
          lines.push(`  Payload: ${JSON.stringify(m.payload)}`);
        }
        if (!trace) {
          lines.push("  Note: No per-role model trace (message created before debug tracing was enabled).");
        }
      }

      return lines.join("\n");
    })
    .join("\n\n");

  const dateStamp = new Date().toISOString().slice(0, 10);
  downloadTxt(
    `budgeity-debug-${buildFileSlug(title)}-${dateStamp}.txt`,
    `${headerLines.join("\n")}${body}\n`,
  );
  return true;
}
