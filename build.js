// Builds data/*.json (used by the website) from the entry files in content/<folder>/*.json
// Runs automatically on Netlify (see netlify.toml). You can also run it yourself: node build.js
const fs = require('fs'), path = require('path');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function normImg(u) {
  u = String(u || '').trim();
  if (/^https?:\/\//i.test(u) || u.charAt(0) === '/') return u;
  if (/^(\.\/)?images\//i.test(u)) return '/' + u.replace(/^\.\//, '');
  return '';
}
function inline(s) {
  return esc(s)
    .replace(/!\[([^\]]*)\]\(\s*([^)\s"]+)(?:\s+"[^"]*")?\s*\)/g, (m, alt, src) => { src = normImg(src); return src ? '<img src="' + src + '" alt="' + alt.replace(/"/g, '&quot;') + '" loading="lazy" decoding="async">' : m; })
    .replace(/\[([^\]]+)\]\(\s*((?:https?:\/\/|\/|mailto:)[^)\s"]*)(?:\s+"[^"]*")?\s*\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*\w])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');
}
function md(src) {
  const L = String(src || '').replace(/\r\n/g, '\n').split('\n'), out = [];
  const isUl = (l) => /^\s*[-*+]\s+/.test(l), isOl = (l) => /^\s*\d+[.)]\s+/.test(l);
  let i = 0;
  while (i < L.length) {
    const l = L[i]; let m;
    if (!l.trim()) { i++; continue; }
    if (/^```/.test(l)) { const buf = []; i++; while (i < L.length && !/^```/.test(L[i])) buf.push(L[i++]); i++; out.push('<pre><code>' + esc(buf.join('\n')) + '</code></pre>'); continue; }
    if ((m = l.match(/^(#{1,6})\s+(.*)$/))) { const n = Math.min(m[1].length + 3, 6); out.push(`<h${n}>${inline(m[2])}</h${n}>`); i++; continue; }
    if (isUl(l) || isOl(l)) {
      const ol = isOl(l), f = ol ? isOl : isUl, items = [];
      while (i < L.length && f(L[i])) { items.push('<li>' + inline(L[i].replace(/^\s*(?:[-*+]|\d+[.)])\s+/, '')) + '</li>'); i++; }
      out.push(ol ? `<ol>${items.join('')}</ol>` : `<ul>${items.join('')}</ul>`); continue;
    }
    if (/^>\s?/.test(l)) { const buf = []; while (i < L.length && /^>\s?/.test(L[i])) buf.push(L[i++].replace(/^>\s?/, '')); out.push('<blockquote>' + inline(buf.join(' ')) + '</blockquote>'); continue; }
    const buf = [];
    while (i < L.length && L[i].trim() && !/^(#{1,6}\s|```|>\s?)/.test(L[i]) && !isUl(L[i]) && !isOl(L[i])) buf.push(L[i++].trim());
    out.push('<p>' + inline(buf.join('\n')).replace(/\n/g, '<br>') + '</p>');
  }
  return out.join('');
}
function excerpt(src) {
  const t = String(src || '').replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*_`#>]/g, '').replace(/\s+/g, ' ').trim();
  return t.length > 220 ? t.slice(0, 217).replace(/\s+\S*$/, '') + '...' : t;
}
const SUBJECTS = { mathematics: 'Mathematics', chemistry: 'Chemistry' };
const QUALS = ['edexcel', 'cambridge', 'gcse'];
const listJson = (d) => (fs.existsSync(d) ? fs.readdirSync(d).filter((x) => x.endsWith('.json')).sort() : []);
function read(file, extra) {
  try {
    const o = JSON.parse(fs.readFileSync(file, 'utf8'));
    Object.assign(o, extra || {}); o.slug = path.basename(file, '.json');
    if (typeof o.body === 'string') { o.body_html = md(o.body); o.excerpt = excerpt(o.body); }
    if (o.exam_year !== undefined && o.year === undefined) o.year = o.exam_year;
    return o;
  } catch (e) { console.warn('Skipped ' + file + ': ' + e.message); return null; }
}
function readRoot(dir, extra) { return listJson(dir).map((f) => read(path.join(dir, f), extra)).filter(Boolean); }
if (require.main === module) {
  const C = path.join(__dirname, 'content'), dataDir = path.join(__dirname, 'data');
  fs.mkdirSync(dataDir, { recursive: true });
  const out = {};
  // Subjects: two branches (Mathematics, Chemistry) plus any older flat entries
  out.subjects = []; const seen = new Set();
  for (const [folder, label] of Object.entries(SUBJECTS)) {
    readRoot(path.join(C, 'subjects', folder), { subject: label, branch: folder }).forEach((o) => { out.subjects.push(o); seen.add(label + '/' + o.slug); });
  }
  readRoot(path.join(C, 'subjects')).forEach((o) => {
    const s = (o.subject === 'Chemistry' || o.subject === 'Mathematics') ? o.subject : (/chem/i.test((o.title || '') + ' ' + (o.body || '')) ? 'Chemistry' : 'Mathematics');
    o.subject = s; o.legacy = true;
    if (!seen.has(s + '/' + o.slug)) out.subjects.push(o);
  });
  // Courses: one folder per subject and qualification, plus older flat entries
  out.courses = [];
  for (const [folder, label] of Object.entries(SUBJECTS)) for (const q of QUALS) {
    readRoot(path.join(C, 'courses', folder + '-' + q), { subject: label, levels: [q], branch: folder + '-' + q }).forEach((o) => out.courses.push(o));
  }
  readRoot(path.join(C, 'courses')).forEach((o) => { o.legacy = true; out.courses.push(o); });
  out.updates = readRoot(path.join(C, 'updates'));
  out.pastpapers = readRoot(path.join(C, 'past-papers'));
  for (const [name, items] of Object.entries(out)) {
    items.sort((a, b) => {
      if (name === 'pastpapers') return (b.year || 0) - (a.year || 0) || String(a.title).localeCompare(String(b.title));
      return String(b.date || '').localeCompare(String(a.date || '')) || String(a.slug).localeCompare(String(b.slug));
    });
    fs.writeFileSync(path.join(dataDir, name + '.json'), JSON.stringify({ items }, null, 1));
    console.log(name + ': ' + items.length + ' entries');
  }
}
module.exports = { md, excerpt };
