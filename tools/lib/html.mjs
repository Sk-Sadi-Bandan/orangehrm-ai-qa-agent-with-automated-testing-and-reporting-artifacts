export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const table = (heads, rows, none = 'None') => (rows.length
  ? `<div class="wrap"><table><tr>${heads.map(h => `<th>${esc(h)}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`
  : `<p class="mut">${esc(none)}</p>`);
export const badge = s => `<span class="badge ${esc(s)}">${esc(s)}</span>`;

const CSS = `:root{color-scheme:light dark;--bg:#fff;--fg:#1d2433;--mut:#5b6577;--line:#dfe3ea;--card:#f5f7fa;--ok:#1a7f4b;--bad:#c0392b;--warn:#8a5a00}
@media(prefers-color-scheme:dark){:root{--bg:#14171f;--fg:#e6e9f0;--mut:#9aa4b5;--line:#2a3140;--card:#1c212c;--ok:#4cc38a;--bad:#ff7a6b;--warn:#e5b45a}}
body{font:15px/1.5 system-ui,sans-serif;background:var(--bg);color:var(--fg);max-width:1100px;margin:auto;padding:24px 16px}
h1{margin:0 0 4px}h2{margin:32px 0 8px;border-bottom:2px solid var(--line)}h3{margin:20px 0 6px;font-size:15px}.mut{color:var(--mut)}
.cards{display:flex;flex-wrap:wrap;gap:10px;margin:12px 0}.card{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:8px 14px;min-width:84px}.card b{display:block;font-size:22px}
.wrap{overflow-x:auto}table{border-collapse:collapse;width:100%}th,td{border-bottom:1px solid var(--line);padding:6px 8px;text-align:left;vertical-align:top}th{color:var(--mut)}
.badge{font-weight:600;white-space:nowrap}.pass,.ready,.verified-fixed{color:var(--ok)}.fail,.blocked,.open,.reopened{color:var(--bad)}.at-risk,.needs-info,.ready-for-retest{color:var(--warn)}
.warn{border:1px solid var(--warn);border-radius:6px;padding:8px}`;

export const page = (title, body, meta = '') => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${meta}
<title>${esc(title)}</title><style>${CSS}</style></head><body>
${body}
</body></html>
`;
