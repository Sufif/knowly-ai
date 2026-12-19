"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { ApiStatus, Conversation, KnowDoc, Message, Settings, Toast, View } from "@/lib/types";
import { askQuestion, checkHealth, DEFAULT_API_URL, uploadDocument } from "@/lib/api";
import { DEMO_DOC_ID, DEMO_DOC_NAME } from "@/lib/demo";
import { countPdfPages, isPdf, uid } from "@/lib/utils";

const STORE_KEY = "knowly.v1";
const MAX_UPLOAD = 50 * 1024 * 1024;

const SEED_DOC: KnowDoc = {
  id: DEMO_DOC_ID,
  name: DEMO_DOC_NAME,
  size: null,
  pages: null,
  status: "ready",
  uploadedAt: Date.now(),
  enabled: true,
  demo: true,
  description:
    "Example document included with KNOWLY AI. In demo mode it is only a placeholder entry — it is not indexed until the FastAPI backend is connected.",
};

interface Persisted {
  conversations: Conversation[];
  activeId: string | null;
  documents: KnowDoc[];
  settings: Settings;
  sidebarCollapsed: boolean;
}

interface Ctx {
  hydrated: boolean;
  view: View;
  setView: (v: View) => void;
  conversations: Conversation[];
  activeConversation: Conversation | null;
  isGenerating: boolean;
  documents: KnowDoc[];
  settings: Settings;
  updateSettings: (patch: Partial<Settings>) => void;
  apiStatus: ApiStatus;
  recheckApi: () => void;
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  mobileNavOpen: boolean;
  setMobileNavOpen: (open: boolean) => void;
  newChat: () => void;
  selectConversation: (id: string) => void;
  renameConversation: (id: string, title: string) => void;
  deleteConversation: (id: string) => void;
  clearConversation: (id: string) => void;
  sendMessage: (text: string) => void;
  regenerate: (messageId: string) => void;
  stopGeneration: () => void;
  uploadFiles: (files: File[]) => Promise<string[]>;
  removeDocument: (id: string) => void;
  toggleDocument: (id: string) => void;
  toasts: Toast[];
  pushToast: (kind: Toast["kind"], message: string) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<Ctx | null>(null);

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}

