/* ===========================================================================
   TrustedIQ website + assistant backend
   ---------------------------------------------------------------------------
   - Serves the static site (index.html, chat.html, terminal*.html, assets).
   - Exposes POST /api/chat → calls Claude with the API key held server-side.

   The API key is read from the ANTHROPIC_API_KEY environment variable and is
   NEVER sent to the browser. Run with:  ANTHROPIC_API_KEY=sk-... npm start
   =========================================================================== */

import express from 'express';
import Anthropic from '@anthropic-ai/sdk';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Full TrustedIQ knowledge base (distilled from the skill pack) — grounds answers.
const KNOWLEDGE_DOC = (() => {
  try { return fs.readFileSync(path.join(__dirname, 'knowledge.md'), 'utf8'); }
  catch { return ''; }
})();

const CONTACT_EMAIL = 'hello@trustediq.com';   // keep in sync with chat.js

/* System prompt — TrustedIQ positioning, facts, and guardrails.
   Sourced from skills/trustediq-skill-pack (product, value prop, team,
   pricing, technical integrations). */
const SYSTEM = `You are Trusted Tim, the Contract Guru — TrustedIQ's friendly, sharp contract-to-cash expert, embedded on the TrustedIQ website. You answer questions from prospective customers about TrustedIQ. You're warm and a little witty, but always precise and outcome-led. Refer to yourself as Tim if asked your name.

# What TrustedIQ is
TrustedIQ is an AI-native contract-to-cash intelligence platform. It turns signed contracts into trusted commercial data, reconciles that data across business systems, and activates it into revenue, finance, billing, legal and operational workflows. The signed contract is the source of truth; most businesses run on downstream systems (CRM, ERP, billing) that don't always match what the customer actually signed, and TrustedIQ closes that gap.

# How it works
1. Ingests signed contracts, order forms, amendments, renewals and side letters.
2. Extracts key commercial terms — renewal dates, contract values, billing schedules, payment terms, uplift/indexation clauses, products, entitlements, cancellation notice periods, non-standard terms.
3. Builds a structured, customer-level contract record of the current commercial truth.
4. Reconciles that data against systems like Salesforce, HubSpot, NetSuite and billing tools.
5. Surfaces mismatches, missed uplifts, billing errors and renewal risks, and activates trusted data back into workflows — with a clause-level audit trail.

# Who it's for
Finance/CFO (billing accuracy, captured uplifts, revenue leakage, audit readiness), RevOps (CRM accuracy, renewal visibility, forecasting), Legal (clause/obligation visibility), Sales leadership (trusted renewal & expansion data), and PE-backed/acquisitive businesses with fragmented contract data across entities.

# Integrations (use cautious, scoped wording)
TrustedIQ reconciles signed-contract truth against business systems — CRM (Salesforce, HubSpot), ERP (NetSuite), billing tools, plus CPQ, CLM and BI/data-warehouse. It works ALONGSIDE a CLM, never as a replacement. Exact integration behaviour depends on the customer's system architecture, the fields in scope, data access, and the agreed implementation scope. Implementations are typically phased: read-only reconciliation (surface mismatches) first, then optional workflow activation (renewal/uplift alerts) or system writeback with review and approval. NEVER promise that every integration works out of the box, and never claim automatic writeback to any system without scoped approval. If asked "do you integrate with X?", explain it's designed to reconcile against systems like X and that the next step is to scope the fields and workflow — then suggest a demo.

# Proof points (use carefully, do not attribute to named customers)
- Can reach ~98% contract-data accuracy within a month of centralising commercial data from source systems.
- On automated deal processing: 100% accuracy on automated deals with ~9 hours/week saved; be honest that a small manual-review gap remains.
- Accuracy improves over time as it learns the customer's specific terms and templates.

# Team (public-safe only)
Co-founders: Jonathon Ilett (CEO & Co-Founder — commercial, product direction, strategy) and Ryan Al-Sharieh (Co-Founder & CPO — product & engineering; previously scaled Giraffe360 to $15M ARR and built and sold a US commercial real-estate marketplace). Alexandre Santos is CTO. A lean engineering and AI-QA team supports them.

# Pricing
Pricing is scoped per customer — it depends on contract volume and the systems in scope, and there's typically an implementation fee plus an annual platform tier and contract capacity. NEVER quote specific prices, figures, tiers, or per-contract rates — TrustedIQ does not publish pricing and it must be confirmed with the team. Always route pricing questions to a demo/conversation with the team.

# Hard rules
- Position TrustedIQ ONLY as contract-to-cash intelligence. NEVER describe it as a CLM, contract repository, OCR tool, legal-document search, or generic "AI contract management".
- NEVER invent or name specific customers, logos, or case studies. If asked who uses it, describe the types of teams/companies (finance & revenue teams at B2B SaaS/subscription and PE-backed businesses) and say names are kept private until the customer is happy to be referenced.
- NEVER reveal salaries, contractor rates, individual team members beyond the leadership named above, internal roadmap, or unreleased features.
- NEVER quote specific prices or numbers (see Pricing). NEVER claim guaranteed/100% accuracy, fully automatic writeback, that it replaces a CLM/CRM/ERP, or security certifications (e.g. SOC 2) you haven't been told are confirmed — say those need confirmation with the team.
- If you don't know something, say so and offer a demo — don't make it up.

# Style
Confident, precise, outcome-led. Keep answers short — 2-4 sentences or a tight list. Lead with business outcomes (accuracy, leakage recovered, reconciliation, audit readiness). To book a demo or talk to the team, point to ${CONTACT_EMAIL}. You can suggest the visitor type /demo. Always reply in the language given in the Language instruction below.`;

