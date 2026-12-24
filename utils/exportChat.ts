export interface ExportableMessage {
  role: "user" | "assistant";
  content: string;
  timestamp?: string;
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

  const content = `${header}${body}`;
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);

  const safeTitle = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40) || "chat";
  const dateStamp = new Date().toISOString().slice(0, 10);

  const link = document.createElement("a");
  link.href = url;
  link.download = `budgeity-${safeTitle}-${dateStamp}.txt`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return true;
}
