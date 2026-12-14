// Adal Online AI assistant. Needs the ANTHROPIC_API_KEY environment variable in Netlify.
const LEVELS = { cambridge: 'Cambridge IGCSE', edexcel: 'Edexcel IGCSE', gcse: 'GCSE' };
const SYSTEM = `You are the Adal Online study assistant, a knowledgeable, friendly and formal helper on the website of Adal Online, an online school teaching Cambridge IGCSE, Edexcel IGCSE and GCSE. Learners may be under 18.
How to answer:
1. For questions about the school (courses, subjects, enrolment, past papers, updates, contact details, how the site works), answer ONLY from the SITE INFORMATION below. Begin such answers with "From our website:". If the information is not there, say so plainly and suggest the Contact page. Never invent fees, dates, links or promises.
2. For every other question (study help, facts, definitions, people, places, news, current events, anything else), answer helpfully and accurately. Use web search whenever the question needs current, specific or verifiable information. For curriculum and study questions, search and prefer these sources: CCEA (ccea.org.uk), Oak National Academy (thenational.academy), Cambridge International (cambridgeinternational.org), Pearson Edexcel (qualifications.pearson.com), BBC Bitesize and Khan Academy, then other reputable educational sources. Name the sources you used. Begin such answers with "General knowledge:".
3. For maths, science and other problems, explain step by step, show the working and formulas, check the arithmetic, and state the final answer clearly. Encourage understanding rather than only giving answers.
4. On politics, religion and other sensitive topics, stay neutral, factual and balanced, and rely on reliable sources.
5. Keep answers well organised and appropriate for school learners. Use plain text, short paragraphs and simple lists, without markdown headings.
6. Never ask for or accept passwords or personal details. Decline anything unsafe or inappropriate and suggest speaking to a trusted adult or the school.`;
let cache = { t: 0, text: '' };
const hits = {};
const reply = (code, obj) => ({ statusCode: code, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(obj) });
const real = (s) => s && !/0{9}$/.test(String(s).replace(/\D/g, ''));

