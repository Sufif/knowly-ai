"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, BookOpen, FileText, Library, Loader2, Paperclip, Square, Upload, X, AlertCircle } from "lucide-react";
import { useApp } from "@/store/AppProvider";
import { cn } from "@/lib/utils";

interface Props {
  value: string;
  onChange: (v: string) => void;
  onSend: () => void;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
}

export function Composer({ value, onChange, onSend, textareaRef }: Props) {
  const { isGenerating, stopGeneration, documents, uploadFiles, toggleDocument, setView, settings, updateSettings } = useApp();
  const fileRef = useRef<HTMLInputElement>(null);
  const [attached, setAttached] = useState<string[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);

  // auto-grow
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 208)}px`;
  }, [value, textareaRef]);

  // close popover on outside click
  useEffect(() => {
    if (!pickerOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!pickerRef.current?.contains(e.target as Node)) setPickerOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPickerOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [pickerOpen]);

  const attachedDocs = attached.map((id) => documents.find((d) => d.id === id)).filter(Boolean) as typeof documents;
  const busyDocs = attachedDocs.some((d) => d.status === "uploading" || d.status === "processing");
  const canSend = value.trim().length > 0 && !isGenerating && !busyDocs;

  const handleFiles = async (files: FileList | File[] | null) => {
    if (!files || !files.length) return;
    const ids = await uploadFiles(Array.from(files));
    if (ids.length) setAttached((a) => [...a, ...ids]);
  };

  const send = () => {
    if (!canSend) return;
    onSend();
    setAttached([]);
  };

  return (
    <div
      className="relative"
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes("Files")) {
          e.preventDefault();
          setDragging(true);
        }
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        void handleFiles(e.dataTransfer.files);
      }}
    >
      <input
        ref={fileRef}
        type="file"
        accept="application/pdf,.pdf"
        multiple
        hidden
        onChange={(e) => {
          void handleFiles(e.target.files);
          e.target.value = "";
        }}
      />

      <div
        className={cn(
          "glass-strong rounded-[1.75rem] p-2.5 transition focus-within:shadow-[0_24px_60px_-20px_rgba(43,120,180,0.55)] focus-within:ring-2 focus-within:ring-ocean-300/70",
          dragging && "ring-2 ring-ocean-500",
        )}
      >
        <AnimatePresence initial={false}>
          {attachedDocs.length > 0 && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="flex flex-wrap gap-2 px-2 pb-2 pt-1">
                {attachedDocs.map((d) => (
                  <span
                    key={d.id}
                    className="flex max-w-full items-center gap-2 rounded-full border border-ocean-100 bg-white py-1 pl-2.5 pr-1.5 text-xs font-semibold"
                  >
                    {d.status === "error" ? (
                      <AlertCircle className="h-3.5 w-3.5 text-coral" />
                    ) : d.status === "ready" ? (
                      <FileText className="h-3.5 w-3.5 text-coral" />
                    ) : (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-ocean-600" />
                    )}
                    <span className="max-w-[12rem] truncate">{d.name}</span>
                    <span className="text-ink-faint">
                      {d.status === "uploading" ? "Uploading…" : d.status === "processing" ? "Processing…" : d.status === "error" ? "Failed" : ""}
                    </span>
                    <button
                      onClick={() => setAttached((a) => a.filter((x) => x !== d.id))}
                      aria-label={`Remove ${d.name} from message`}
                      className="rounded-full p-0.5 text-ink-faint hover:bg-ink/10 hover:text-ink"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <textarea
          ref={textareaRef}
          value={value}
          rows={1}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              send();
            }
          }}
          placeholder="Ask anything about your knowledge..."
          aria-label="Message KNOWLY AI"
          className="scroll-soft block max-h-52 w-full resize-none bg-transparent px-3.5 py-2.5 text-[0.98rem] leading-relaxed placeholder:text-ink-faint focus:outline-none"
        />

        <div className="flex items-center gap-1 pt-1">
          <button
            onClick={() => fileRef.current?.click()}
            title="Attach PDF"
            aria-label="Attach PDF"
            className="focus-ring rounded-full p-2.5 text-ink-soft transition hover:bg-ocean-100 hover:text-ocean-700"
          >
            <Paperclip className="h-[19px] w-[19px]" />
          </button>

          <div className="relative" ref={pickerRef}>
            <button
              onClick={() => setPickerOpen((o) => !o)}
              title="Documents & upload"
              aria-label="Documents and upload"
              aria-expanded={pickerOpen}
              className={cn(
                "focus-ring flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition hover:bg-ocean-100 hover:text-ocean-700",
                pickerOpen ? "bg-ocean-100 text-ocean-700" : "text-ink-soft",
              )}
            >
              <BookOpen className="h-4 w-4" />
              <span className="hidden sm:inline">Documents</span>
            </button>
            <AnimatePresence>
              {pickerOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.97 }}
                  transition={{ duration: 0.16 }}
                  className="glass-strong absolute bottom-full left-0 z-30 mb-3 w-[min(21rem,82vw)] origin-bottom-left rounded-3xl p-3"
                >
                  <div className="flex items-center justify-between px-2 pb-2">
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-ink-faint">Answer from</p>
                    <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-ink-soft">
                      Knowledge
                      <input
                        type="checkbox"
                        checked={settings.useKnowledge}
                        onChange={(e) => updateSettings({ useKnowledge: e.target.checked })}
                        className="h-4 w-4 accent-ocean-600"
                      />
                    </label>
                  </div>
                  <ul className="scroll-soft max-h-48 space-y-1 overflow-y-auto">
                    {documents.length === 0 && <li className="px-2 py-3 text-sm text-ink-soft">No documents yet.</li>}
                    {documents.map((d) => (
                      <li key={d.id}>
                        <label className="flex cursor-pointer items-center gap-3 rounded-2xl px-2.5 py-2 text-sm transition hover:bg-ocean-100/60">
                          <input
                            type="checkbox"
                            checked={d.enabled}
                            disabled={d.status !== "ready"}
                            onChange={() => toggleDocument(d.id)}
                            className="h-4 w-4 accent-ocean-600"
                          />
                          <FileText className="h-4 w-4 shrink-0 text-coral" />
                          <span className="min-w-0 flex-1 truncate">{d.name}</span>
                          {d.status !== "ready" && (
                            <span className="text-[0.68rem] font-semibold capitalize text-ink-faint">{d.status}</span>
                          )}
                        </label>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-2 grid gap-1 border-t border-ink/5 pt-2">
                    <button
                      onClick={() => {
                        setPickerOpen(false);
                        fileRef.current?.click();
                      }}
                      className="focus-ring flex items-center gap-2.5 rounded-2xl px-2.5 py-2 text-left text-sm font-semibold text-ocean-700 hover:bg-ocean-100/60"
                    >
                      <Upload className="h-4 w-4" /> Upload document
                    </button>
                    <button
                      onClick={() => {
                        setPickerOpen(false);
                        setView("library");
                      }}
                      className="focus-ring flex items-center gap-2.5 rounded-2xl px-2.5 py-2 text-left text-sm font-semibold text-ink-soft hover:bg-ocean-100/60"
                    >
                      <Library className="h-4 w-4" /> Open Knowledge Library
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <span className="ml-auto hidden pr-2 text-[0.7rem] text-ink-faint md:block">
            <kbd className="rounded bg-ink/5 px-1.5 py-0.5 font-sans">Enter</kbd> to send ·{" "}
            <kbd className="rounded bg-ink/5 px-1.5 py-0.5 font-sans">Shift + Enter</kbd> new line
          </span>

          {isGenerating ? (
            <button
              onClick={stopGeneration}
              title="Stop generating"
              aria-label="Stop generating"
              className="focus-ring ml-auto flex h-11 w-11 items-center justify-center rounded-full bg-ink text-white transition hover:brightness-125 md:ml-0"
            >
              <Square className="h-4 w-4 fill-current" />
            </button>
          ) : (
            <button
              onClick={send}
              disabled={!canSend}
              title={busyDocs ? "Waiting for attachments to finish" : "Send message"}
              aria-label="Send message"
              className="btn-primary focus-ring ml-auto flex h-11 w-11 items-center justify-center rounded-full md:ml-0"
            >
              <ArrowUp className="h-5 w-5" />
            </button>
          )}
        </div>
      </div>
      <p className="mt-2 text-center text-[0.7rem] text-ink-faint">
        KNOWLY AI can make mistakes. Check the cited sources for important information.
      </p>
    </div>
  );
}
