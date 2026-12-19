"use client";

import { useEffect, useState, type ReactNode } from "react";
import { PlugZap, RefreshCw, Trash2 } from "lucide-react";
import { useApp } from "@/store/AppProvider";
import { checkHealth, normalizeBase } from "@/lib/api";
import { Dialog, GhostButton } from "@/components/ui/Dialog";
import { cn } from "@/lib/utils";

function Card({ title, desc, children }: { title: string; desc?: string; children: ReactNode }) {
  return (
    <section className="glass rounded-3xl p-5 sm:p-6">
      <h3 className="text-base font-semibold">{title}</h3>
      {desc && <p className="mt-1 text-sm text-ink-soft">{desc}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function SettingsView() {
  const { settings, updateSettings, apiStatus, recheckApi, conversations, pushToast } = useApp();
  const [url, setUrl] = useState(settings.apiUrl);
  const [testing, setTesting] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => setUrl(settings.apiUrl), [settings.apiUrl]);

  const save = () => {
    updateSettings({ apiUrl: normalizeBase(url) });
    pushToast("success", url.trim() ? "Backend URL saved." : "Backend URL cleared — demo mode is on.");
  };

  const test = async () => {
    if (!url.trim()) return pushToast("info", "Enter a backend URL first.");
    setTesting(true);
    const ok = await checkHealth(url);
    setTesting(false);
    pushToast(ok ? "success" : "error", ok ? "GET /health succeeded — backend reachable." : "GET /health failed. Check the URL, server and CORS settings.");
  };

  const dirty = normalizeBase(url) !== settings.apiUrl;

  return (
    <div className="scroll-soft h-full overflow-y-auto rounded-[1.6rem]">
      <div className="mx-auto w-full max-w-3xl space-y-4 px-2 pb-10 pt-3 sm:px-4">
        <div className="mb-2">
          <h2 className="font-display text-3xl font-medium sm:text-4xl">
            <span className="italic text-ocean-600">Settings</span>
          </h2>
          <p className="mt-2 text-[0.95rem] text-ink-soft">Connect your backend and tune how KNOWLY AI answers.</p>
        </div>

        <Card
          title="Backend (FastAPI)"
          desc="Leave empty to run in demo mode. When set, the app calls GET /health, POST /ask and POST /upload on this server."
        >
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="http://localhost:8000"
              aria-label="Backend base URL"
              spellCheck={false}
              className="focus-ring flex-1 rounded-2xl border border-ocean-300/60 bg-white px-4 py-3 font-mono text-sm"
            />
            <div className="flex gap-2">
              <button
                onClick={test}
                disabled={testing}
                className="focus-ring flex items-center gap-2 rounded-2xl bg-ink/5 px-4 py-3 text-sm font-semibold transition hover:bg-ink/10"
              >
                <PlugZap className={cn("h-4 w-4", testing && "animate-pulse")} /> Test
              </button>
              <button onClick={save} disabled={!dirty} className="btn-primary focus-ring rounded-2xl px-5 py-3 text-sm font-semibold">
                Save
              </button>
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2 text-sm">
            <span
              className={cn(
                "h-2.5 w-2.5 rounded-full",
                apiStatus === "online" ? "bg-leaf-500" : apiStatus === "offline" ? "bg-coral" : "bg-sun",
              )}
            />
            <span className="font-semibold">
              {apiStatus === "demo" && "Demo mode — no backend connected"}
              {apiStatus === "checking" && "Checking connection…"}
              {apiStatus === "online" && "Connected"}
              {apiStatus === "offline" && "Unreachable"}
            </span>
            {settings.apiUrl && (
              <button onClick={recheckApi} aria-label="Re-check connection" className="rounded-full p-1.5 text-ink-faint hover:bg-ink/5 hover:text-ink">
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <details className="mt-4 rounded-2xl bg-white/60 p-4 text-sm">
            <summary className="cursor-pointer font-semibold">API contract expected from FastAPI</summary>
            <pre className="scroll-soft mt-3 overflow-x-auto rounded-xl bg-[#14283d] p-4 font-mono text-xs leading-relaxed text-[#e6f1fa]">
{`GET  /health
  → 200 OK

POST /ask   (application/json)
  { "question": "…",
    "history": [{ "role": "user", "content": "…" }],
    "document_ids": ["…"],
    "use_knowledge": true }
  → { "answer": "markdown…",
      "grounded": true,
      "sources": [{ "filename": "a.pdf",
                    "page": 12,
                    "snippet": "…" }] }

POST /upload  (multipart/form-data, field "file")
  → { "id": "…", "filename": "a.pdf", "pages": 120 }`}
            </pre>
            <p className="mt-3 text-ink-soft">
              Remember to enable CORS on the FastAPI server for this app&apos;s origin. Set <code>NEXT_PUBLIC_API_URL</code> to preconfigure the URL.
            </p>
          </details>
        </Card>

        <Card title="Answering" desc="Control whether answers are grounded in your Knowledge Library.">
          <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl bg-white/60 px-4 py-3">
            <span>
              <span className="block text-sm font-semibold">Use Knowledge Library</span>
              <span className="block text-xs text-ink-soft">When off, questions are sent without document context.</span>
            </span>
            <span className="relative inline-flex h-6 w-11 shrink-0 items-center">
              <input
                type="checkbox"
                className="peer sr-only"
                checked={settings.useKnowledge}
                onChange={(e) => updateSettings({ useKnowledge: e.target.checked })}
              />
              <span className="absolute inset-0 rounded-full bg-ink/15 transition peer-checked:bg-leaf-500 peer-focus-visible:ring-2 peer-focus-visible:ring-ocean-500" />
              <span className="absolute left-0.5 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
            </span>
          </label>
        </Card>

        <Card title="Local data" desc={`${conversations.length} conversation(s) are stored in this browser only.`}>
          <button
            onClick={() => setConfirmReset(true)}
            className="focus-ring flex items-center gap-2 rounded-2xl bg-coral/10 px-4 py-2.5 text-sm font-semibold text-coral transition hover:bg-coral/20"
          >
            <Trash2 className="h-4 w-4" /> Reset all local data
          </button>
        </Card>
      </div>

      <Dialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="Reset all local data?"
        description="This deletes every conversation, document entry and setting stored in this browser, then reloads the app."
        footer={
          <>
            <GhostButton onClick={() => setConfirmReset(false)}>Cancel</GhostButton>
            <GhostButton
              danger
              onClick={() => {
                localStorage.removeItem("knowly.v1");
                sessionStorage.removeItem("knowly.intro");
                location.reload();
              }}
            >
              Reset
            </GhostButton>
          </>
        }
      />
    </div>
  );
}
