"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useApp } from "@/store/AppProvider";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { ChatView } from "@/components/chat/ChatView";
import { LibraryView } from "@/components/library/LibraryView";
import { SettingsView } from "@/components/settings/SettingsView";
import { AmbientBackground } from "@/components/ui/AmbientBackground";
import { Toaster } from "@/components/ui/Toaster";

export function AppShell() {
  const { view, sidebarCollapsed, mobileNavOpen, setMobileNavOpen } = useApp();

  return (
    <div className="relative flex h-dvh w-full gap-3 overflow-hidden p-2 sm:p-3">
      <AmbientBackground />

      {/* desktop sidebar */}
      <motion.aside
        initial={false}
        animate={{ width: sidebarCollapsed ? 76 : 300 }}
        transition={{ type: "spring", stiffness: 300, damping: 34 }}
        className="glass hidden shrink-0 overflow-hidden rounded-[1.6rem] md:block"
        aria-label="Sidebar"
      >
        <Sidebar />
      </motion.aside>

      {/* mobile drawer */}
      <AnimatePresence>
        {mobileNavOpen && (
          <div className="fixed inset-0 z-40 md:hidden">
            <motion.div
              className="absolute inset-0 bg-ink/35 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileNavOpen(false)}
            />
            <motion.aside
              className="glass-strong absolute bottom-2 left-2 top-2 w-[84%] max-w-[330px] overflow-hidden rounded-[1.6rem]"
              initial={{ x: "-110%" }}
              animate={{ x: 0 }}
              exit={{ x: "-110%" }}
              transition={{ type: "spring", stiffness: 320, damping: 34 }}
            >
              <Sidebar mobile />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col gap-2 sm:gap-3">
        <Header />
        <main className="relative min-h-0 flex-1">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={view}
              className="absolute inset-0"
              initial={{ opacity: 0, y: 14, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -8, filter: "blur(4px)" }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              {view === "chat" && <ChatView />}
              {view === "library" && <LibraryView />}
              {view === "settings" && <SettingsView />}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
      <Toaster />
    </div>
  );
}