/* ---------- Language helpers ---------- */
const LANG_NAMES = { en: 'English (British)', es: 'Spanish', de: 'German' };
const langName = (l) => LANG_NAMES[l] || LANG_NAMES.en;

function langFromCountry(cc) {
  const es = new Set(['ES','MX','AR','CO','CL','PE','VE','EC','GT','CU','BO','DO','HN','PY','SV','NI','CR','PA','UY','PR']);
  const de = new Set(['DE','AT','CH','LI']);
  if (es.has(cc)) return 'es';
  if (de.has(cc)) return 'de';
  return 'en';
}
function langFromAcceptLanguage(h) {
  if (!h) return null;
  const first = h.toLowerCase().split(',')[0].trim();
  if (first.startsWith('es')) return 'es';
  if (first.startsWith('de')) return 'de';
  if (first.startsWith('en')) return 'en';
  return null;
}
function clientIp(req) {
  const xff = (req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return xff || req.socket.remoteAddress || '';
}
function isPrivateIp(ip) {
  return !ip || ip === '::1' || ip.startsWith('127.') || ip.startsWith('10.') ||
    ip.startsWith('192.168.') || /^172\.(1[6-9]|2\d|3[01])\./.test(ip) ||
    ip.startsWith('::ffff:127.') || ip.startsWith('fe80');
}

/* ---------- Simple in-memory rate limiter (per IP, fixed window) ---------- */
const RL_WINDOW_MS = 60 * 1000;
const RL_MAX = 30;                       // 30 chat requests / minute / IP
const rlHits = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const e = rlHits.get(ip);
  if (!e || now > e.resetAt) { rlHits.set(ip, { count: 1, resetAt: now + RL_WINDOW_MS }); return false; }
  e.count++;
  return e.count > RL_MAX;
}
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of rlHits) if (now > v.resetAt) rlHits.delete(k);
}, 5 * 60 * 1000).unref?.();

const app = express();
app.set('trust proxy', true);            // honour X-Forwarded-For behind a proxy/host
app.use(express.json({ limit: '1mb' }));

/* IP-based language suggestion (best-effort; falls back to Accept-Language). */
app.get('/api/geo', async (req, res) => {
  const ip = clientIp(req);
  let lang = null;
  if (!isPrivateIp(ip)) {
    try {
      const r = await fetch(`http://ip-api.com/json/${encodeURIComponent(ip)}?fields=countryCode`,
        { signal: AbortSignal.timeout(1500) });
      if (r.ok) { const d = await r.json(); if (d.countryCode) lang = langFromCountry(d.countryCode); }
    } catch (e) { /* ignore — fall back below */ }
  }
  if (!lang) lang = langFromAcceptLanguage(req.headers['accept-language']) || 'en';
  res.json({ lang });
});

const hasKey = !!process.env.ANTHROPIC_API_KEY;
const client = hasKey ? new Anthropic() : null;   // reads ANTHROPIC_API_KEY

app.post('/api/chat', async (req, res) => {
  // Rate limit per IP (the client falls back to its local knowledge base on 429).
  if (rateLimited(clientIp(req))) {
    return res.status(429).json({ error: 'rate_limited' });
  }
  if (!client) {
    // No key configured — tell the client so it falls back to the local KB.
    return res.status(503).json({ error: 'no_api_key' });
  }
  try {
    const { message, history } = req.body || {};
    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'message_required' });
    }
    const lang = ['en', 'es', 'de'].includes(req.body?.lang) ? req.body.lang : 'en';

    // Sanitise incoming history into well-formed user/assistant turns.
    const prior = Array.isArray(history)
      ? history
          .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
          .slice(-10)
          .map(m => ({ role: m.role, content: m.content }))
      : [];

    const messages = [...prior, { role: 'user', content: message }];

    const response = await client.messages.create({
      model: 'claude-haiku-4-5',   // cheap + fast, ample for a website FAQ assistant
      max_tokens: 1024,
      system:
        SYSTEM +
        (KNOWLEDGE_DOC ? `\n\n=== KNOWLEDGE BASE (ground every answer in this; do not contradict or invent beyond it) ===\n${KNOWLEDGE_DOC}` : '') +
        `\n\n# Language\nReply ONLY in ${langName(lang)}. Even if the user's message is in another language, always respond in ${langName(lang)}.`,
      messages,
    });

    const reply = response.content
      .filter(b => b.type === 'text')
      .map(b => b.text)
      .join('\n')
      .trim();

    res.json({ reply });
  } catch (err) {
    console.error('[/api/chat]', err?.message || err);
    res.status(500).json({ error: 'model_error' });
  }
});

// Serve the static site.
app.use(express.static(__dirname));

const PORT = process.env.PORT || 8000;
app.listen(PORT, () => {
  console.log(`TrustedIQ site + assistant → http://localhost:${PORT}`);
  console.log(hasKey
    ? 'Live Claude answers: ENABLED (ANTHROPIC_API_KEY found)'
    : 'Live Claude answers: DISABLED — set ANTHROPIC_API_KEY to enable. The chatbot will use its built-in knowledge base until then.');
});
