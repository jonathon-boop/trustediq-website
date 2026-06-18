# TrustedIQ website — Trusted Tim

A single dark, cyber.fund-styled page (`index.html`):

- **Hero** — the cyber.fund panel grid: a glowing particle **contract** (page +
  text lines + signature + seal) on the left and "How it works" / "What you get"
  info panels on the right.
- **Trusted Tim chat** — embedded directly below the hero: a terminal where
  visitors chat with **Trusted Tim, the Contract Guru** about TrustedIQ.

A space-loader intro plays on first load (logo reveal + progress bar over a calm
starfield). Supports EN/ES/DE; Trusted Tim answers via Claude with a built-in
knowledge-base fallback.

## Run it

```bash
cd trustediq-website
npm install                              # once
ANTHROPIC_API_KEY=sk-ant-... npm start   # live answers
# → http://localhost:8000
```

Without a key the site still runs; Trusted Tim just uses its local knowledge
base until you add one. The key lives **only** on the server — never in any
file that ships to the browser. See `.env.example`.

## Files

| File | What it is |
|------|------------|
| `index.html` | The whole site — cyber.fund hero (panel grid + particle **contract**) + Trusted Tim chat. |
| `chat.css` | Styling (dark terminal theme, panel grid, chat, language switcher). |
| `chat.js` | Chatbot logic, local knowledge base, i18n (EN/ES/DE), and the particle-contract visual. |
| `knowledge.md` | Distilled TrustedIQ knowledge (from the skill pack). Loaded by `server.js` to ground live answers. |
| `intro.css` / `intro.js` | Space-loader intro (logo reveal + progress bar over a calm starfield). Plays once per session. |
| `server.js` | Node/Express server: serves the site + `POST /api/chat` (Claude, grounded in `knowledge.md`) + `GET /api/geo` (IP→language). Holds the API key. |
| `assets/` | Logo (SVG + white SVG + PNG). |

## The assistant

- **Persona:** Trusted Tim, the Contract Guru — warm, witty, precise. Defined in
  the `SYSTEM` prompt in `server.js`.
- **Model:** `claude-haiku-4-5` (cheap + fast; ample for an FAQ assistant).
  Set in `server.js`. *(Haiku rejects `output_config.effort`, so it isn't used.)*
- **Grounding & guardrails** (from the TrustedIQ skill pack): contract-to-cash
  positioning only (never CLM/OCR/legal-search); **never quotes specific
  prices**; cautious, scoped integration wording (never "out of the box");
  no named customers; no sensitive team data; no claims of 100% accuracy or
  automatic writeback.
- **Two answer layers:** live Claude backend (`/api/chat`) when a key is set
  (header shows **live**); otherwise the local keyword knowledge base in
  `chat.js` (header shows **local**). The client falls back automatically.

**Edit answers:** the live persona/facts live in the `SYSTEM` prompt in
`server.js`; the fallback answers live in the `KNOWLEDGE` array in `chat.js`.

## Languages (EN / ES / DE)

- **Auto-detect:** on first load the client calls `GET /api/geo`, which maps the
  visitor's IP to a country → language (best-effort via ip-api.com), falling
  back to the `Accept-Language` header. A manual choice (the EN/ES/DE switcher
  in the top bar) is saved in `localStorage` and always wins.
- **UI** strings are translated in the `I18N` object in `chat.js`.
- **Live answers** are returned in the selected language (the language is sent
  to `/api/chat` and the model is instructed to reply in it).
- *Limitation:* the local fallback knowledge base is English only — non-English
  answers need the live backend (a key). UI + greeting are translated regardless.

## Rate limiting

`server.js` rate-limits `/api/chat` to **30 requests/minute per IP** (in-memory,
fixed window). Over the limit returns `429` and the client falls back to the
local knowledge base. Tune `RL_MAX` / `RL_WINDOW_MS` in `server.js`.

## Sharing / deploying

- **Quick public test (live):** run locally and tunnel — `npx localtunnel --port 8000`
  or `ngrok http 8000`.
- **Hosted:** deploy `server.js` to Render / Railway / Fly / a VM and set
  `ANTHROPIC_API_KEY` as an environment variable there. `app.set('trust proxy')`
  is already on so IP detection works behind a host's proxy.

## Brand notes

DM Sans (headings) · Fragment Mono (terminal text) · Blue `#4752FC` accent ·
dark-ink background · white inverted logo. Lucide-free (terminal aesthetic).
