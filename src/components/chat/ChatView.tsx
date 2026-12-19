"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown } from "lucide-react";
import { useApp } from "@/store/AppProvider";
import { MessageItem } from "./MessageItem";
import { Welcome } from "./Welcome";
import { Composer } from "./Composer";

export function ChatView() {
  const { activeConversation, sendMessage, regenerate, pushToast, isGenerating } = useApp();
  const [draft, setDraft] = useState("");
  const [atBottom, setAtBottom] = useState(true);
  const scroller = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const messages = activeConversation?.messages ?? [];
  const lastMsg = messages[messages.length - 1];
  const lastAssistantId = [...messages].reverse().find((m) => m.role === "assistant")?.id;

  // auto-scroll to newest message
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, lastMsg?.status, activeConversation?.id]);

  // focus composer when conversation changes
  useEffect(() => {
    if (window.matchMedia("(min-width: 768px)").matches) textareaRef.current?.focus();
  }, [activeConversation?.id]);

  const onScroll = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    setAtBottom(el.scrollHeight - el.scrollTop - el.clientHeight < 120);
  }, []);

  const submit = () => {
    sendMessage(draft);
    setDraft("");
  };

  const pick = (prompt: string, doSubmit: boolean) => {
    if (doSubmit) {
      sendMessage(prompt);
    } else {
      setDraft(prompt);
      requestAnimationFrame(() => {
        const el = textareaRef.current;
        el?.focus();
        el?.setSelectionRange(prompt.length, prompt.length);
      });
    }
  };

  return (
    <div className="flex h-full flex-col">
      <div ref={scroller} onScroll={onScroll} className="scroll-soft relative min-h-0 flex-1 overflow-y-auto rounded-[1.6rem]" aria-live="polite">
        {messages.length === 0 ? (
          <Welcome onPick={pick} />
        ) : (
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-2 pb-6 pt-4 sm:px-4">
            {messages.map((m) => (
              <MessageItem
                key={m.id}
                message={m}
                canRegenerate={m.id === lastAssistantId && !isGenerating}
                onRegenerate={regenerate}
                onCopied={() => pushToast("success", "Answer copied to clipboard")}
              />
            ))}
            <div ref={endRef} />
          </div>
        )}

        <AnimatePresence>
          {!atBottom && messages.length > 0 && (
            <motion.button
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              onClick={() => endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" })}
              aria-label="Scroll to latest message"
              className="glass-strong focus-ring sticky bottom-3 left-1/2 z-10 mx-auto flex h-10 w-10 -translate-x-1/2 items-center justify-center rounded-full"
            >
              <ArrowDown className="h-4 w-4" />
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      <div className="mx-auto w-full max-w-3xl shrink-0 pb-[env(safe-area-inset-bottom)] pt-2 sm:px-2">
        <Composer value={draft} onChange={setDraft} onSend={submit} textareaRef={textareaRef} />
      </div>
    </div>
  );
}
