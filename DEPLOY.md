# Deploying Trusted Tim (shareable live URL)

Goal: a public URL your colleague can open, with live answers. The API key is
pasted into the **host's dashboard** — never into the code, and never sent to
anyone. (`.env` and `node_modules` are already git-ignored.)

---

## Recommended: Render (free, dashboard env var)

**1. Put the project in a GitHub repo** (private is fine). From this folder:

```bash
cd /Users/jonathonilett/Claude/trustediq-website
git init
git add .
git commit -m "TrustedIQ site + Trusted Tim"
# create an empty repo on github.com first, then:
git remote add origin https://github.com/<you>/trustediq-website.git
git branch -M main
git push -u origin main
```

> The `.gitignore` keeps `node_modules/` and `.env` out of the repo. Do **not**
> commit your API key.

**2. Deploy on Render**
- Go to [render.com](https://render.com) → **New** → **Blueprint**.
- Connect the GitHub repo. Render reads `render.yaml` and configures the service.
- (Or **New → Web Service**, pick the repo, Build `npm install`, Start `node server.js`.)

**3. Add the API key (this is the important step)**
- In the new service → **Environment** → **Add Environment Variable**:
  - Key: `ANTHROPIC_API_KEY`
  - Value: your key from [console.anthropic.com](https://console.anthropic.com) → API Keys
- Save. Render redeploys.

**4. Open the URL** Render gives you (e.g. `https://trustediq-trusted-tim.onrender.com`) and share it. The chat header should read **live**.

> Free tier sleeps after ~15 min idle, so the first hit after a pause takes a
> few seconds to wake. Fine for a colleague test; upgrade the plan for always-on.

---

## Alternatives (CLI, no GitHub needed)

**Railway** — [railway.app](https://railway.app):
```bash
npm i -g @railway/cli
railway login
railway init
railway up                       # deploys this folder (uses the Dockerfile)
railway variables set ANTHROPIC_API_KEY=sk-ant-...
railway domain                   # get a public URL
```

**Fly.io** — [fly.io](https://fly.io) (uses the Dockerfile):
```bash
fly launch --no-deploy           # generates fly.toml; accept defaults
fly secrets set ANTHROPIC_API_KEY=sk-ant-...
fly deploy
```

---

## Notes
- The server reads the key from `ANTHROPIC_API_KEY` and never exposes it to the
  browser. Without the key set, the site still works but Tim uses the offline
  knowledge base ("local" in the header).
- The model is `claude-haiku-4-5` and answers are grounded in `knowledge.md`
  (both set in `server.js`).
- `/api/chat` is rate-limited to 30 requests/min per IP.
- Confirm the contact inbox (`hello@trustediq.com`, in `server.js` and
  `chat.js`) before sharing widely.
