/**
 * KNOWLY AI — API service layer
 * ------------------------------------------------------------------
 * This is the single integration point for the FastAPI backend
 * (FastAPI + LangChain + Groq + Google Gemini Embeddings + ChromaDB).
 *
 *   GET  {base}/health
 *   POST {base}/ask     JSON  { question, history, document_ids, use_knowledge }
 *                       →     { answer, sources: [{ filename, page, snippet }], grounded? }
 *   POST {base}/upload  multipart  file=<pdf>
 *                       →     { id?, filename, pages? }
 *
 * When no base URL is configured (Settings → Backend, or NEXT_PUBLIC_API_URL)
 * the app runs in DEMO MODE: no network request is made and responses come
 * from `demo.ts`, which is clearly labelled in the UI. No retrieval happens.
 *
 * Remember to enable CORS on the FastAPI side for the origin serving this app.
 */
import type { KnowDoc, Source } from "./types";
import { demoAsk, demoUpload } from "./demo";

export const DEFAULT_API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "").trim();

export function normalizeBase(url: string) {
  return url.trim().replace(/\/+$/, "");
}

export interface AskOptions {
  question: string;
  history: { role: "user" | "assistant"; content: string }[];
  baseUrl: string;
  documents: KnowDoc[];
  useKnowledge: boolean;
  signal?: AbortSignal;
}

export interface AskResult {
  answer: string;
  sources: Source[];
  grounded?: boolean;
  demo: boolean;
}

export interface UploadResult {
  id?: string;
  filename: string;
  pages?: number | null;
  demo: boolean;
}

async function readError(res: Response) {
  try {
    const data = await res.json();
    const detail = data?.detail ?? data?.error ?? data?.message;
    if (typeof detail === "string") return detail;
    if (detail) return JSON.stringify(detail);
  } catch {
    /* ignore */
  }
  return `Request failed with status ${res.status}`;
}

/* ------------------------------ GET /health ------------------------------ */
export async function checkHealth(baseUrl: string): Promise<boolean> {
  const base = normalizeBase(baseUrl);
  if (!base) return false;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 5000);
  try {
    const res = await fetch(`${base}/health`, { signal: ctrl.signal, cache: "no-store" });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/* ------------------------------- POST /ask ------------------------------- */
export async function askQuestion(opts: AskOptions): Promise<AskResult> {
  const base = normalizeBase(opts.baseUrl);
  if (!base) return demoAsk(opts);

  let res: Response;
  try {
    res = await fetch(`${base}/ask`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: opts.signal,
      body: JSON.stringify({
        question: opts.question,
        history: opts.history,
        use_knowledge: opts.useKnowledge,
        document_ids: opts.documents
          .filter((d) => d.enabled && d.status === "ready" && d.remoteId)
          .map((d) => d.remoteId),
      }),
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new Error("Could not reach the KNOWLY backend. Check the API URL in Settings and that the server is running.");
  }
  if (!res.ok) throw new Error(await readError(res));

  const data = await res.json();
  const answer: string = data.answer ?? data.response ?? data.result ?? "";
  if (!answer) throw new Error("The backend returned an empty answer.");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rawSources: any[] = data.sources ?? data.source_documents ?? [];
  const sources: Source[] = rawSources.map((s) => ({
    filename: String(s.filename ?? s.source ?? s.file ?? s.metadata?.source ?? "Unknown document")
      .split(/[\\/]/)
      .pop() as string,
    page: s.page ?? s.page_number ?? s.metadata?.page ?? null,
    snippet: String(s.snippet ?? s.content ?? s.text ?? s.page_content ?? ""),
  }));
  return { answer, sources, grounded: data.grounded ?? sources.length > 0, demo: false };
}

/* ------------------------------ POST /upload ----------------------------- */
export async function uploadDocument(
  file: File,
  baseUrl: string,
  onStage?: (stage: "uploading" | "processing") => void,
): Promise<UploadResult> {
  const base = normalizeBase(baseUrl);
  if (!base) return demoUpload(file, onStage);

  onStage?.("uploading");
  const form = new FormData();
  form.append("file", file);
  let res: Response;
  try {
    res = await fetch(`${base}/upload`, { method: "POST", body: form });
  } catch {
    throw new Error("Could not reach the KNOWLY backend to upload this document.");
  }
  if (!res.ok) throw new Error(await readError(res));
  const data = await res.json().catch(() => ({}));
  return {
    id: data.id ?? data.document_id ?? data.filename ?? file.name,
    filename: data.filename ?? file.name,
    pages: data.pages ?? data.page_count ?? data.num_pages ?? null,
    demo: false,
  };
}
