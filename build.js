// Builds data/*.json (used by the website) from the entry files in content/<folder>/*.json
// Runs automatically on Netlify (see netlify.toml). You can also run it yourself: node build.js
const fs = require('fs'), path = require('path');
const FOLDERS = { subjects: 'subjects', courses: 'courses', updates: 'updates', pastpapers: 'past-papers' };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function inline(s) {
  return esc(s)
    .replace(/!\[([^\]]*)\]\(((?:https?:\/\/|\/)[^)\s"]+)\)/g, '<img src="$2" alt="$1" loading="lazy">')
    .replace(/\[([^\]]+)\]\(((?:https?:\/\/|\/|mailto:)[^)\s"]*)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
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
if (require.main === module) {
  const dataDir = path.join(__dirname, 'data'); fs.mkdirSync(dataDir, { recursive: true });
  for (const [name, folder] of Object.entries(FOLDERS)) {
    const dir = path.join(__dirname, 'content', folder), items = [];
    if (fs.existsSync(dir)) {
      for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
        try {
          const o = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
          o.slug = f.replace(/\.json$/, '');
          if (typeof o.body === 'string') { o.body_html = md(o.body); o.excerpt = excerpt(o.body); }
          if (name === 'pastpapers' && o.year === undefined && o.exam_year !== undefined) o.year = o.exam_year;
          items.push(o);
        } catch (e) { console.warn('Skipped ' + folder + '/' + f + ': ' + e.message); }
      }
    }
    items.sort((a, b) => {
      if (name === 'pastpapers') return (b.year || 0) - (a.year || 0) || String(a.title).localeCompare(String(b.title));
      return String(b.date || '').localeCompare(String(a.date || '')) || String(a.slug).localeCompare(String(b.slug));
    });
    fs.writeFileSync(path.join(dataDir, name + '.json'), JSON.stringify({ items }, null, 1));
    console.log(name + ': ' + items.length + ' entries');
  }
}
module.exports = { md, excerpt };
