"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, FileText, SearchX, ShieldCheck } from "lucide-react";
import type { Message } from "@/lib/types";
import { cn } from "@/lib/utils";

export function GroundingBadge({ message }: { message: Message }) {
  if (message.grounded === true) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-leaf-100 px-2.5 py-1 text-[0.72rem] font-bold text-leaf-600">
        <ShieldCheck className="h-3.5 w-3.5" /> Grounded in your documents
      </span>
    );
  }
  if (message.grounded === false) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-sun/25 px-2.5 py-1 text-[0.72rem] font-bold text-[#8a6a10]">
        <SearchX className="h-3.5 w-3.5" /> Not enough information in the knowledge base
      </span>
    );
  }
  return null;
}

export function SourceCards({ message }: { message: Message }) {
  const sources = message.sources ?? [];
  const [open, setOpen] = useState<number | null>(null);

  if (message.grounded === false) {
    return (
      <div className="mt-3 rounded-2xl border border-dashed border-sun/70 bg-sun/10 px-4 py-3 text-xs leading-relaxed text-[#7a5d0e]">
        No document passages were found to support this answer, so no sources are cited. Treat it as unverified.
      </div>
    );
  }
  if (!sources.length) return null;

  return (
    <div className="mt-4">
      <p className="mb-2 flex items-center gap-2 text-[0.7rem] font-bold uppercase tracking-[0.16em] text-ink-faint">
        Sources · {sources.length}
        {message.demo && <span className="rounded-full bg-sun/30 px-2 py-px text-[0.6rem] tracking-wider text-[#8a6a10]">Demo sample</span>}
      </p>
      <div className="grid gap-2">
        {sources.map((s, i) => {
          const isOpen = open === i;
          return (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08 * i }}
              className={cn(
                "overflow-hidden rounded-2xl border bg-white/80 transition",
                isOpen ? "border-ocean-300 shadow-md" : "border-ocean-100 hover:border-ocean-300 hover:shadow-sm",
              )}
            >
              <button
                onClick={() => setOpen(isOpen ? null : i)}
                aria-expanded={isOpen}
                className="focus-ring flex w-full items-center gap-3 px-3.5 py-2.5 text-left"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-coral/10 text-coral">
                  <FileText className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.82rem] font-semibold">{s.filename}</span>
                  <span className="block text-[0.72rem] text-ink-faint">
                    {s.page ? `Page ${s.page}` : "Page not specified"}
                  </span>
                </span>
                <span className="rounded-full bg-ocean-100 px-2 py-0.5 text-[0.68rem] font-bold text-ocean-700">[{i + 1}]</span>
                <ChevronDown className={cn("h-4 w-4 text-ink-faint transition-transform", isOpen && "rotate-180")} />
              </button>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25 }}
                  >
                    <blockquote className="mx-3.5 mb-3.5 rounded-xl border-l-[3px] border-ocean-500 bg-sky-100 px-3.5 py-2.5 text-[0.82rem] italic leading-relaxed text-ink-soft">
                      “{s.snippet || "No snippet returned."}”
                    </blockquote>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
