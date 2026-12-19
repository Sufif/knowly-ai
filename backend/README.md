# KNOWLY AI — FastAPI backend starter

This backend matches the frontend API contract in `src/lib/api.ts`:

- `GET /health`
- `POST /ask` — JSON: `question`, `history`, `document_ids`, `use_knowledge`
- `POST /upload` — multipart form field named `file`
- `GET /documents`
- `DELETE /documents/{document_id}`

## 1. Requirements

- Python 3.10+
- A Google AI API key for Gemini embeddings
- A Groq API key for the chat model

## 2. Run locally on Windows PowerShell

From the `backend` directory:

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
Copy-Item .env.example .env
```

Open `.env` and add your real `GOOGLE_API_KEY` and `GROQ_API_KEY` values. Do not paste keys into chat or commit `.env` to GitHub.

Start the API:

```powershell
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

Open `http://127.0.0.1:8000/docs` to test the endpoints.

## 3. Connect the frontend

In KNOWLY AI → Settings → Backend, set:

```text
http://127.0.0.1:8000
```

Alternatively, create a frontend `.env.local` containing:

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
```

Restart the Next.js development server after changing `.env.local`.

## 4. Important notes

- Uploaded PDFs are chunked and embedded at upload time, not on every chat request.
- ChromaDB and the uploaded PDFs are stored under `data/` by default.
- The data directory must be on persistent storage in production. On Render, attach a persistent disk and set `KNOWLY_DATA_DIR` to its mount path (for example `/var/data`).
- Set `FRONTEND_ORIGINS` to the exact deployed frontend origin before production use.
- This starter uses a local JSON manifest for document metadata. It is suitable for a single-instance prototype; a multi-user production service should add authentication and per-user document isolation.
- The frontend currently removes document entries locally. To delete the corresponding server-side vectors and PDF, wire its remove action to `DELETE /documents/{document_id}`.
- Conversation history in the supplied frontend is browser-local. It is not stored in this API.