function titleFrom(text: string) {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > 44 ? clean.slice(0, 44).trimEnd() + "…" : clean;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [view, setViewState] = useState<View>("chat");
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [documents, setDocuments] = useState<KnowDoc[]>([SEED_DOC]);
  const [settings, setSettings] = useState<Settings>({ apiUrl: DEFAULT_API_URL, useKnowledge: true });
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [apiStatus, setApiStatus] = useState<ApiStatus>("demo");
  const [toasts, setToasts] = useState<Toast[]>([]);

  const convRef = useRef(conversations);
  const docsRef = useRef(documents);
  const settingsRef = useRef(settings);
  const activeRef = useRef(activeId);
  const aborts = useRef<Map<string, AbortController>>(new Map());
  convRef.current = conversations;
  docsRef.current = documents;
  settingsRef.current = settings;
  activeRef.current = activeId;

  /* ---------- hydrate from localStorage ---------- */
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const data = JSON.parse(raw) as Partial<Persisted>;
        if (data.conversations) {
          setConversations(
            data.conversations.map((c) => ({
              ...c,
              messages: c.messages.map((m) =>
                m.status === "pending"
                  ? { ...m, status: "error" as const, error: "This response was interrupted. Try regenerating." }
                  : m,
              ),
            })),
          );
        }
        if (data.activeId) setActiveId(data.activeId);
        if (data.documents?.length) {
          setDocuments(
            data.documents.map((d) =>
              d.status === "uploading" || d.status === "processing"
                ? { ...d, status: "error" as const, error: "Upload was interrupted." }
                : d,
            ),
          );
        }
        if (data.settings) setSettings((s) => ({ ...s, ...data.settings }));
        if (typeof data.sidebarCollapsed === "boolean") setSidebarCollapsed(data.sidebarCollapsed);
      }
    } catch {
      /* corrupted storage — start fresh */
    }
    setHydrated(true);
  }, []);

  /* ---------- persist ---------- */
  useEffect(() => {
    if (!hydrated) return;
    const payload: Persisted = { conversations, activeId, documents, settings, sidebarCollapsed };
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(payload));
    } catch {
      /* quota exceeded — ignore */
    }
  }, [hydrated, conversations, activeId, documents, settings, sidebarCollapsed]);

  /* ---------- API health ---------- */
  const [healthTick, setHealthTick] = useState(0);
  useEffect(() => {
    if (!hydrated) return;
    const base = settings.apiUrl.trim();
    if (!base) {
      setApiStatus("demo");
      return;
    }
    let cancelled = false;
    const run = async () => {
      setApiStatus((s) => (s === "online" ? s : "checking"));
      const ok = await checkHealth(base);
      if (!cancelled) setApiStatus(ok ? "online" : "offline");
    };
    run();
    const t = setInterval(run, 30_000);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, [hydrated, settings.apiUrl, healthTick]);

  /* ---------- toasts ---------- */
  const dismissToast = useCallback((id: string) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const pushToast = useCallback(
    (kind: Toast["kind"], message: string) => {
      const id = uid();
      setToasts((t) => [...t.slice(-3), { id, kind, message }]);
      setTimeout(() => dismissToast(id), 4200);
    },
    [dismissToast],
  );

  /* ---------- helpers ---------- */
  const patchMessage = useCallback((convId: string, msgId: string, patch: Partial<Message>) => {
    setConversations((cs) =>
      cs.map((c) =>
        c.id === convId
          ? { ...c, updatedAt: Date.now(), messages: c.messages.map((m) => (m.id === msgId ? { ...m, ...patch } : m)) }
          : c,
      ),
    );
  }, []);

  const runAsk = useCallback(
    async (convId: string, assistantId: string, question: string, history: Message[]) => {
      const ctrl = new AbortController();
      aborts.current.set(assistantId, ctrl);
      try {
        const res = await askQuestion({
          question,
          history: history
            .filter((m) => m.status === "done")
            .map((m) => ({ role: m.role, content: m.content })),
          baseUrl: settingsRef.current.apiUrl,
          documents: docsRef.current,
          useKnowledge: settingsRef.current.useKnowledge,
          signal: ctrl.signal,
        });
        patchMessage(convId, assistantId, {
          content: res.answer,
          sources: res.sources,
          grounded: res.grounded,
          demo: res.demo,
          status: "done",
          error: undefined,
        });
      } catch (err) {
        const aborted = err instanceof DOMException && err.name === "AbortError";
        patchMessage(convId, assistantId, {
          status: "error",
          content: "",
          error: aborted
            ? "Generation stopped."
            : err instanceof Error
              ? err.message
              : "Something went wrong while generating the answer.",
        });
      } finally {
        aborts.current.delete(assistantId);
      }
    },
    [patchMessage],
  );

  /* ---------- conversation actions ---------- */
  const setView = useCallback((v: View) => {
    setViewState(v);
    setMobileNavOpen(false);
  }, []);

  const newChat = useCallback(() => {
    setActiveId(null);
    setViewState("chat");
    setMobileNavOpen(false);
  }, []);

  const selectConversation = useCallback((id: string) => {
    setActiveId(id);
    setViewState("chat");
    setMobileNavOpen(false);
  }, []);

  const renameConversation = useCallback((id: string, title: string) => {
    const t = title.trim();
    if (!t) return;
    setConversations((cs) => cs.map((c) => (c.id === id ? { ...c, title: t, updatedAt: Date.now() } : c)));
  }, []);

  const deleteConversation = useCallback((id: string) => {
    setConversations((cs) => cs.filter((c) => c.id !== id));
    setActiveId((a) => (a === id ? null : a));
  }, []);

  const clearConversation = useCallback((id: string) => {
    const conv = convRef.current.find((c) => c.id === id);
    conv?.messages.forEach((m) => aborts.current.get(m.id)?.abort());
    setConversations((cs) => cs.map((c) => (c.id === id ? { ...c, messages: [], updatedAt: Date.now() } : c)));
  }, []);

  const sendMessage = useCallback(
    (raw: string) => {
      const text = raw.trim();
      if (!text) return;
      const existing = convRef.current.find((c) => c.id === activeRef.current);
      if (existing?.messages.some((m) => m.status === "pending")) return;

      const now = Date.now();
      const userMsg: Message = { id: uid(), role: "user", content: text, createdAt: now, status: "done" };
      const asstMsg: Message = { id: uid(), role: "assistant", content: "", createdAt: now + 1, status: "pending" };
      const history = existing?.messages ?? [];

      let convId: string;
      if (existing) {
        convId = existing.id;
        setConversations((cs) =>
          cs.map((c) =>
            c.id === convId
              ? {
                  ...c,
                  updatedAt: now,
                  title: c.messages.length === 0 && /^(New conversation)$/.test(c.title) ? titleFrom(text) : c.title,
                  messages: [...c.messages, userMsg, asstMsg],
                }
              : c,
          ),
        );
      } else {
        convId = uid();
        const conv: Conversation = {
          id: convId,
          title: titleFrom(text),
          createdAt: now,
          updatedAt: now,
          messages: [userMsg, asstMsg],
        };
        setConversations((cs) => [conv, ...cs]);
        setActiveId(convId);
      }
      setViewState("chat");
      void runAsk(convId, asstMsg.id, text, history);
    },
    [runAsk],
  );

  const regenerate = useCallback(
    (messageId: string) => {
      const conv = convRef.current.find((c) => c.messages.some((m) => m.id === messageId));
      if (!conv) return;
      if (conv.messages.some((m) => m.status === "pending")) return;
      const idx = conv.messages.findIndex((m) => m.id === messageId);
      const userMsg = conv.messages[idx - 1];
      if (idx < 1 || userMsg?.role !== "user") return;
      const history = conv.messages.slice(0, idx - 1);
      setConversations((cs) =>
        cs.map((c) =>
          c.id === conv.id
            ? {
                ...c,
                updatedAt: Date.now(),
                messages: c.messages.slice(0, idx + 1).map((m) =>
                  m.id === messageId
                    ? { ...m, content: "", status: "pending" as const, error: undefined, sources: undefined, grounded: undefined, demo: undefined }
                    : m,
                ),
              }
            : c,
        ),
      );
      void runAsk(conv.id, messageId, userMsg.content, history);
    },
    [runAsk],
  );

  const stopGeneration = useCallback(() => {
    const conv = convRef.current.find((c) => c.id === activeRef.current);
    conv?.messages.filter((m) => m.status === "pending").forEach((m) => aborts.current.get(m.id)?.abort());
  }, []);

  /* ---------- documents ---------- */
  const patchDoc = useCallback((id: string, patch: Partial<KnowDoc>) => {
    setDocuments((ds) => ds.map((d) => (d.id === id ? { ...d, ...patch } : d)));
  }, []);

  const uploadFiles = useCallback(
    async (files: File[]) => {
      const ids: string[] = [];
      const jobs: Promise<void>[] = [];
      for (const file of files) {
        if (!isPdf(file)) {
          pushToast("error", `“${file.name}” is not a PDF. Only PDF documents are supported.`);
          continue;
        }
        if (file.size > MAX_UPLOAD) {
          pushToast("error", `“${file.name}” is larger than 50 MB.`);
          continue;
        }
        const id = uid();
        ids.push(id);
        const base = settingsRef.current.apiUrl;
        setDocuments((ds) => [
          {
            id,
            name: file.name,
            size: file.size,
            pages: null,
            status: "uploading",
            uploadedAt: Date.now(),
            enabled: true,
            demo: !base.trim(),
          },
          ...ds,
        ]);
        void countPdfPages(file).then((p) => p && patchDoc(id, { pages: p }));
        jobs.push(
          uploadDocument(file, base, (stage) => patchDoc(id, { status: stage }))
            .then((res) => {
              setDocuments((ds) =>
                ds.map((d) =>
                  d.id === id
                    ? { ...d, status: "ready", remoteId: res.id, pages: res.pages ?? d.pages ?? null, demo: res.demo }
                    : d,
                ),
              );
              pushToast(
                "success",
                res.demo ? `“${file.name}” added (demo mode — not indexed).` : `“${file.name}” is ready.`,
              );
            })
            .catch((err) => {
              patchDoc(id, { status: "error", error: err instanceof Error ? err.message : "Upload failed." });
              pushToast("error", `Could not upload “${file.name}”.`);
            }),
        );
      }
      void Promise.all(jobs);
      return ids;
    },
    [patchDoc, pushToast],
  );

  const removeDocument = useCallback((id: string) => {
    setDocuments((ds) => ds.filter((d) => d.id !== id));
  }, []);

  const toggleDocument = useCallback((id: string) => {
    setDocuments((ds) => ds.map((d) => (d.id === id ? { ...d, enabled: !d.enabled } : d)));
  }, []);

  const updateSettings = useCallback((patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch })), []);
  const toggleSidebar = useCallback(() => setSidebarCollapsed((c) => !c), []);
  const recheckApi = useCallback(() => setHealthTick((t) => t + 1), []);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeId) ?? null,
    [conversations, activeId],
  );
  const isGenerating = !!activeConversation?.messages.some((m) => m.status === "pending");

  const value: Ctx = {
    hydrated,
    view,
    setView,
    conversations,
    activeConversation,
    isGenerating,
    documents,
    settings,
    updateSettings,
    apiStatus,
    recheckApi,
    sidebarCollapsed,
    toggleSidebar,
    mobileNavOpen,
    setMobileNavOpen,
    newChat,
    selectConversation,
    renameConversation,
    deleteConversation,
    clearConversation,
    sendMessage,
    regenerate,
    stopGeneration,
    uploadFiles,
    removeDocument,
    toggleDocument,
    toasts,
    pushToast,
    dismissToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
