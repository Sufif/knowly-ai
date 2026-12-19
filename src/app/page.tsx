"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AppProvider } from "@/store/AppProvider";
import { AppShell } from "@/components/app/AppShell";
import { Intro } from "@/components/intro/Intro";

const INTRO_KEY = "knowly.intro";

function Root() {
  const [phase, setPhase] = useState<"boot" | "intro" | "app">("boot");

  useEffect(() => {
    const seen = sessionStorage.getItem(INTRO_KEY) === "1";
    setPhase(seen ? "app" : "intro");
  }, []);

  const enter = useCallback(() => {
    sessionStorage.setItem(INTRO_KEY, "1");
    setPhase("app");
  }, []);

  if (phase === "boot") {
    return <div className="fixed inset-0" style={{ background: "linear-gradient(180deg,#bfe0f3,#dff0fa 60%,#fbf7ee)" }} />;
  }

  return (
    <>
      <motion.div
        className="h-dvh"
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.8, delay: phase === "app" ? 0.05 : 0.2, ease: [0.22, 1, 0.36, 1] }}
      >
        <AppShell />
      </motion.div>
      <AnimatePresence>{phase === "intro" && <Intro key="intro" onEnter={enter} />}</AnimatePresence>
    </>
  );
}

export default function Page() {
  return (
    <AppProvider>
      <Root />
    </AppProvider>
  );
}
