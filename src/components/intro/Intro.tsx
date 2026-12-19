"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, ChevronsRight } from "lucide-react";
import { LogoMark } from "@/components/ui/Logo";

const IslandScene = dynamic(() => import("./IslandScene"), { ssr: false });

function webglAvailable() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export function Intro({ onEnter }: { onEnter: () => void }) {
  const progress = useRef(0);
  const [shown, setShown] = useState(0);
  const [gl, setGl] = useState(false);
  const entered = useRef(false);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const touchY = useRef<number | null>(null);

  useEffect(() => setGl(webglAvailable()), []);

  const enter = useCallback(() => {
    if (entered.current) return;
    entered.current = true;
    progress.current = 1;
    setShown(1);
    onEnter();
  }, [onEnter]);

  const nudge = useCallback(
    (delta: number) => {
      if (entered.current) return;
      progress.current = Math.min(1, Math.max(0, progress.current + delta));
      setShown(progress.current);
      if (progress.current >= 1) return enter();
      if (resetTimer.current) clearTimeout(resetTimer.current);
      resetTimer.current = setTimeout(() => {
        progress.current = 0;
        setShown(0);
      }, 1400);
    },
    [enter],
  );

  useEffect(() => {
    const onWheel = (e: WheelEvent) => nudge(e.deltaY / 700);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown" || e.key === "PageDown" || e.key === "Escape") enter();
    };
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      if (resetTimer.current) clearTimeout(resetTimer.current);
    };
  }, [nudge, enter]);

  const fade = Math.max(0, 1 - shown * 1.5);

  return (
    <motion.div
      className="fixed inset-0 z-50 overflow-hidden"
      style={{ background: "linear-gradient(180deg,#bfe0f3 0%,#dff0fa 45%,#8fc3e6 100%)", touchAction: "none" }}
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.12, filter: "blur(10px)" }}
      transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
      onTouchStart={(e) => (touchY.current = e.touches[0].clientY)}
      onTouchMove={(e) => {
        if (touchY.current == null) return;
        const dy = touchY.current - e.touches[0].clientY;
        touchY.current = e.touches[0].clientY;
        nudge(dy / 260);
      }}
      onTouchEnd={() => (touchY.current = null)}
    >
      {gl && <IslandScene progress={progress} />}

      {/* top veil for legibility */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[62%]"
        style={{ background: "linear-gradient(180deg, rgba(232,244,251,0.92) 0%, rgba(232,244,251,0.55) 55%, rgba(232,244,251,0) 100%)" }}
      />

      {/* brand bar */}
      <motion.header
        initial={{ opacity: 0, y: -14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.7 }}
        className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-5 py-5 sm:px-10"
      >
        <div className="glass flex items-center gap-2.5 rounded-full py-1.5 pl-1.5 pr-4">
          <LogoMark size={32} />
          <span className="font-display text-lg font-semibold text-ink">
            KNOWLY <span className="text-ocean-600">AI</span>
          </span>
        </div>
        <button
          onClick={enter}
          className="glass focus-ring group flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold text-ink transition hover:bg-white"
        >
          Skip Intro
          <ChevronsRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
        </button>
      </motion.header>

      {/* headline */}
      <div
        className="relative z-10 mx-auto flex h-full max-w-5xl flex-col items-center px-6 pt-[17vh] text-center sm:pt-[15vh]"
        style={{ opacity: fade, transform: `translateY(${-shown * 50}px)`, transition: "opacity .3s, transform .3s" }}
      >
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.7 }}
          className="mb-4 rounded-full border border-white/80 bg-white/60 px-4 py-1.5 text-[0.72rem] font-semibold uppercase tracking-[0.22em] text-ocean-700 backdrop-blur"
        >
          Your Knowledge. Your AI. Your Conversation.
        </motion.p>
        <motion.h1
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          className="font-display text-balance text-[2.6rem] font-medium leading-[1.04] text-ink sm:text-6xl lg:text-7xl"
        >
          Meet Your New <br className="hidden sm:block" />
          <span className="italic text-ocean-600">Knowledge</span> Companion.
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.75, duration: 0.8 }}
          className="mt-5 max-w-xl text-balance text-base text-ink-soft sm:text-lg"
        >
          Ask anything. Upload your knowledge. Get intelligent answers.
        </motion.p>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.95, duration: 0.8 }}
          className="mt-7 flex flex-wrap items-center justify-center gap-3"
        >
          <button onClick={enter} className="btn-primary focus-ring flex items-center gap-2 rounded-full px-7 py-3.5 text-[0.95rem] font-semibold">
            Start chatting <ArrowRight className="h-4 w-4" />
          </button>
        </motion.div>
      </div>

      {/* scroll indicator */}
      <motion.button
        onClick={enter}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.4, duration: 0.8 }}
        aria-label="Scroll to enter the app"
        className="focus-ring absolute bottom-6 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-white drop-shadow"
        style={{ opacity: fade }}
      >
        <span>Scroll to enter</span>
        <span className="relative flex h-9 w-5 justify-center rounded-full border-2 border-white/90 pt-1.5">
          <span className="h-1.5 w-1 animate-scroll rounded-full bg-white" />
        </span>
      </motion.button>
    </motion.div>
  );
}