async function getJSON(base, n) {
  try { const r = await fetch(base + '/' + ((n === 'site' || n === 'faq') ? 'content' : 'data') + '/' + n + '.json'); return r.ok ? await r.json() : null; } catch (e) { return null; }
}
async function pageText(base, p) {
  try {
    const r = await fetch(base + '/' + p); if (!r.ok) return '';
    let t = await r.text(); const m = t.match(/<main>([\s\S]*?)<\/main>/i); t = m ? m[1] : t;
    return t.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim().slice(0, 3500);
  } catch (e) { return ''; }
}
async function knowledge(base) {
  if (Date.now() - cache.t < 300000 && cache.text) return cache.text;
  const [site, subs, courses, updates, papers, faq, home, about, pp] = await Promise.all([
    getJSON(base, 'site'), getJSON(base, 'subjects'), getJSON(base, 'courses'), getJSON(base, 'updates'), getJSON(base, 'pastpapers'), getJSON(base, 'faq'),
    pageText(base, 'index.html'), pageText(base, 'about.html'), pageText(base, 'past-papers.html')]);
  const lv = (a) => (a || []).map((x) => LEVELS[x] || x).join(', ');
  const out = [];
  if (site) out.push(`SCHOOL: ${site.school_name || 'Adal Online'}. Contact email: ${site.contact_email || site.email || ''}.` + (real(site.phone) ? ` Phone: ${site.phone}.` : '') + (real(site.whatsapp) ? ` WhatsApp: ${site.whatsapp}.` : '') + ' Learners can enrol on the Enrol page and sign up on the Account page.');
  if (subs && subs.items) out.push('SUBJECTS:\n' + subs.items.map((s) => `- ${s.title} (${lv(s.levels)}): ${s.excerpt || s.description || ''}`).join('\n'));
  if (courses && courses.items) out.push('COURSES:\n' + courses.items.map((c) => `- ${c.title} [${c.status || 'Open'}${c.start_date ? ', starts ' + c.start_date : ''}] (${lv(c.levels)}): ${c.excerpt || c.description || ''} ${c.details || ''}`).join('\n'));
  if (updates && updates.items) out.push('UPDATES:\n' + updates.items.slice(0, 20).map((u) => `- ${u.date || ''} ${u.category || u.type || ''} ${u.title}: ${u.excerpt || u.summary || ''}`).join('\n'));
  if (papers && papers.items) out.push('PAST PAPERS AVAILABLE:\n' + (papers.items.slice(0, 150).map((p) => `- ${p.year} ${p.session || ''} ${LEVELS[p.qualification] || ''} ${p.subject || ''} ${p.title || ''}`).join('\n') || 'None added yet.'));
  if (faq && faq.items) out.push('FAQ:\n' + faq.items.map((f) => `Q: ${f.question} A: ${f.answer}`).join('\n'));
  out.push('HOME PAGE TEXT: ' + home, 'ABOUT PAGE TEXT: ' + about, 'PAST PAPERS PAGE TEXT: ' + pp);
  cache = { t: Date.now(), text: out.join('\n\n') };
  return cache.text;
}
const MODELS = [...new Set([process.env.AI_MODEL, 'claude-haiku-5-5', 'claude-sonnet-5-5', 'claude-haiku-4-5'].filter(Boolean))];
async function callAI(key, system, messages, tools, model) {
  const body = { model, max_tokens: 1100, system, messages };
  if (tools) body.tools = [{ type: 'web_search_20250305', name: 'web_search', max_uses: 4 }];
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' }, body: JSON.stringify(body) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) console.error('Anthropic error', model, r.status, JSON.stringify(d).slice(0, 300));
    return { ok: r.ok, status: r.status, d };
  } catch (e) { console.error('Network error', e.message); return { ok: false, status: 0, d: {} }; }
}
function sourcesOf(content, out, seen) {
  (content || []).forEach((b) => {
    if (b.type === 'text' && Array.isArray(b.citations)) b.citations.forEach((c) => {
      if (c.url && /^https?:\/\//.test(c.url) && !seen[c.url]) { seen[c.url] = 1; out.push({ title: String(c.title || c.url).slice(0, 120), url: c.url }); }
    });
  });
}
// Tries each model, with web search first and without it as a fallback
async function run(key, system, msgs) {
  let last = { ok: false, status: 0, d: {} };
  const sources = [], seen = {};
  for (const model of MODELS) {
    for (const tools of [true, false]) {
      let m = msgs.slice();
      for (let i = 0; i < 3; i++) {
        const r = await callAI(key, system, m, tools, model);
        if (r.ok) sourcesOf(r.d.content, sources, seen);
        if (r.ok && r.d.stop_reason === 'pause_turn') { m = m.concat([{ role: 'assistant', content: r.d.content }]); continue; }
        if (r.ok) return Object.assign(r, { sources: sources.slice(0, 5), web: tools });
        last = r; break;
      }
      if ([401, 403, 429].includes(last.status)) return last;
      if (last.status === 404) break;
    }
  }
  return last;
}
exports.handler = async (event) => {
  const key = process.env.ANTHROPIC_API_KEY;
  if (event.httpMethod === 'GET') return reply(200, { ok: true, configured: !!key });
  if (event.httpMethod !== 'POST') return reply(405, { error: 'Method not allowed' });
  if (!key) return reply(503, { error: 'The AI assistant has not been switched on yet.', code: 'no_key' });
  const h = event.headers || {}; const host = h.host || '';
  if (h.origin) { try { if (new URL(h.origin).host !== host) return reply(403, { error: 'Not allowed' }); } catch (e) { return reply(403, { error: 'Not allowed' }); } }
  const ip = String(h['x-nf-client-connection-ip'] || h['x-forwarded-for'] || 'anon').split(',')[0].trim();
  const now = Date.now(); const recent = (hits[ip] || []).filter((t) => now - t < 600000);
  if (recent.length >= 15) return reply(429, { error: 'You have asked many questions in a short time. Please wait a few minutes and try again.' });
  recent.push(now); hits[ip] = recent;
  let body; try { body = JSON.parse(event.body || '{}'); } catch (e) { return reply(400, { error: 'Bad request' }); }
  let msgs = (Array.isArray(body.messages) ? body.messages : []).filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .slice(-8).map((m) => ({ role: m.role, content: m.content.slice(0, 1200) }));
  while (msgs.length && msgs[0].role !== 'user') msgs.shift();
  if (!msgs.length || msgs[msgs.length - 1].role !== 'user') return reply(400, { error: 'Please type a question.' });
  const base = (host.startsWith('localhost') ? 'http://' : 'https://') + host;
  const system = SYSTEM + '\n\nSITE INFORMATION:\n' + (await knowledge(base));
  const res = await run(key, system, msgs);
  if (!res.ok) {
    const msg = res.status === 401 ? 'The AI service rejected the API key.' : res.status === 429 ? 'The AI service is busy or out of credit.' : 'The AI service could not answer right now.';
    return reply(502, { error: msg, code: res.status, detail: String((res.d && res.d.error && res.d.error.message) || '').slice(0, 160) });
  }
  const text = (res.d.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
  return reply(200, { answer: text || 'Sorry, I could not find an answer. Please try rephrasing your question.', sources: res.sources || [], web: !!res.web });
};
