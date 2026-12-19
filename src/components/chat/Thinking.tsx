"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

const PHRASES = ["Searching your knowledge…", "Reading relevant pages…", "Connecting the ideas…", "Composing an answer…"];

export function Thinking() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((x) => (x + 1) % PHRASES.length), 1500);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="flex items-center gap-3 py-1" role="status" aria-live="polite">
      <div className="flex items-end gap-1" aria-hidden>
        {[0, 1, 2].map((d) => (
          <span
            key={d}
            className="h-2 w-2 animate-dot rounded-full bg-ocean-500"
            style={{ animationDelay: `${d * 0.16}s` }}
          />
        ))}
      </div>
      <div className="relative h-5 overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.span
            key={i}
            initial={{ y: 12, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -12, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="shimmer-text block text-sm font-medium"
          >
            {PHRASES[i]}
          </motion.span>
        </AnimatePresence>
      </div>
    </div>
  );
}
