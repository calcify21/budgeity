import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  Search,
  Pin,
  PinOff,
  Trash2,
  Download,
  Bug,
  MessageSquare,
  X,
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
  onCloseMobile?: () => void;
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
  onCloseMobile,
}) => {
  const [search, setSearch] = useState("");

  const filtered = conversations
    .filter((c) => c.title.toLowerCase().includes(search.toLowerCase().trim()))
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

  const groups = groupConversations(filtered);

  return (
    <div className="h-full w-full flex flex-col bg-slate-50/85 dark:bg-zinc-950/90 backdrop-blur-md border-r border-slate-200/60 dark:border-zinc-800/70">
      <div className="p-3 flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onNewChat}
          className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-900 text-xs font-semibold transition-all active:scale-[0.98] cursor-pointer shadow-sm"
        >
          <Plus size={15} />
          <span>New chat</span>
        </button>
        {onCloseMobile && (
          <Tooltip content="Close" side="bottom" className="lg:hidden w-auto h-auto inline-flex shrink-0">
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close chats sidebar"
              className="p-2.5 rounded-xl bg-slate-200/70 dark:bg-zinc-900 text-slate-600 dark:text-zinc-300 hover:bg-slate-300/70 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <X size={15} />
            </button>
          </Tooltip>
        )}
      </div>

      <div className="px-3 pb-2.5 shrink-0">
        <div className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-white/90 dark:bg-zinc-900 border border-slate-200/60 dark:border-zinc-800/70 focus-within:border-brand-400/60 dark:focus-within:border-brand-500/50 transition-colors">
          <Search size={14} className="text-slate-400 shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search chats…"
            className="w-full bg-transparent text-xs text-slate-700 dark:text-zinc-200 placeholder-slate-400 outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer"
            >
              <X size={12} />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-2 pb-4 space-y-4">
        {groups.length === 0 ? (
          <div className="text-xs text-slate-400 dark:text-zinc-500 text-center py-8 px-3">
            {search ? "No matching chats" : "No conversations yet"}
          </div>
        ) : (
          groups.map((group) => (
            <div key={group.label} className="space-y-0.5">
              <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400/90 dark:text-zinc-500">
                {group.label}
              </div>
              <AnimatePresence initial={false}>
                {group.items.map((c) => {
                  const active = c.id === activeId;
                  return (
                    <motion.div
                      key={c.id}
                      layout
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.16, ease: "easeOut" }}
                      onClick={() => onSelect(c.id)}
                      className={cn(
                        "group flex items-center gap-2 px-2.5 py-2 rounded-xl text-[12.5px] cursor-pointer transition-colors duration-150",
                        active
                          ? "bg-slate-200/85 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 font-medium"
                          : "text-slate-600 dark:text-zinc-400 hover:bg-slate-200/45 dark:hover:bg-zinc-900",
                      )}
                    >
                      {c.pinned ? (
                        <Pin
                          size={13}
                          className="shrink-0 text-brand-500 fill-brand-500/20"
                        />
                      ) : (
                        <MessageSquare size={13} className="shrink-0 opacity-60" />
                      )}
                      <span className="flex-1 truncate">{c.title || "New chat"}</span>
                      <div
                        className={cn(
                          "flex items-center gap-0.5 shrink-0 transition-opacity",
                          active
                            ? "opacity-100"
                            : "opacity-75 lg:opacity-0 lg:group-hover:opacity-100",
                        )}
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
                              "p-1 rounded-md hover:bg-slate-300/60 dark:hover:bg-zinc-700 cursor-pointer transition-colors",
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
                            className="p-1 rounded-md hover:bg-slate-300/60 dark:hover:bg-zinc-700 text-slate-500 dark:text-zinc-400 cursor-pointer transition-colors"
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
                              className="p-1 rounded-md hover:bg-amber-500/15 text-amber-600/90 dark:text-amber-400 cursor-pointer transition-colors"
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
                            className="p-1 rounded-md hover:bg-rose-500/15 text-slate-500 dark:text-zinc-400 hover:text-rose-500 cursor-pointer transition-colors"
                          >
                            <Trash2 size={13} />
                          </button>
                        </Tooltip>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
