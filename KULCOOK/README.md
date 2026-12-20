# KULCOOK

**KULCOOK** is a production-grade, mobile-friendly, vibrant kitchen web app built with **zero third-party Python dependencies** (standard library only) and semantic HTML5, modern CSS3, and vanilla ES6+ JavaScript.

It is strictly **fail-closed / no-mock**: there are no mock recipes, demo datasets, sample fallbacks, local recipe generators, or offline placeholders anywhere in the backend or frontend.

---

## Project Structure

```text
.
├── server.py             # Standalone Python 3.11+ backend (stdlib ONLY, zero pip packages)
├── requirements.txt      # Zero-dependency note (Python 3.11+ standard library only)
├── static/
│   ├── index.html        # Semantic HTML5 frontend shell
│   ├── styles.css        # Modern CSS3 design system (light/dark, responsive Grid/Flex)
│   ├── app.js            # Vanilla ES6+ client app (safe DOM builders, zero frameworks)
│   └── assets/           # Local editorial food photography
├── .gitignore            # Excludes build artifacts, local env files, and Python bytecode
└── README.md             # Setup guide, fail-closed verification test, and launch notes
```

---

## API Key Placement (Code-Only — Never Exposed)

KULCOOK has **no browser UI, modal, form, settings drawer, or `/api/key` endpoint**.

1. Open `server.py` and paste your key directly into `GEMINI_API_KEY_CODE`:
   ```python
   GEMINI_API_KEY_CODE = "your-gemini-api-key"
   ```
   *(Or leave it blank and pass `GEMINI_API_KEY` in the shell environment — environment variables take priority.)*
2. **Never commit a real key** to Git.
3. The server never returns key values, presence flags, lengths, or masks in HTML, `/health`, or JSON responses.

---

## Model Configuration

KULCOOK calls Gemini server-side via `urllib.request` against:
`https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent`

- **Default model:** `gemini-4-hydrogen` (`GEMINI_MODEL_CODE` in `server.py`)
- **Documented lightweight option:** `gemini-3.5-flash-lite`

To switch models without editing code:

```bash
export GEMINI_MODEL="gemini-3.5-flash-lite"
python3 server.py
```

---

## Running Locally

```bash
python3 server.py
```

*(On Windows, run `python server.py`.)*

Open **`http://localhost:8000`** in your browser. Do **not** open `static/index.html` via VS Code Live Server or `python3 -m http.server`, because those static servers cannot handle `/api/*` POST routes.

### Optional Environment Variables

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | *(fallback to `GEMINI_API_KEY_CODE`)* | Server-side Gemini API key (highest priority) |
| `GEMINI_MODEL` | `gemini-4-hydrogen` | Model name (`gemini-3.5-flash-lite` supported as a lightweight option) |
| `HOST` | `0.0.0.0` | Bind interface |
| `PORT` | `8000` | HTTP port (`allow_reuse_address = True`) |
| `ALLOWED_ORIGINS` | *(empty — same-origin only)* | Comma-separated CORS allowlist |
| `TRUST_PROXY` | `0` | Set to `1` only behind a trusted reverse proxy |
| `ALLOW_EMBED` | `0` | Set to `1` only when embedding inside an authorized iframe |

---

## API Contract (Fail-Closed)

- `GET /health` (and `/api/health`) — Returns **only** `{"status": "ok", "uptime_sec": 42}`.
- `POST /api/detect-ingredients` — Accepts JSON (`image_base64`, `mime_type`) or `multipart/form-data` (`image`). Validates JPEG/PNG/WebP allowlist, magic bytes, and 6 MB cap strictly in memory.
- `POST /api/generate-recipes` — Accepts validated ingredients, pantry staples, expiring items, dietary/time/skill/servings constraints. Calls Gemini with `response_mime_type: "application/json"`, validates the returned structure strictly, and returns real recipes only.

Every error response returns a real HTTP status (`400`, `401`, `403`, `404`, `405`, `411`, `413`, `415`, `422`, `429`, `500`, `502`, `503`, `504`) with JSON payload:

```json
{"error": "Human-readable message", "code": "ERROR_CODE"}
```

Retry policy:
- Retries **only** transient `429`, `503`, and network timeouts with capped exponential backoff + jitter.
- Fails **immediately** on `400`, `401`, `403`, and `404` with clear user-safe messages.

---

## Verification Test: Proving `503` When Key Is Blank

With `GEMINI_API_KEY_CODE = ""` and no `GEMINI_API_KEY` set:

```bash
# 1. Start the server (in one terminal)
GEMINI_API_KEY="" python3 server.py

# 2. Verify /health exposes no key metadata
curl -i http://localhost:8000/health
# Expected: HTTP/1.1 200 OK
# {"status":"ok","uptime_sec":...}

# 3. Verify recipe generation fails closed with HTTP 503 (never fake recipes)
curl -i -X POST http://localhost:8000/api/generate-recipes \
  -H "Content-Type: application/json" \
  -d '{"ingredients":["tomatoes","eggs"]}'
# Expected: HTTP/1.1 503 Service Unavailable
# {"error":"Service not configured.","code":"API_KEY_MISSING"}

# 4. Verify no key endpoint exists
curl -i http://localhost:8000/api/key/status
# Expected: HTTP/1.1 404 Not Found
# {"error":"Endpoint not found.","code":"NOT_FOUND"}
```

---

## Security & Reliability Hardening

- **No-Mock Guarantee:** Zero sample/demo datasets, local recipe generators, or fallback recipes on either client or server.
- **Upload Safety:** JPEG/PNG/WebP allowlist, magic-byte inspection, 6 MB raw image cap, client-side resize (`<= 1600px`), ignored filenames, zero disk persistence of uploaded photos.
- **XSS Prevention:** All dynamic DOM nodes use explicit creation and `textContent`; no raw `innerHTML` with user or AI strings.
- **HTTP Headers & Path Confinement:** Sends `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` (default), `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `Cross-Origin-Resource-Policy: same-origin`; enforces `os.path.realpath` containment for static files and per-IP sliding-window rate limiting.
- **Production Deployment:** Place a reverse proxy with HTTPS/TLS (Caddy, Nginx, or Cloud Run) in front of Python's `ThreadingHTTPServer`, inject `GEMINI_API_KEY` via environment/secret manager, and run as a non-root user.
