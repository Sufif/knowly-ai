"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2, CloudUpload, FileText, Info, Loader2, MessageSquarePlus, Trash2 } from "lucide-react";
import { useApp } from "@/store/AppProvider";
import { Dialog, GhostButton } from "@/components/ui/Dialog";
import { cn, formatBytes, formatDate } from "@/lib/utils";
import type { DocStatus, KnowDoc } from "@/lib/types";

const STATUS: Record<DocStatus, { label: string; cls: string }> = {
  uploading: { label: "Uploading", cls: "bg-ocean-100 text-ocean-700" },
  processing: { label: "Processing", cls: "bg-sun/25 text-[#8a6a10]" },
  ready: { label: "Ready", cls: "bg-leaf-100 text-leaf-600" },
  error: { label: "Failed", cls: "bg-coral/10 text-coral" },
};

function StatusBadge({ doc }: { doc: KnowDoc }) {
  const s = STATUS[doc.status];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.7rem] font-bold", s.cls)}>
      {doc.status === "ready" ? (
        <CheckCircle2 className="h-3.5 w-3.5" />
      ) : doc.status === "error" ? (
        <AlertCircle className="h-3.5 w-3.5" />
      ) : (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      )}
      {s.label}
    </span>
  );
}

export function LibraryView() {
  const { documents, uploadFiles, removeDocument, toggleDocument, newChat, settings } = useApp();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [details, setDetails] = useState<KnowDoc | null>(null);
  const [removing, setRemoving] = useState<KnowDoc | null>(null);

  const liveDetails = details ? (documents.find((d) => d.id === details.id) ?? null) : null;
  const demoMode = !settings.apiUrl.trim();

  return (
    <div className="scroll-soft h-full overflow-y-auto rounded-[1.6rem]">
      <div className="mx-auto w-full max-w-4xl px-2 pb-10 pt-3 sm:px-4">
        <div className="mb-6">
          <h2 className="font-display text-3xl font-medium sm:text-4xl">
            Knowledge <span className="italic text-ocean-600">Library</span>
          </h2>
          <p className="mt-2 max-w-xl text-[0.95rem] text-ink-soft">
            Upload PDFs on any subject. Enabled documents are the sources KNOWLY AI draws on when it answers.
          </p>
        </div>

        {demoMode && (
          <div className="mb-5 flex items-start gap-3 rounded-2xl border border-sun/60 bg-sun/15 px-4 py-3 text-sm text-[#6f550d]">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              <strong>Demo mode.</strong> No backend is connected, so uploaded files stay in this browser session&apos;s list and are{" "}
              <strong>not indexed or searchable</strong>. Add your FastAPI URL in Settings to enable real processing.
            </p>
          </div>
        )}

        {/* dropzone */}
        <motion.div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            void uploadFiles(Array.from(e.dataTransfer.files));
          }}
          animate={{ scale: dragging ? 1.015 : 1 }}
          className={cn(
            "relative overflow-hidden rounded-[2rem] border-2 border-dashed p-8 text-center transition-colors sm:p-10",
            dragging ? "border-ocean-500 bg-ocean-100/80" : "border-ocean-300/80 bg-white/55 hover:bg-white/75",
          )}
        >
          <input
            ref={inputRef}
            type="file"
            accept="application/pdf,.pdf"
            multiple
            hidden
            onChange={(e) => {
              void uploadFiles(Array.from(e.target.files ?? []));
              e.target.value = "";
            }}
          />
          <motion.div
            animate={{ y: dragging ? -6 : 0 }}
            className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-ocean-300 to-ocean-600 text-white shadow-lg shadow-ocean-600/30"
          >
            <CloudUpload className="h-8 w-8" />
          </motion.div>
          <h3 className="mt-4 text-lg font-semibold">{dragging ? "Drop your PDFs here" : "Drag & drop PDF documents"}</h3>
          <p className="mt-1 text-sm text-ink-soft">or browse your device · PDF only · up to 50 MB each</p>
          <button
            onClick={() => inputRef.current?.click()}
            className="btn-primary focus-ring mt-5 inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold"
          >
            <CloudUpload className="h-4 w-4" /> Choose PDF files
          </button>
        </motion.div>

        {/* list */}
        <div className="mb-3 mt-8 flex items-center justify-between">
          <h3 className="text-sm font-bold uppercase tracking-[0.16em] text-ink-faint">Your documents · {documents.length}</h3>
        </div>

        {documents.length === 0 ? (
          <div className="glass rounded-3xl px-6 py-12 text-center">
            <FileText className="mx-auto h-10 w-10 text-ocean-300" />
            <p className="mt-3 font-semibold">Your library is empty</p>
            <p className="text-sm text-ink-soft">Upload a PDF to give KNOWLY AI something to read.</p>
          </div>
        ) : (
          <ul className="grid gap-3">
            <AnimatePresence initial={false}>
              {documents.map((d) => (
                <motion.li
                  key={d.id}
                  layout
                  initial={{ opacity: 0, y: 16, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, x: -30, scale: 0.97 }}
                  whileHover={{ y: -2 }}
                  className="glass group flex flex-col gap-4 rounded-3xl p-4 transition-shadow hover:shadow-[0_20px_44px_-20px_rgba(31,95,149,0.5)] sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-4">
                    <span className="flex h-14 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-gradient-to-b from-white to-coral/10 text-coral shadow-inner ring-1 ring-coral/20">
                      <FileText className="h-5 w-5" />
                      <span className="text-[0.6rem] font-extrabold">PDF</span>
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-semibold" title={d.name}>
                        {d.name}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-ink-soft">
                        <StatusBadge doc={d} />
                        <span>{d.pages ? `${d.pages} pages` : "Pages: n/a"}</span>
                        <span>{formatBytes(d.size)}</span>
                        {d.demo && (
                          <span className="rounded-full bg-sun/30 px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-wider text-[#8a6a10]">
                            Demo · not indexed
                          </span>
                        )}
                      </div>
                      {d.status === "error" && d.error && <p className="mt-1 text-xs text-coral">{d.error}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 self-end sm:self-auto">
                    <label
                      className={cn(
                        "flex cursor-pointer items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold transition hover:bg-white",
                        d.status !== "ready" && "pointer-events-none opacity-40",
                      )}
                      title="Include this document when answering"
                    >
                      <span className="relative inline-flex h-5 w-9 items-center">
                        <input
                          type="checkbox"
                          className="peer sr-only"
                          checked={d.enabled}
                          disabled={d.status !== "ready"}
                          onChange={() => toggleDocument(d.id)}
                        />
                        <span className="absolute inset-0 rounded-full bg-ink/15 transition peer-checked:bg-leaf-500 peer-focus-visible:ring-2 peer-focus-visible:ring-ocean-500" />
                        <span className="absolute left-0.5 h-4 w-4 rounded-full bg-white shadow transition peer-checked:translate-x-4" />
                      </span>
                      {d.enabled ? "In use" : "Off"}
                    </label>
                    <button
                      onClick={() => setDetails(d)}
                      className="focus-ring rounded-full p-2.5 text-ink-soft transition hover:bg-white hover:text-ocean-700"
                      aria-label={`Details for ${d.name}`}
                      title="View details"
                    >
                      <Info className="h-[18px] w-[18px]" />
                    </button>
                    <button
                      onClick={() => setRemoving(d)}
                      className="focus-ring rounded-full p-2.5 text-ink-soft transition hover:bg-coral/10 hover:text-coral"
                      aria-label={`Remove ${d.name}`}
                      title="Remove document"
                    >
                      <Trash2 className="h-[18px] w-[18px]" />
                    </button>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </div>

      {/* details */}
      <Dialog
        open={!!liveDetails}
        onClose={() => setDetails(null)}
        title="Document details"
        footer={
          <>
            <GhostButton onClick={() => setDetails(null)}>Close</GhostButton>
            {liveDetails?.status === "ready" && (
              <button
                onClick={() => {
                  setDetails(null);
                  newChat();
                }}
                className="btn-primary focus-ring flex items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold"
              >
                <MessageSquarePlus className="h-4 w-4" /> Ask about it
              </button>
            )}
          </>
        }
      >
        {liveDetails && (
          <dl className="grid grid-cols-[7rem_1fr] gap-x-3 gap-y-3 text-sm">
            <dt className="text-ink-faint">Name</dt>
            <dd className="break-words font-semibold">{liveDetails.name}</dd>
            <dt className="text-ink-faint">File type</dt>
            <dd>PDF document</dd>
            <dt className="text-ink-faint">Status</dt>
            <dd>
              <StatusBadge doc={liveDetails} />
            </dd>
            <dt className="text-ink-faint">Pages</dt>
            <dd>{liveDetails.pages ?? "Not available yet"}</dd>
            <dt className="text-ink-faint">Size</dt>
            <dd>{formatBytes(liveDetails.size)}</dd>
            <dt className="text-ink-faint">Added</dt>
            <dd>{formatDate(liveDetails.uploadedAt)}</dd>
            <dt className="text-ink-faint">Indexing</dt>
            <dd>{liveDetails.demo ? "Demo entry — not indexed (no backend)" : liveDetails.status === "ready" ? "Indexed by backend" : "—"}</dd>
            {liveDetails.description && (
              <>
                <dt className="text-ink-faint">About</dt>
                <dd className="text-ink-soft">{liveDetails.description}</dd>
              </>
            )}
            {liveDetails.error && (
              <>
                <dt className="text-ink-faint">Error</dt>
                <dd className="text-coral">{liveDetails.error}</dd>
              </>
            )}
          </dl>
        )}
      </Dialog>

      <Dialog
        open={!!removing}
        onClose={() => setRemoving(null)}
        title="Remove document?"
        description={removing ? `“${removing.name}” will be removed from your Knowledge Library.` : ""}
        footer={
          <>
            <GhostButton onClick={() => setRemoving(null)}>Cancel</GhostButton>
            <GhostButton
              danger
              onClick={() => {
                if (removing) removeDocument(removing.id);
                setRemoving(null);
              }}
            >
              Remove
            </GhostButton>
          </>
        }
      />
    </div>
  );
}
