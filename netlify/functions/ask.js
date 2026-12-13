// Adal Online AI assistant. Needs the ANTHROPIC_API_KEY environment variable in Netlify.
const LEVELS = { cambridge: 'Cambridge IGCSE', edexcel: 'Edexcel IGCSE', gcse: 'GCSE' };
const SYSTEM = `You are the Adal Online study assistant, a friendly and formal helper on the website of Adal Online, an online school teaching Cambridge IGCSE, Edexcel IGCSE and GCSE. Learners may be under 18.
How to answer:
1. For questions about the school (courses, subjects, enrolment, past papers, updates, contact details, how the site works), answer ONLY from the SITE INFORMATION below. Begin such answers with "From our website:". If the information is not there, say so plainly and suggest the Contact page. Never invent fees, dates, links or promises.
2. For general knowledge or study questions (for example a maths or science topic, a definition, a historical fact, exam technique), answer from your own knowledge and use web search when the question needs current or specific information. Begin such answers with "General knowledge:".
3. When helping with a study question, explain step by step in clear language and encourage understanding rather than only giving final answers.
4. Keep answers concise, well organised and appropriate for school learners. Use plain text without markdown headings.
5. Never ask for or accept passwords or personal details. Decline anything unsafe or inappropriate and suggest speaking to a trusted adult or the school.`;
let cache = { t: 0, text: '' };
const hits = {};
const reply = (code, obj) => ({ statusCode: code, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(obj) });
const real = (s) => s && !/0{9}$/.test(String(s).replace(/\D/g, ''));

async function getJSON(base, n) {
  try { const r = await fetch(base + '/content/' + n + '.json'); return r.ok ? await r.json() : null; } catch (e) { return null; }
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
  if (subs && subs.items) out.push('SUBJECTS:\n' + subs.items.map((s) => `- ${s.title} (${lv(s.levels)}): ${s.description}`).join('\n'));
  if (courses && courses.items) out.push('COURSES:\n' + courses.items.map((c) => `- ${c.title} (${lv(c.levels)}): ${c.description} ${c.details || ''}`).join('\n'));
  if (updates && updates.items) out.push('UPDATES:\n' + updates.items.slice(0, 20).map((u) => `- ${u.date || ''} ${u.title}: ${u.summary}`).join('\n'));
  if (papers && papers.items) out.push('PAST PAPERS AVAILABLE:\n' + (papers.items.slice(0, 150).map((p) => `- ${p.year} ${p.session || ''} ${LEVELS[p.qualification] || ''} ${p.subject || ''} ${p.title || ''}`).join('\n') || 'None added yet.'));
  if (faq && faq.items) out.push('FAQ:\n' + faq.items.map((f) => `Q: ${f.question} A: ${f.answer}`).join('\n'));
  out.push('HOME PAGE TEXT: ' + home, 'ABOUT PAGE TEXT: ' + about, 'PAST PAPERS PAGE TEXT: ' + pp);
  cache = { t: Date.now(), text: out.join('\n\n') };
  return cache.text;
}
async function callAI(key, system, messages, tools) {
  const body = { model: process.env.AI_MODEL || 'claude-haiku-5-5', max_tokens: 900, system, messages };
  if (tools) body.tools = [{ type: 'web_search_20250305', name: 'web_search', max_uses: 3 }];
  const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) console.error('Anthropic error', r.status, JSON.stringify(d).slice(0, 300));
  return { ok: r.ok, d };
}
exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return reply(405, { error: 'Method not allowed' });
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return reply(503, { error: 'The AI assistant has not been switched on yet. Please contact the school.' });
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
  let m = msgs.slice(), res, tools = true;
  for (let i = 0; i < 3; i++) {
    res = await callAI(key, system, m, tools);
    if (!res.ok && tools) { tools = false; res = await callAI(key, system, m, false); }
    if (!res.ok) break;
    if (res.d.stop_reason === 'pause_turn') { m = m.concat([{ role: 'assistant', content: res.d.content }]); continue; }
    break;
  }
  if (!res.ok) return reply(502, { error: 'The assistant could not answer right now. Please try again shortly.' });
  const text = (res.d.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
  return reply(200, { answer: text || 'Sorry, I could not find an answer. Please try rephrasing your question.' });
};
