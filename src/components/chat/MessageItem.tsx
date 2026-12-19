"use client";

import { memo, useState } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, Check, Copy, RefreshCw } from "lucide-react";
import type { Message } from "@/lib/types";
import { LogoMark } from "@/components/ui/Logo";
import { Markdown } from "./Markdown";
import { GroundingBadge, SourceCards } from "./SourceCards";
import { Thinking } from "./Thinking";
import { copyText, formatTime } from "@/lib/utils";

interface Props {
  message: Message;
  canRegenerate: boolean;
  onRegenerate: (id: string) => void;
  onCopied: () => void;
}

export const MessageItem = memo(function MessageItem({ message, canRegenerate, onRegenerate, onCopied }: Props) {
  const [copied, setCopied] = useState(false);

  if (message.role === "user") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 14, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 380, damping: 30 }}
        className="flex justify-end"
      >
        <div className="max-w-[88%] sm:max-w-[75%]">
          <div className="whitespace-pre-wrap break-words rounded-[1.5rem] rounded-br-lg bg-gradient-to-br from-ocean-500 to-ocean-700 px-5 py-3 text-[0.95rem] leading-relaxed text-white shadow-[0_10px_28px_-12px_rgba(31,95,149,0.7)]">
            {message.content}
          </div>
          <p className="mt-1 pr-2 text-right text-[0.68rem] text-ink-faint">{formatTime(message.createdAt)}</p>
        </div>
      </motion.div>
    );
  }

  const pending = message.status === "pending";
  const failed = message.status === "error";

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 380, damping: 30 }}
      className="flex gap-3"
    >
      <div className="mt-1 hidden shrink-0 sm:block">
        <LogoMark size={34} />
      </div>
      <div className="min-w-0 flex-1 sm:max-w-[88%]">
        <div
          className={
            failed
              ? "rounded-[1.5rem] rounded-tl-lg border border-coral/30 bg-coral/5 px-5 py-4"
              : "glass rounded-[1.5rem] rounded-tl-lg px-5 py-4"
          }
        >
          {pending && <Thinking />}
          {failed && (
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-coral" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-coral">
                  {message.error === "Generation stopped." ? "Generation stopped" : "Something went wrong"}
                </p>
                <p className="mt-0.5 break-words text-sm text-ink-soft">{message.error}</p>
                {canRegenerate && (
                  <button
                    onClick={() => onRegenerate(message.id)}
                    className="focus-ring mt-3 inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-xs font-semibold shadow-sm transition hover:shadow"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Try again
                  </button>
                )}
              </div>
            </div>
          )}
          {message.status === "done" && (
            <>
              {message.demo && (
                <p className="mb-2 inline-block rounded-full bg-sun/25 px-2.5 py-0.5 text-[0.65rem] font-bold uppercase tracking-wider text-[#8a6a10]">
                  Demo response · backend not connected
                </p>
              )}
              <Markdown content={message.content} />
              {(message.grounded !== undefined) && (
                <div className="mt-4">
                  <GroundingBadge message={message} />
                </div>
              )}
              <SourceCards message={message} />
            </>
          )}
        </div>

        {message.status === "done" && (
          <div className="mt-1.5 flex items-center gap-1 pl-2">
            <button
              onClick={async () => {
                if (await copyText(message.content)) {
                  setCopied(true);
                  onCopied();
                  setTimeout(() => setCopied(false), 1600);
                }
              }}
              className="focus-ring flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-semibold text-ink-soft transition hover:bg-white/80 hover:text-ink"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-leaf-600" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Copied" : "Copy"}
            </button>
            {canRegenerate && (
              <button
                onClick={() => onRegenerate(message.id)}
                className="focus-ring flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-semibold text-ink-soft transition hover:bg-white/80 hover:text-ink"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Regenerate
              </button>
            )}
            <span className="ml-1 text-[0.68rem] text-ink-faint">{formatTime(message.createdAt)}</span>
          </div>
        )}
      </div>
    </motion.div>
  );
});
