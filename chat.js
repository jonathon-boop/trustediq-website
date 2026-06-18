/* ===========================================================================
   TrustedIQ assistant — client-side chatbot
   ---------------------------------------------------------------------------
   Knowledge base sourced from the TrustedIQ skill pack
   (skills/trustediq-skill-pack: product overview, value proposition, team).
   Positioning rule: TrustedIQ is contract-to-cash intelligence — NOT a CLM,
   contract repository, OCR tool, or legal-search product.

   Default: answers run ENTIRELY client-side from KNOWLEDGE below — no server,
   no API key, safe to deploy as a static site.

   To use a REAL model instead, set BACKEND_URL to your own serverless endpoint
   that holds the API key server-side and calls Claude. NEVER put an API key in
   this file — it ships to every visitor's browser. See askBackend() below.
   =========================================================================== */

const BACKEND_URL = '/api/chat';                // live Claude backend; falls back to local KB if unreachable
const CONTACT_EMAIL = 'hello@trustediq.com';    // TODO: confirm this inbox is monitored
let lang = 'en';                                // current UI / answer language (en | es | de)

/* ---------- Knowledge base ----------
   Each intent: keywords that trigger it + the answer. Edit freely.
   Best keyword-overlap score wins; multi-word keywords weigh more.          */
const KNOWLEDGE = [
  {
    id: 'whatis',
    keywords: ['what is', 'what does', 'about', 'explain', 'overview', 'product', 'tell me about', 'what do you do'],
    answer:
      "TrustedIQ is an AI-native contract-to-cash intelligence platform. It turns signed contracts into trusted commercial data, reconciles that data across CRM, ERP, billing, finance and revenue systems, and activates it into workflows.\n\nThe signed contract is the source of truth — most businesses run on downstream systems that don't always match what the customer actually signed. TrustedIQ closes that gap.",
  },
  {
    id: 'how',
    keywords: ['how', 'work', 'works', 'process', 'steps', 'do it'],
    answer:
      "Five steps:\n  1. Ingest signed contracts, order forms, amendments, renewals & side letters.\n  2. Extract the key commercial terms — renewal dates, billing schedules, payment terms, uplift clauses, products, entitlements, non-standard terms.\n  3. Build a structured, customer-level contract record of the current commercial truth.\n  4. Reconcile that against systems like Salesforce, HubSpot, NetSuite & billing tools.\n  5. Surface mismatches, missed uplifts & renewal risks — and activate the trusted data back into workflows.",
  },
  {
    id: 'integrations',
    keywords: ['integrate', 'integration', 'connect', 'crm', 'erp', 'salesforce', 'hubspot', 'netsuite', 'billing', 'systems', 'stack', 'api', 'cpq', 'clm'],
    answer:
      "TrustedIQ reconciles contract truth against the systems you already run on — CRM (Salesforce, HubSpot), ERP (NetSuite), billing tools, plus CPQ, CLM and BI. It works alongside your CLM rather than replacing it.\n\nExact connections depend on your system architecture and integration scope — a quick demo is the best way to map it to your stack.",
  },
  {
    id: 'leakage',
    keywords: ['leakage', 'leak', 'revenue', 'lost', 'money', 'reconcile', 'reconciliation', 'mismatch', 'recover', 'uplift', 'missed'],
    answer:
      "Renewal dates, uplift clauses, billing schedules and payment terms get buried across contracts and amendments, so CRM, ERP and billing drift from what was signed — causing missed revenue, billing errors and unreliable reporting.\n\nTrustedIQ extracts those terms and reconciles them against your systems, surfacing missed uplifts, billing mismatches and renewal risks before they become leakage.",
  },
  {
    id: 'accuracy',
    keywords: ['accuracy', 'accurate', 'reliable', 'quality', 'proof', 'results', 'evidence', 'how good', 'trust the data'],
    answer:
      "By centralising commercial data from your source systems, TrustedIQ can reach around 98% contract-data accuracy within a month. On automated deal processing it has hit 100% accuracy with roughly 9 hours a week saved — and it gets sharper on your specific terms and templates over time.\n\nWe're honest about the last mile: a small, transparent manual-review gap always remains rather than claiming 100% across the board.",
  },
  {
    id: 'who',
    keywords: ['who is it for', 'who for', 'audience', 'finance', 'revops', 'cfo', 'legal', 'sales', 'persona', 'use it', 'pe', 'private equity'],
    answer:
      "It's built for the teams that run revenue:\n  • RevOps — CRM accuracy, renewal visibility, forecasting confidence\n  • Finance / CFO — billing accuracy, captured uplifts, audit readiness\n  • Legal — clause and obligation visibility at scale\n  • Sales leadership — trusted renewal and expansion data\n\nIt's also a strong fit for PE-backed and acquisitive businesses with fragmented contract data across entities and systems.",
  },
  {
    id: 'security',
    keywords: ['security', 'secure', 'audit', 'trail', 'compliance', 'governance', 'defensible', 'data integrity', 'source'],
    answer:
      "Every extracted figure is source-linked back to the clause in the signed document, so you get audit-ready, defensible evidence across billing, revenue and obligations. The focus is data integrity and giving you genuine control over your commercial data.",
  },
  {
    id: 'compare',
    keywords: ['compare', 'difference', 'versus', 'vs', 'clm', 'ocr', 'search', 'better', 'competitor', 'alternative', 'repository', 'replace'],
    answer:
      "TrustedIQ isn't a CLM, contract repository, OCR tool or legal-document search. CLMs manage contract workflow and storage; TrustedIQ focuses on what happens *after* signing — extracting the commercial truth and reconciling it across CRM, ERP, billing and finance. It works alongside your CLM, not instead of it.",
  },
  {
    id: 'implementation',
    keywords: ['implement', 'onboard', 'setup', 'set up', 'start', 'get started', 'deploy', 'rollout', 'how long', 'timeline'],
    answer:
      "Getting started is light-touch: connect your contract source and your systems, then run a first reconciliation. That initial pass usually surfaces immediate mismatches and missed revenue — a concrete proof point before any wider rollout.",
  },
  {
    id: 'pricing',
    keywords: ['price', 'pricing', 'cost', 'how much', 'fee', 'plan', 'expensive', 'budget'],
    answer:
      "Pricing depends on your contract volume and the systems you want to reconcile against, so there's no fixed list price. The quickest path is a short demo where we scope it to your setup — type /demo and we'll arrange it.",
  },
  {
    id: 'team',
    keywords: ['team', 'founder', 'founders', 'who are you', 'ceo', 'cpo', 'cto', 'people', 'behind', 'leadership', 'company', 'who runs'],
    answer:
      "TrustedIQ is led by two co-founders:\n  • Jonathon Ilett — CEO & Co-Founder, leading commercial, product direction and strategy.\n  • Ryan Al-Sharieh — Co-Founder & CPO, owning product & engineering. He previously scaled Giraffe360 to $15M ARR and built and sold a US commercial real-estate marketplace.\n\nAlexandre Santos is CTO, leading platform engineering, supported by a lean engineering and AI-QA team across the UK, Europe and beyond.",
  },
  {
    id: 'customers',
    keywords: ['work with', 'customers', 'clients', 'who do you work', 'companies', 'industries', 'sectors', 'customer base', 'who uses'],
    answer:
      "We work with finance and revenue teams at B2B companies where signed contracts drive recurring revenue — typically SaaS, services and subscription businesses, and PE-backed or acquisitive groups with contract data spread across multiple entities and systems. We keep specific customer names private until they're happy to be referenced. Want to see it on your own contracts? Type /demo.",
  },
  {
    id: 'demo',
    keywords: ['demo', 'meeting', 'call', 'book', 'talk', 'contact', 'speak', 'trial', 'get in touch', 'email', 'reach'],
    answer:
      "Happy to. Bring a sample of signed contracts and we'll show you the mismatches and missed revenue hiding in them. Reach us at " + CONTACT_EMAIL + " — or type /demo and we'll set it up.",
    link: 'mailto:' + CONTACT_EMAIL + '?subject=TrustedIQ%20demo',
  },
];

