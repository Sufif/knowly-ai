"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  BookOpen,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Plus,
  Search,
  Settings as SettingsIcon,
  Trash2,
  X,
} from "lucide-react";
import { useApp } from "@/store/AppProvider";
import { Logo, LogoMark } from "@/components/ui/Logo";
import { Dialog, GhostButton } from "@/components/ui/Dialog";
import { cn, dayBucket } from "@/lib/utils";
import type { Conversation } from "@/lib/types";

const BUCKETS = ["Today", "Yesterday", "Previous 7 days", "Earlier"];

export function Sidebar({ mobile = false }: { mobile?: boolean }) {
  const {
    conversations,
    activeConversation,
    view,
    setView,
    newChat,
    selectConversation,
    renameConversation,
    deleteConversation,
    documents,
    sidebarCollapsed,
    toggleSidebar,
    setMobileNavOpen,
    apiStatus,
  } = useApp();
  const collapsed = sidebarCollapsed && !mobile;
  const [query, setQuery] = useState("");
  const [renaming, setRenaming] = useState<Conversation | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [deleting, setDeleting] = useState<Conversation | null>(null);

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = conversations
      .filter((c) => c.messages.length > 0)
      .filter(
        (c) =>
          !q ||
          c.title.toLowerCase().includes(q) ||
          c.messages.some((m) => m.content.toLowerCase().includes(q)),
      )
      .sort((a, b) => b.updatedAt - a.updatedAt);
    return BUCKETS.map((b) => ({ label: b, items: list.filter((c) => dayBucket(c.updatedAt) === b) })).filter(
      (g) => g.items.length,
    );
  }, [conversations, query]);

  const readyDocs = documents.filter((d) => d.status === "ready").length;

  const navBtn = (active: boolean) =>
    cn(
      "focus-ring group flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-semibold transition",
      active ? "bg-white text-ocean-700 shadow-sm" : "text-ink-soft hover:bg-white/60 hover:text-ink",
      collapsed && "justify-center px-0",
    );

  return (
    <div className="flex h-full flex-col gap-3 p-3">
      {/* top */}
      <div className={cn("flex items-center", collapsed ? "flex-col gap-3" : "justify-between pl-1")}>
        {collapsed ? <LogoMark size={36} /> : <Logo />}
        {mobile ? (
          <button
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close menu"
            className="focus-ring rounded-full p-2 text-ink-soft hover:bg-white/70"
          >
            <X className="h-5 w-5" />
          </button>
        ) : (
          <button
            onClick={toggleSidebar}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="focus-ring rounded-full p-2 text-ink-soft transition hover:bg-white/70 hover:text-ink"
          >
            {collapsed ? <PanelLeftOpen className="h-[18px] w-[18px]" /> : <PanelLeftClose className="h-[18px] w-[18px]" />}
          </button>
        )}
      </div>

      <button
        onClick={newChat}
        title="New chat"
        className={cn(
          "btn-primary focus-ring flex items-center justify-center gap-2 rounded-2xl py-3 text-sm font-semibold",
          collapsed && "mx-auto h-11 w-11 p-0",
        )}
      >
        <Plus className="h-[18px] w-[18px]" />
        {!collapsed && "New Chat"}
      </button>

      {!collapsed && (
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search conversations"
            aria-label="Search conversations"
            className="focus-ring w-full rounded-2xl border border-white/80 bg-white/55 py-2.5 pl-10 pr-8 text-sm placeholder:text-ink-faint focus:bg-white"
          />
          {query && (
            <button onClick={() => setQuery("")} aria-label="Clear search" className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-faint hover:text-ink">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      )}

      {/* history */}
      <div className="scroll-soft -mx-1 min-h-0 flex-1 overflow-y-auto px-1">
        {collapsed ? (
          <div className="flex flex-col items-center gap-1.5 pt-1">
            {conversations
              .filter((c) => c.messages.length)
              .sort((a, b) => b.updatedAt - a.updatedAt)
              .slice(0, 8)
              .map((c) => (
                <button
                  key={c.id}
                  title={c.title}
                  onClick={() => selectConversation(c.id)}
                  className={cn(
                    "focus-ring flex h-10 w-10 items-center justify-center rounded-xl transition",
                    activeConversation?.id === c.id && view === "chat" ? "bg-white text-ocean-700 shadow-sm" : "text-ink-soft hover:bg-white/60",
                  )}
                >
                  <MessageSquare className="h-4 w-4" />
                </button>
              ))}
          </div>
        ) : groups.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-ocean-300/70 bg-white/40 px-4 py-6 text-center text-sm text-ink-soft">
            {query ? "No conversations match your search." : "No conversations yet. Ask your first question!"}
          </div>
        ) : (
          groups.map((g) => (
            <div key={g.label} className="mb-3">
              <p className="px-3 pb-1 pt-2 text-[0.68rem] font-bold uppercase tracking-[0.16em] text-ink-faint">{g.label}</p>
              <ul className="space-y-0.5">
                {g.items.map((c) => {
                  const active = activeConversation?.id === c.id && view === "chat";
                  return (
                    <motion.li layout key={c.id} className="group relative">
                      <button
                        onClick={() => selectConversation(c.id)}
                        className={cn(
                          "focus-ring flex w-full items-center gap-2.5 rounded-xl py-2.5 pl-3 pr-16 text-left text-sm transition",
                          active ? "bg-white font-semibold text-ink shadow-sm" : "text-ink-soft hover:bg-white/60 hover:text-ink",
                        )}
                      >
                        <MessageSquare className={cn("h-4 w-4 shrink-0", active && "text-ocean-600")} />
                        <span className="truncate">{c.title}</span>
                      </button>
                      <div className="absolute right-1.5 top-1/2 flex -translate-y-1/2 gap-0.5 opacity-100 transition md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100">
                        <button
                          aria-label={`Rename ${c.title}`}
                          onClick={() => {
                            setRenaming(c);
                            setRenameValue(c.title);
                          }}
                          className="focus-ring rounded-lg p-1.5 text-ink-faint hover:bg-ink/5 hover:text-ink"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          aria-label={`Delete ${c.title}`}
                          onClick={() => setDeleting(c)}
                          className="focus-ring rounded-lg p-1.5 text-ink-faint hover:bg-coral/10 hover:text-coral"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </motion.li>
                  );
                })}
              </ul>
            </div>
          ))
        )}
      </div>

      {/* bottom nav */}
      <div className="space-y-1 border-t border-white/70 pt-3">
        <button onClick={() => setView("library")} className={navBtn(view === "library")} title="Knowledge Library">
          <BookOpen className="h-[18px] w-[18px] shrink-0" />
          {!collapsed && (
            <>
              <span className="flex-1 text-left">Knowledge Library</span>
              <span className="rounded-full bg-leaf-100 px-2 py-0.5 text-xs font-bold text-leaf-600">{readyDocs}</span>
            </>
          )}
        </button>
        <button onClick={() => setView("settings")} className={navBtn(view === "settings")} title="Settings">
          <SettingsIcon className="h-[18px] w-[18px] shrink-0" />
          {!collapsed && <span className="flex-1 text-left">Settings</span>}
        </button>
        {!collapsed && (
          <div className="flex items-center gap-2 px-3 pt-1 text-xs text-ink-faint">
            <span
              className={cn(
                "h-2 w-2 rounded-full",
                apiStatus === "online" ? "bg-leaf-500" : apiStatus === "offline" ? "bg-coral" : apiStatus === "checking" ? "animate-pulse bg-sun" : "bg-sun",
              )}
            />
            {apiStatus === "demo" && "Demo mode · no backend"}
            {apiStatus === "checking" && "Checking backend…"}
            {apiStatus === "online" && "Backend connected"}
            {apiStatus === "offline" && "Backend unreachable"}
          </div>
        )}
      </div>

      {/* dialogs */}
      <Dialog
        open={!!renaming}
        onClose={() => setRenaming(null)}
        title="Rename conversation"
        footer={
          <>
            <GhostButton onClick={() => setRenaming(null)}>Cancel</GhostButton>
            <button
              className="btn-primary focus-ring rounded-full px-5 py-2 text-sm font-semibold"
              disabled={!renameValue.trim()}
              onClick={() => {
                if (renaming) renameConversation(renaming.id, renameValue);
                setRenaming(null);
              }}
            >
              Save
            </button>
          </>
        }
      >
        <input
          autoFocus
          value={renameValue}
          maxLength={80}
          onChange={(e) => setRenameValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && renameValue.trim() && renaming) {
              renameConversation(renaming.id, renameValue);
              setRenaming(null);
            }
          }}
          aria-label="Conversation title"
          className="focus-ring w-full rounded-2xl border border-ocean-300/60 bg-white px-4 py-3 text-sm"
        />
      </Dialog>
      <Dialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Delete conversation?"
        description={deleting ? `“${deleting.title}” and all of its messages will be permanently removed.` : ""}
        footer={
          <>
            <GhostButton onClick={() => setDeleting(null)}>Cancel</GhostButton>
            <GhostButton
              danger
              onClick={() => {
                if (deleting) deleteConversation(deleting.id);
                setDeleting(null);
              }}
            >
              Delete
            </GhostButton>
          </>
        }
      />
    </div>
  );
}
