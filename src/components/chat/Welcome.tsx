"use client";

import { motion } from "framer-motion";
import { FileSearch, FileText, Lightbulb, MessageCircleQuestion, type LucideIcon } from "lucide-react";
import { LogoMark } from "@/components/ui/Logo";

interface Suggestion {
  title: string;
  hint: string;
  icon: LucideIcon;
  tint: string;
  prompt: string;
  /** submit immediately, or only fill the composer */
  submit: boolean;
}

const SUGGESTIONS: Suggestion[] = [
  {
    title: "Explain a complex concept",
    hint: "Break an idea down step by step",
    icon: Lightbulb,
    tint: "bg-sun/25 text-[#8a6a10]",
    prompt: "Explain backpropagation in simple terms, step by step.",
    submit: true,
  },
  {
    title: "Summarize a document",
    hint: "Get the key ideas in seconds",
    icon: FileText,
    tint: "bg-ocean-100 text-ocean-700",
    prompt: "Summarize the key ideas of Fundamentals of Deep Learning.",
    submit: true,
  },
  {
    title: "Find important information",
    hint: "Locate facts across your sources",
    icon: FileSearch,
    tint: "bg-leaf-100 text-leaf-600",
    prompt: "What are the most important techniques to prevent overfitting?",
    submit: true,
  },
  {
    title: "Ask a question about my PDF",
    hint: "Start typing your own question",
    icon: MessageCircleQuestion,
    tint: "bg-coral/10 text-coral",
    prompt: "According to the document, ",
    submit: false,
  },
];

export function Welcome({ onPick }: { onPick: (prompt: string, submit: boolean) => void }) {
  return (
    <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col items-center justify-center px-4 py-8 text-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 18 }}
        className="animate-bob"
      >
        <LogoMark size={72} className="drop-shadow-[0_14px_20px_rgba(31,95,149,0.35)]" />
      </motion.div>
      <motion.h2
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.6 }}
        className="font-display mt-6 text-balance text-4xl font-medium leading-tight sm:text-5xl"
      >
        What would you like to <span className="italic text-ocean-600">know</span> today?
      </motion.h2>
      <motion.p
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.6 }}
        className="mt-3 max-w-lg text-balance text-[0.98rem] text-ink-soft"
      >
        Your documents, your questions, and intelligent answers — all in one place.
      </motion.p>

      <div className="mt-9 grid w-full gap-3 sm:grid-cols-2">
        {SUGGESTIONS.map((s, i) => (
          <motion.button
            key={s.title}
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 + i * 0.08, duration: 0.5 }}
            whileHover={{ y: -4 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onPick(s.prompt, s.submit)}
            className="glass focus-ring group flex items-center gap-4 rounded-3xl p-4 text-left transition-shadow hover:shadow-[0_20px_44px_-18px_rgba(31,95,149,0.5)]"
          >
            <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition group-hover:scale-110 ${s.tint}`}>
              <s.icon className="h-5 w-5" />
            </span>
            <span>
              <span className="block text-[0.95rem] font-semibold">{s.title}</span>
              <span className="block text-[0.8rem] text-ink-soft">{s.hint}</span>
            </span>
          </motion.button>
        ))}
      </div>
    </div>
  );
}