/* ---------- Slash commands (shortcuts) ---------- */
const COMMANDS = {
  '/help':    "I can walk you through the product, introduce the team, or book a demo. Try: \"how does it work?\", \"what does it integrate with?\", \"who is it for?\". Commands: /product · /team · /demo · /pricing",
  '/product': KNOWLEDGE.find(k => k.id === 'whatis').answer,
  '/team':    KNOWLEDGE.find(k => k.id === 'team').answer,
  '/pricing': KNOWLEDGE.find(k => k.id === 'pricing').answer,
  '/demo':    KNOWLEDGE.find(k => k.id === 'demo').answer,
  '/contact': "Reach the team at " + CONTACT_EMAIL + ".",
};
const COMMAND_LINKS = {
  '/demo': 'mailto:' + CONTACT_EMAIL + '?subject=TrustedIQ%20demo',
  '/contact': 'mailto:' + CONTACT_EMAIL,
};

const GREETINGS = ['hi', 'hey', 'hello', 'yo', 'hiya', 'good morning', 'good afternoon'];
const THANKS = ['thanks', 'thank you', 'cheers', 'ta', 'appreciate'];

/* ---------- Matching ---------- */
function matchIntent(text) {
  const q = text.toLowerCase();
  if (GREETINGS.some(g => q === g || q.startsWith(g + ' '))) {
    return "Hi, I'm Trusted Tim, your contract guru. I can walk you through the product, introduce the team, or book you a demo. What would you like to know?";
  }
  if (THANKS.some(t => q.includes(t))) {
    return "Anytime — that's what a contract guru is for. Ask me anything else, or type /demo when you'd like to see it on your own contracts.";
  }
  let best = null, bestScore = 0;
  for (const item of KNOWLEDGE) {
    let score = 0;
    for (const kw of item.keywords) {
      if (q.includes(kw)) score += kw.includes(' ') ? 2 : 1;   // phrases weigh more
    }
    if (score > bestScore) { bestScore = score; best = item; }
  }
  if (best && bestScore > 0) return best;
  return null;
}

