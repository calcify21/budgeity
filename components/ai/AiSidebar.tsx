import React, { useState } from "react";
import {
  Plus,
  Search,
  Pin,
  PinOff,
  Trash2,
  Download,
  Bug,
  MessageSquare,
} from "lucide-react";
import { cn } from "../../utils";
import Tooltip from "../Tooltip";
import type { AiConversation } from "./types";

interface AiSidebarProps {
  conversations: AiConversation[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNewChat: () => void;
  onTogglePin: (id: string) => void;
  onDelete: (id: string) => void;
  onExport: (conv: AiConversation) => void;
  onExportDebug?: (conv: AiConversation) => void;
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
  onExportDebug,
}) => {
  const [search, setSearch] = useState("");

  const filtered = conversations
    .filter((c) => c.title.toLowerCase().includes(search.toLowerCase().trim()))
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

  const groups = groupConversations(filtered);

  return (
    <div className="h-full flex flex-col bg-slate-50/70 dark:bg-zinc-950/80 border-r border-slate-200/50 dark:border-zinc-800/60 w-[264px] shrink-0">
      <div className="p-3">
        <button
          type="button"
          onClick={onNewChat}
          className="w-full flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-900 text-xs font-semibold transition-all active:scale-[0.98] cursor-pointer shadow-sm"
        >
          <Plus size={15} />
          <span>New chat</span>
        </button>
      </div>

      <div className="px-3 pb-2.5">
        <div className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-white/80 dark:bg-zinc-900/90 border border-slate-200/50 dark:border-zinc-800/60 focus-within:border-slate-300 dark:focus-within:border-zinc-700 transition-colors">
          <Search size={14} className="text-slate-400 shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search chats…"
            className="w-full bg-transparent text-xs text-slate-700 dark:text-zinc-200 placeholder-slate-400 outline-none"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-2 pb-4 space-y-4">
        {groups.length === 0 ? (
          <div className="text-xs text-slate-400 dark:text-zinc-500 text-center py-8 px-3">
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
                      "group flex items-center gap-2 px-2.5 py-2 rounded-xl text-[12.5px] cursor-pointer transition-all duration-150",
                      active
                        ? "bg-slate-200/80 dark:bg-zinc-800/90 text-slate-900 dark:text-zinc-100 font-medium"
                        : "text-slate-600 dark:text-zinc-400 hover:bg-slate-200/45 dark:hover:bg-zinc-900",
                    )}
                  >
                    {c.pinned ? (
                      <Pin
                        size={14}
                        className="shrink-0 text-brand-500 fill-brand-500/20"
                      />
                    ) : (
                      <MessageSquare size={14} className="shrink-0 opacity-60" />
                    )}
                    <span className="flex-1 truncate">{c.title || "New chat"}</span>
                    <div
                      className="hidden group-hover:flex items-center gap-0.5 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Tooltip
                        content={c.pinned ? "Unpin" : "Pin"}
                        side="top"
                        className="w-auto h-auto inline-flex"
                      >
                        <button
                          type="button"
                          onClick={() => onTogglePin(c.id)}
                          className={cn(
                            "p-1 rounded-md hover:bg-slate-300/60 dark:hover:bg-zinc-700 cursor-pointer",
                            c.pinned ? "text-brand-500" : "text-slate-500 dark:text-zinc-400",
                          )}
                        >
                          {c.pinned ? <PinOff size={13} /> : <Pin size={13} />}
                        </button>
                      </Tooltip>
                      <Tooltip
                        content="Export .txt"
                        side="top"
                        className="w-auto h-auto inline-flex"
                      >
                        <button
                          type="button"
                          onClick={() => onExport(c)}
                          className="p-1 rounded-md hover:bg-slate-300/60 dark:hover:bg-zinc-700 text-slate-500 dark:text-zinc-400 cursor-pointer"
                        >
                          <Download size={13} />
                        </button>
                      </Tooltip>
                      {onExportDebug && (
                        <Tooltip
                          content="Debug export (.txt)"
                          side="top"
                          className="w-auto h-auto inline-flex"
                        >
                          <button
                            type="button"
                            onClick={() => onExportDebug(c)}
                            className="p-1 rounded-md hover:bg-amber-500/15 text-amber-600/90 dark:text-amber-400 cursor-pointer"
                          >
                            <Bug size={13} />
                          </button>
                        </Tooltip>
                      )}
                      <Tooltip
                        content="Delete"
                        side="top"
                        className="w-auto h-auto inline-flex"
                      >
                        <button
                          type="button"
                          onClick={() => onDelete(c.id)}
                          className="p-1 rounded-md hover:bg-rose-500/15 text-slate-500 dark:text-zinc-400 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 size={13} />
                        </button>
                      </Tooltip>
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
