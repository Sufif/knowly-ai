"use client";

import { useState } from "react";
import { BookOpen, Eraser, Menu, Pencil, SquarePen } from "lucide-react";
import { useApp } from "@/store/AppProvider";
import { LogoMark } from "@/components/ui/Logo";
import { Dialog, GhostButton } from "@/components/ui/Dialog";
import { cn } from "@/lib/utils";

export function Header() {
  const {
    view,
    setView,
    activeConversation,
    documents,
    settings,
    apiStatus,
    newChat,
    setMobileNavOpen,
    renameConversation,
    clearConversation,
  } = useApp();
  const [renameOpen, setRenameOpen] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);
  const [value, setValue] = useState("");

  const active = documents.filter((d) => d.enabled && d.status === "ready");
  const hasMessages = !!activeConversation && activeConversation.messages.length > 0;

  const title =
    view === "library"
      ? "Knowledge Library"
      : view === "settings"
        ? "Settings"
        : activeConversation && hasMessages
          ? activeConversation.title
          : "New conversation";

  const sourceLabel = !settings.useKnowledge
    ? "Knowledge off"
    : active.length === 0
      ? "No sources"
      : active.length === 1
        ? active[0].name.replace(/\.pdf$/i, "")
        : `${active.length} sources`;

  return (
    <header className="glass relative z-20 flex h-16 shrink-0 items-center gap-2 rounded-[1.4rem] px-3 sm:gap-3 sm:px-4">
      <button
        onClick={() => setMobileNavOpen(true)}
        aria-label="Open menu"
        className="focus-ring rounded-full p-2 text-ink-soft hover:bg-white/70 md:hidden"
      >
        <Menu className="h-5 w-5" />
      </button>
      <LogoMark size={30} className="md:hidden" />
      <span className="font-display hidden text-[1.05rem] font-semibold md:block">
        KNOWLY <span className="text-ocean-600">AI</span>
      </span>
      <span className="hidden h-5 w-px bg-ink/10 md:block" />

      <div className="min-w-0 flex-1">
        <h1 className="truncate text-sm font-semibold sm:text-[0.95rem]" title={title}>
          {title}
        </h1>
        <p className="hidden truncate text-xs text-ink-faint sm:block">Your Knowledge. Your AI. Your Conversation.</p>
      </div>

      <button
        onClick={() => setView("library")}
        title="Knowledge source — open library"
        className={cn(
          "focus-ring flex max-w-[11rem] items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition hover:bg-white sm:max-w-[15rem]",
          settings.useKnowledge && active.length
            ? "border-leaf-500/30 bg-leaf-100/80 text-leaf-600"
            : "border-ink/10 bg-white/60 text-ink-soft",
        )}
      >
        <BookOpen className="h-3.5 w-3.5 shrink-0" />
        <span className="truncate">{sourceLabel}</span>
        {apiStatus === "demo" && (
          <span className="hidden rounded-full bg-sun/30 px-1.5 py-px text-[0.6rem] font-bold uppercase tracking-wider text-[#8a6a10] sm:inline">
            Demo
          </span>
        )}
      </button>

      {view === "chat" && hasMessages && activeConversation && (
        <>
          <button
            onClick={() => {
              setValue(activeConversation.title);
              setRenameOpen(true);
            }}
            title="Rename conversation"
            aria-label="Rename conversation"
            className="focus-ring hidden rounded-full p-2 text-ink-soft transition hover:bg-white/80 hover:text-ink sm:block"
          >
            <Pencil className="h-[18px] w-[18px]" />
          </button>
          <button
            onClick={() => setClearOpen(true)}
            title="Clear conversation"
            aria-label="Clear conversation"
            className="focus-ring rounded-full p-2 text-ink-soft transition hover:bg-white/80 hover:text-ink"
          >
            <Eraser className="h-[18px] w-[18px]" />
          </button>
        </>
      )}
      <button
        onClick={newChat}
        title="New conversation"
        aria-label="New conversation"
        className="btn-primary focus-ring flex items-center gap-2 rounded-full p-2.5 text-sm font-semibold sm:px-4 sm:py-2"
      >
        <SquarePen className="h-4 w-4" />
        <span className="hidden sm:inline">New</span>
      </button>

      <Dialog
        open={renameOpen}
        onClose={() => setRenameOpen(false)}
        title="Rename conversation"
        footer={
          <>
            <GhostButton onClick={() => setRenameOpen(false)}>Cancel</GhostButton>
            <button
              disabled={!value.trim()}
              className="btn-primary focus-ring rounded-full px-5 py-2 text-sm font-semibold"
              onClick={() => {
                if (activeConversation) renameConversation(activeConversation.id, value);
                setRenameOpen(false);
              }}
            >
              Save
            </button>
          </>
        }
      >
        <input
          autoFocus
          value={value}
          maxLength={80}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && value.trim() && activeConversation) {
              renameConversation(activeConversation.id, value);
              setRenameOpen(false);
            }
          }}
          aria-label="Conversation title"
          className="focus-ring w-full rounded-2xl border border-ocean-300/60 bg-white px-4 py-3 text-sm"
        />
      </Dialog>
      <Dialog
        open={clearOpen}
        onClose={() => setClearOpen(false)}
        title="Clear this conversation?"
        description="All messages will be removed. The conversation itself stays in your history."
        footer={
          <>
            <GhostButton onClick={() => setClearOpen(false)}>Cancel</GhostButton>
            <GhostButton
              danger
              onClick={() => {
                if (activeConversation) clearConversation(activeConversation.id);
                setClearOpen(false);
              }}
            >
              Clear
            </GhostButton>
          </>
        }
      />
    </header>
  );
}