const FALLBACK =
  "I'm not sure I have that one yet. I can explain how TrustedIQ works, what it integrates with, how it surfaces revenue leakage, who it's for, pricing, or the team. Try one of those — or type /demo.";

/* ---------- Real backend (server.js) ----------
   Posts the message + recent history to /api/chat, which calls Claude with the
   API key held server-side. This browser code never sees the key. */
async function askBackend(message, history) {
  const res = await fetch(BACKEND_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, history, lang }),
  });
  if (!res.ok) throw new Error('backend error');
  const data = await res.json();
  if (!data.reply) throw new Error('empty reply');
  return data.reply;
}

/* Build a reply from the local knowledge base (fallback + slash commands). */
function localReply(message) {
  const c = message.trim().toLowerCase();
  if (COMMANDS[c]) return { reply: COMMANDS[c], link: COMMAND_LINKS[c] || null };
  if (c.startsWith('/')) return { reply: `Unknown command "${c}". Type /help for what I can do.`, link: null };
  const m = matchIntent(message);
  if (m == null) return { reply: FALLBACK, link: null };
  if (typeof m === 'string') return { reply: m, link: null };
  return { reply: m.answer, link: m.link || null };
}

/* ---------- UI ---------- */
const chat = document.getElementById('chat');
const form = document.getElementById('console');
const input = document.getElementById('cmdInput');
const suggest = document.getElementById('suggest');
const connMode = document.getElementById('connMode');

const wait = (ms) => new Promise(r => setTimeout(r, ms));

// Conversation history sent to the backend for context.
const history = [];
function setMode(mode) { if (connMode) connMode.textContent = mode; }

