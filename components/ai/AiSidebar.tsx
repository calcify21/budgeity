import React, { useState } from "react";
import {
  Plus,
  Search,
  Pin,
  Trash2,
  Download,
  PanelLeftClose,
  MessageSquare,
} from "lucide-react";
import { cn } from "../../utils";
import type { AiConversation } from "./types";

interface AiSidebarProps {
  conversations: AiConversation[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNewChat: () => void;
  onTogglePin: (id: string) => void;
  onDelete: (id: string) => void;
  onExport: (conv: AiConversation) => void;
  onClose?: () => void;
}

function groupConversations(list: AiConversation[]) {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfYesterday = startOfToday - 24 * 60 * 60 * 1000;

  const groups: { label: string; items: AiConversation[] }[] = [
    { label: "Pinned", items: [] },
    { label: "Today", items: [] },
    { label: "Yesterday", items: [] },
    { label: "Earlier", items: [] },
  ];

  list.forEach((c) => {
    if (c.pinned) {
      groups[0].items.push(c);
    } else if ((c.updatedAt || 0) >= startOfToday) {
      groups[1].items.push(c);
    } else if ((c.updatedAt || 0) >= startOfYesterday) {
      groups[2].items.push(c);
    } else {
      groups[3].items.push(c);
    }
  });

  return groups.filter((g) => g.items.length > 0);
}

export const AiSidebar: React.FC<AiSidebarProps> = ({
  conversations,
  activeId,
  onSelect,
  onNewChat,
  onTogglePin,
  onDelete,
  onExport,
  onClose,
}) => {
  const [search, setSearch] = useState("");

  const filtered = conversations
    .filter((c) => c.title.toLowerCase().includes(search.toLowerCase().trim()))
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

  const groups = groupConversations(filtered);

  return (
    <div className="h-full flex flex-col bg-slate-50/80 dark:bg-zinc-950/95 border-r border-slate-200/60 dark:border-zinc-800/70 w-[260px] shrink-0">
      <div className="p-3 flex items-center gap-2">
        <button
          type="button"
          onClick={onNewChat}
          className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-900 text-xs font-semibold transition-colors cursor-pointer"
        >
          <Plus size={14} />
          <span>New chat</span>
        </button>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            title="Hide sidebar"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 hover:bg-slate-200/60 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <PanelLeftClose size={15} />
          </button>
        )}
      </div>

      <div className="px-3 pb-2">
        <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-white/90 dark:bg-zinc-900 border border-slate-200/50 dark:border-zinc-800/70">
          <Search size={12} className="text-slate-400 shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search chats…"
            className="w-full bg-transparent text-xs text-slate-700 dark:text-zinc-200 placeholder-slate-400 outline-none"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-2 pb-3 space-y-4">
        {groups.length === 0 ? (
          <div className="text-[11px] text-slate-400 dark:text-zinc-500 text-center py-8 px-3">
            No conversations yet
          </div>
        ) : (
          groups.map((group) => (
            <div key={group.label} className="space-y-0.5">
              <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400/90 dark:text-zinc-500">
                {group.label}
              </div>
              {group.items.map((c) => {
                const active = c.id === activeId;
                return (
                  <div
                    key={c.id}
                    onClick={() => onSelect(c.id)}
                    className={cn(
                      "group flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-[12.5px] cursor-pointer transition-colors",
                      active
                        ? "bg-slate-200/75 dark:bg-zinc-800/90 text-slate-900 dark:text-zinc-100 font-medium"
                        : "text-slate-600 dark:text-zinc-400 hover:bg-slate-200/45 dark:hover:bg-zinc-900",
                    )}
                  >
                    <MessageSquare size={12} className="shrink-0 opacity-50" />
                    <span className="flex-1 truncate">{c.title || "New chat"}</span>
                    <div
                      className="hidden group-hover:flex items-center gap-0.5 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => onTogglePin(c.id)}
                        title={c.pinned ? "Unpin" : "Pin"}
                        className="p-1 rounded-md hover:bg-slate-300/60 dark:hover:bg-zinc-700 text-slate-500 cursor-pointer"
                      >
                        <Pin size={11} className={c.pinned ? "text-brand-500" : ""} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onExport(c)}
                        title="Export .txt"
                        className="p-1 rounded-md hover:bg-slate-300/60 dark:hover:bg-zinc-700 text-slate-500 cursor-pointer"
                      >
                        <Download size={11} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(c.id)}
                        title="Delete"
                        className="p-1 rounded-md hover:bg-rose-500/15 text-slate-500 hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 size={11} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
