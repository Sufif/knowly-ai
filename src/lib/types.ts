export type Role = "user" | "assistant";

export interface Source {
  filename: string;
  page?: number | null;
  snippet: string;
}

export type MessageStatus = "pending" | "done" | "error";

export interface Message {
  id: string;
  role: Role;
  content: string;
  createdAt: number;
  status: MessageStatus;
  error?: string;
  sources?: Source[];
  /** true = grounded in documents, false = knowledge base lacked info, undefined = n/a */
  grounded?: boolean;
  /** true when the answer came from the local demo engine (no backend connected) */
  demo?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: Message[];
}

export type DocStatus = "uploading" | "processing" | "ready" | "error";

export interface KnowDoc {
  id: string;
  name: string;
  size?: number | null;
  pages?: number | null;
  status: DocStatus;
  uploadedAt: number;
  /** whether this document is included when asking questions */
  enabled: boolean;
  /** true when this entry is demo data / not indexed by a real backend */
  demo?: boolean;
  /** id returned by the backend once indexed */
  remoteId?: string;
  error?: string;
  description?: string;
}

export type ApiStatus = "demo" | "checking" | "online" | "offline";
export type View = "chat" | "library" | "settings";

export interface Settings {
  /** FastAPI base URL. Empty string = demo mode. */
  apiUrl: string;
  /** Use the knowledge library when answering */
  useKnowledge: boolean;
}

export interface Toast {
  id: string;
  kind: "success" | "error" | "info";
  message: string;
}