/* ---------- Internationalisation (EN / ES / DE) ----------
   UI chrome + greeting. Live answers are returned in `lang` by the backend;
   the local knowledge-base fallback answers in English. */
const I18N = {
  en: {
    status: 'Trusted Tim · Online',
    cap: 'The intelligence layer for contract-to-cash',
    howLabel: 'How it works',
    how1: 'Reads every signed contract', how2: 'Extracts the commercial truth', how3: 'Reconciles across your systems',
    getLabel: 'What you get',
    get1: '~98% contract-to-system accuracy', get2: 'Continuous reconciliation', get3: 'Clause-level audit trail',
    helper: 'Ask Trusted Tim below — or type <span class="accent">/demo</span>.',
    sugProduct: 'Product', sugTeam: 'Team', sugDemo: 'Book a demo', sugAsk: 'Ask us anything',
    inputPh: 'Ask a question, or type /help',
    send: 'send',
    footnote: 'Trusted Tim can occasionally get things wrong — for anything specific, <a href="mailto:hello@trustediq.com">book a demo</a>.',
    greeting: "Hi, I'm Trusted Tim, your contract guru 👋  I can walk you through the product, introduce the team, or book you a demo. Or just ask me anything about turning signed contracts into trusted data.",
    askPh: 'Go ahead — ask anything about TrustedIQ',
  },
  es: {
    status: 'Trusted Tim · En línea',
    cap: 'La capa de inteligencia para contract-to-cash',
    howLabel: 'Cómo funciona',
    how1: 'Lee cada contrato firmado', how2: 'Extrae la verdad comercial', how3: 'Concilia con tus sistemas',
    getLabel: 'Qué obtienes',
    get1: '~98% de precisión contrato-sistema', get2: 'Conciliación continua', get3: 'Rastro de auditoría por cláusula',
    helper: 'Pregunta a Trusted Tim abajo — o escribe <span class="accent">/demo</span>.',
    sugProduct: 'Producto', sugTeam: 'Equipo', sugDemo: 'Reservar demo', sugAsk: 'Pregúntanos lo que sea',
    inputPh: 'Haz una pregunta o escribe /help',
    send: 'enviar',
    footnote: 'Trusted Tim puede equivocarse a veces — para algo concreto, <a href="mailto:hello@trustediq.com">reserva una demo</a>.',
    greeting: "Hola, soy Trusted Tim, tu gurú de contratos 👋  Puedo explicarte el producto, presentarte al equipo o reservarte una demo. O pregúntame lo que sea sobre convertir contratos firmados en datos fiables.",
    askPh: 'Adelante — pregúntame lo que sea sobre TrustedIQ',
  },
  de: {
    status: 'Trusted Tim · Online',
    cap: 'Die Intelligence-Ebene für Contract-to-Cash',
    howLabel: 'So funktioniert es',
    how1: 'Liest jeden unterschriebenen Vertrag', how2: 'Extrahiert die kommerzielle Wahrheit', how3: 'Gleicht mit deinen Systemen ab',
    getLabel: 'Das bekommst du',
    get1: '~98% Vertrag-System-Genauigkeit', get2: 'Kontinuierlicher Abgleich', get3: 'Prüfpfad auf Klauselebene',
    helper: 'Frag Trusted Tim unten — oder tippe <span class="accent">/demo</span>.',
    sugProduct: 'Produkt', sugTeam: 'Team', sugDemo: 'Demo buchen', sugAsk: 'Frag uns alles',
    inputPh: 'Stell eine Frage oder tippe /help',
    send: 'senden',
    footnote: 'Trusted Tim kann sich gelegentlich irren — für Konkretes <a href="mailto:hello@trustediq.com">buche eine Demo</a>.',
    greeting: "Hallo, ich bin Trusted Tim, dein Vertrags-Guru 👋  Ich kann dir das Produkt zeigen, das Team vorstellen oder eine Demo buchen. Oder frag mich einfach alles darüber, wie man unterschriebene Verträge in verlässliche Daten verwandelt.",
    askPh: 'Nur zu — frag mich alles über TrustedIQ',
  },
};

