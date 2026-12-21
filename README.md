# Afterthought — Whiteboard to Knowledge

> **Your whiteboard doesn't have to forget.**
>
> *Scribble to notes you can revisit.*

Afterthought is an open-source application that turns photographs of physical whiteboards into structured, searchable, and revisit-able knowledge.

A whiteboard is a temporary thinking space. Afterthought makes the thinking permanent.

---

## The Problem

People frequently use whiteboards to think, brainstorm, solve problems, plan projects, and sketch ideas. However, these thoughts are temporary:

1. You take a photograph of the whiteboard.
2. The photograph gets buried in your gallery.
3. The whiteboard gets erased.
4. The ideas, decisions, and relationships between them are eventually forgotten.

Existing solutions largely focus on digitising whiteboards rather than preserving the thinking behind them.

## The Solution

Afterthought lets you photograph a whiteboard and converts its contents into structured knowledge using AI.

### How It Works

1. **Capture** — Take a photograph of your physical whiteboard.
2. **Understand** — AI interprets handwriting, diagrams, arrows, sketches, and relationships.
3. **Structure** — Extracts information into meaningful knowledge:
   - Ideas
   - Problems and solutions
   - Action items
   - Decisions
   - Unresolved questions
   - Relationships between concepts
4. **Preserve** — Saves the original photograph and structured output into a persistent knowledge base.
5. **Rediscover** — Search and revisit your previous thoughts whenever needed.

## Product Philosophy

This is not simply an OCR application.

OCR reads text. Afterthought attempts to understand the thinking represented on a whiteboard. The objective is to preserve the context and relationships between ideas, not just transcribe words.

## MVP Scope

Keep the first version deliberately simple — no continuous camera, additional hardware, or unnecessary complexity.

| Component | Approach |
| --- | --- |
| Frontend | Next.js, TypeScript |
| Backend | Next.js route handlers |
| Database | PostgreSQL + Drizzle |
| AI | Gemini via BYOK |
| Storage | S3-compatible storage (Cloudflare R2) |
| Input | Photograph upload only |
| Output | Structured knowledge |
| Retrieval | Searchable archive |

## Distribution & Philosophy

- Open source and free to use.
- Bring Your Own Key (BYOK) for AI processing.
- Built for people who regularly think, brainstorm, and work on physical whiteboards.

---

## Local Setup

Copy `.env.example` to `.env.local` and configure PostgreSQL, Google OAuth, the token encryption key, and Cloudflare R2. Register this Google OAuth redirect URI:

```text
http://localhost:3000/api/auth/google/callback
```

Use the matching public URL for production. Generate `TOKEN_ENCRYPTION_KEY` with `openssl rand -base64 32`. Keep all values server-side; do not prefix secrets with `NEXT_PUBLIC_`.

The schema is in `db/schema.ts`. A SQL migration has been generated in `drizzle/`; after setting `DATABASE_URL`, apply it with:

```bash
npm run db:migrate
```

This project does not run migrations automatically. Start the development server with:

```bash
npm run dev
```

## API Endpoints

Google sign-up and login share the OAuth flow. Starting the flow and its callback are public endpoints; the callback creates an account on first sign-in and starts an opaque, server-side session.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/auth/google` | Start Google OAuth sign-in/sign-up |
| `GET` | `/api/auth/google/callback` | Complete OAuth and set the session cookie |
| `GET` | `/api/auth/me` | Return the signed-in user |
| `POST` | `/api/auth/logout` | Revoke the current session |
| `GET` | `/api/ai-credentials` | Return whether an AI key is configured |
| `PUT` | `/api/ai-credentials` | Save the authenticated user's Gemini API key |
| `DELETE` | `/api/ai-credentials` | Remove the authenticated user's Gemini API key |
| `GET` | `/api/boards` | List the user's boards |
| `POST` | `/api/boards` | Create a board from `{ "name": "..." }` |
| `GET` | `/api/boards/{boardId}` | Load a board with its slides and transcripts |
| `DELETE` | `/api/boards/{boardId}` | Delete a board and its stored images |
| `POST` | `/api/boards/{boardId}/slides` | Add a slide using multipart form field `image` |
| `DELETE` | `/api/boards/{boardId}/slides/{slideId}` | Delete a slide and its stored image |
| `GET` | `/api/boards/{boardId}/slides/{slideId}/image` | Stream the original image |
| `POST` | `/api/boards/{boardId}/slides/{slideId}/retry` | Retry AI transcription |
| `GET` | `/api/search?q=...` | Search transcripts and understanding briefs |

All endpoints except the OAuth start and callback require the `wb_session` HttpOnly cookie. The cookie contains an opaque random session token; only its SHA-256 hash is stored in PostgreSQL. Browser JavaScript cannot read the cookie. The AI key and Google OAuth tokens are encrypted at rest with `TOKEN_ENCRYPTION_KEY` and are never returned by these endpoints.

Slide uploads accept JPEG, PNG, and WebP images up to 10 MB. Configure the authenticated user's Gemini key with `PUT /api/ai-credentials` and `{ "provider": "gemini", "apiKey": "..." }` before adding a slide. If no Gemini key is configured, the upload returns an error before storing the image or creating a slide. With a key configured, the original image is saved in R2 and sent to Gemini for transcription; the validated transcript is stored on the slide. If transcription fails, the original image and slide are retained with a failed processing status.

The Gemini prompt, primary model (`GEMINI_MODEL`), and fallback model (`GEMINI_FALLBACK_MODEL`) are configured in `services/gemini.service.ts`. The transcript JSON structure is documented in `docs/whiteboard-transcript.md`.
