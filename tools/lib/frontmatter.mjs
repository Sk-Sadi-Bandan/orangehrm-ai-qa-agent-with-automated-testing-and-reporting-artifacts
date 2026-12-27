/** Minimal `key: value` frontmatter between `---` fences. Lists (inline or `- item` lines) become one comma-separated string. */
export function parseFrontmatter(text) {
  const t = text.replace(/\r\n/g, '\n');
  const m = /^---\n([\s\S]*?)\n---\n?/.exec(t);
  if (!m) return { data: {}, body: t };
  const data = {};
  let lastKey = null;
  for (const line of m[1].split('\n')) {
    const item = /^\s+-\s+(.+)$/.exec(line);
    if (item && lastKey) { data[lastKey] = data[lastKey] ? `${data[lastKey]}, ${item[1].trim()}` : item[1].trim(); continue; }
    const i = line.indexOf(':');
    if (i > 0) { lastKey = line.slice(0, i).trim(); data[lastKey] = line.slice(i + 1).trim(); }
  }
  return { data, body: t.slice(m[0].length) };
}