function applyLang(l, persist) {
  if (!I18N[l]) l = 'en';
  lang = l;
  const dict = I18N[l];
  document.documentElement.lang = l;
  if (persist) localStorage.setItem('tiq_lang', l);

  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = dict[el.dataset.i18n] ?? el.textContent; });
  document.querySelectorAll('[data-i18n-html]').forEach(el => { el.innerHTML = dict[el.dataset.i18nHtml] ?? el.innerHTML; });
  document.querySelectorAll('[data-i18n-ph]').forEach(el => { el.placeholder = dict[el.dataset.i18nPh] ?? el.placeholder; });

  document.querySelectorAll('#langSwitch .lang').forEach(b => b.classList.toggle('active', b.dataset.lang === l));
}

async function detectLang() {
  const saved = localStorage.getItem('tiq_lang');
  if (saved && I18N[saved]) return saved;            // explicit choice wins
  try {
    const r = await fetch('/api/geo');               // IP-based suggestion from the server
    if (r.ok) { const d = await r.json(); if (d.lang && I18N[d.lang]) return d.lang; }
  } catch (e) { /* fall through */ }
  const nav = (navigator.language || 'en').slice(0, 2);
  return I18N[nav] ? nav : 'en';
}

// Language switcher (top bar) — also re-greet in the new language so the
// chat box doesn't stay in the previous language.
document.querySelectorAll('#langSwitch .lang').forEach(b => {
  b.addEventListener('click', async () => {
    if (b.dataset.lang === lang) return;
    applyLang(b.dataset.lang, true);
    chat.innerHTML = '';
    history.length = 0;
    const t = showTyping();
    await wait(400);
    t.remove();
    addMessage('bot', I18N[lang].greeting);
  });
});

function addMessage(who, text, isHTML) {
  const el = document.createElement('div');
  el.className = 'msg ' + (who === 'you' ? 'user' : 'bot');
  const w = document.createElement('span'); w.className = 'who'; w.textContent = who === 'you' ? 'you ›' : 'tim ›';
  const b = document.createElement('span'); b.className = 'body';
  if (isHTML) b.innerHTML = text; else b.textContent = text;
  el.appendChild(w); el.appendChild(b);
  chat.appendChild(el);
  chat.scrollTop = chat.scrollHeight;
  return el;
}

function showTyping() {
  const el = document.createElement('div');
  el.className = 'msg bot';
  el.innerHTML = '<span class="who">tim ›</span><span class="typing"><i></i><i></i><i></i></span>';
  chat.appendChild(el);
  chat.scrollTop = chat.scrollHeight;
  return el;
}

// Turn an email address in the text into a clickable mailto link.
function linkify(text) {
  return text.replace(/([\w.+-]+@[\w-]+\.[\w.-]+)/g, '<a href="mailto:$1">$1</a>');
}

async function answer(message) {
  const cmd = message.trim().toLowerCase();
  const typingEl = showTyping();
  let reply, link = null;

  if (COMMANDS[cmd]) {
    // Slash commands are always handled locally — instant, and can open mailto.
    reply = COMMANDS[cmd];
    link = COMMAND_LINKS[cmd] || null;
    await wait(250);
  } else if (BACKEND_URL) {
    try {
      reply = await askBackend(message, history.slice(-10));
      setMode('live');
    } catch (e) {
      const local = localReply(message);     // graceful fallback to knowledge base
      reply = local.reply; link = local.link;
      setMode('local');
    }
  } else {
    const local = localReply(message);
    reply = local.reply; link = local.link;
    await wait(350 + Math.min(reply.length * 3, 700));
  }

  typingEl.remove();
  addMessage('bot', linkify(reply), true);
  history.push({ role: 'user', content: message }, { role: 'assistant', content: reply });
  if (link) window.location.href = link;
}

function send(message) {
  const text = message.trim();
  if (!text) return;
  addMessage('you', text);
  answer(text);
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  send(input.value);
  input.value = '';
});

/* Primary action chips: data-send sends text, data-cmd runs a command,
   data-ask just focuses the input. */
suggest.querySelectorAll('button').forEach(btn => {
  btn.addEventListener('click', () => {
    if (btn.dataset.ask) {
      input.focus();
      input.placeholder = I18N[lang].askPh;
      return;
    }
    if (btn.dataset.cmd) send(btn.dataset.cmd);
    else if (btn.dataset.send) send(btn.dataset.send);
    input.focus();
  });
});

/* ---------- Particle contract (cyber.fund-style hero visual) ----------
   A signed contract/document drawn as blue dots — page outline, lines of
   "text", a signature and a seal — gently swaying in 3D for depth. */
(function contract() {
  const canvas = document.getElementById('cloud');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const BLUE = '71, 82, 252';
  let w = 0, h = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
  let t = 0;

  // Build the document point cloud once (centred at origin, flat z=0 plane).
  const pts = [];
  const pw = 0.6, ph = 0.82;                 // page half-width / half-height
  const left = -pw + 0.12, avail = 2 * pw - 0.24;

  for (let x = -pw; x <= pw + 1e-6; x += 0.045) { pts.push({ x, y: ph }); pts.push({ x, y: -ph }); }
  for (let y = -ph; y <= ph + 1e-6; y += 0.045) { pts.push({ x: -pw, y }); pts.push({ x: pw, y }); }

  // Title (two short denser rows near the top)
  for (const ty of [0.66, 0.62]) for (let x = left; x <= left + avail * 0.45; x += 0.05) pts.push({ x, y: ty });

  // Body text lines (varying right ends)
  const rows = [[0.46, 0.92], [0.34, 0.7], [0.22, 0.9], [0.10, 0.6], [-0.02, 0.88], [-0.14, 0.74], [-0.26, 0.5]];
  for (const [ry, frac] of rows) for (let x = left; x <= left + avail * frac; x += 0.06) pts.push({ x, y: ry });

  // Signature (wavy line, bottom-left)
  for (let x = -0.28; x <= 0.18; x += 0.028) pts.push({ x, y: -0.58 + 0.07 * Math.sin((x + 0.28) * 16) });

  // Seal (small ring, bottom-right)
  for (let a = 0; a < Math.PI * 2; a += 0.32) pts.push({ x: 0.34 + 0.1 * Math.cos(a), y: -0.6 + 0.1 * Math.sin(a) });

  function resize() {
    const r = canvas.getBoundingClientRect();
    w = r.width; h = r.height;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function frame() {
    ctx.clearRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.46;
    const a = 0.5 * Math.sin(t);             // gentle left-right sway
    const ca = Math.cos(a), sa = Math.sin(a);
    const tilt = 0.16, ct = Math.cos(tilt), st = Math.sin(tilt);
    for (const p of pts) {
      let x = p.x * ca;                       // rotate flat page around Y
      let z = p.x * sa;
      let y = p.y * ct - z * st;              // slight X tilt for depth
      z = p.y * st + z * ct;
      const depth = Math.max(0, Math.min(1, (z + 0.7) / 1.4));
      const f = 1.25 / (1.25 + z);            // perspective
      ctx.fillStyle = `rgba(${BLUE}, ${0.18 + depth * 0.72})`;
      ctx.beginPath();
      ctx.arc(cx + x * R * f, cy - y * R * f, 0.6 + depth * 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    t += 0.012;
    requestAnimationFrame(frame);
  }
  resize();
  window.addEventListener('resize', resize);
  requestAnimationFrame(frame);
})();

/* ---------- Init: detect language, then greet ---------- */
(async function init() {
  const detected = await detectLang();
  applyLang(detected, false);          // auto-detected; don't lock the choice
  await wait(200);
  const t = showTyping();
  await wait(650);
  t.remove();
  addMessage('bot', I18N[lang].greeting);
})();
