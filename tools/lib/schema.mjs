import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const load = n => JSON.parse(readFileSync(join(import.meta.dirname, '..', '..', 'schemas', `${n}.schema.json`), 'utf8'));
export const SCHEMAS = Object.fromEntries(['scenario', 'bug', 'learned', 'state', 'knowledge'].map(n => [n, load(n)]));

export const LAYERS = SCHEMAS.scenario.properties.layer.enum;
export const BUG_LAYERS = SCHEMAS.bug.properties.layer.enum;
export const BUG_STATUSES = SCHEMAS.bug.properties.status.enum;
export const OPEN_BUG_STATUSES = ['open', 'needs-info', 'ready-for-retest', 'reopened'];
export const FACT_TAGS = SCHEMAS.knowledge.properties.tag.enum;
export const BUG_TRANSITIONS = {
  'open': ['needs-info', 'ready-for-retest', 'not-a-bug', 'wont-fix', 'duplicate'],
  'needs-info': ['open', 'not-a-bug', 'duplicate'],
  'ready-for-retest': ['verified-fixed', 'reopened'],
  'reopened': ['needs-info', 'ready-for-retest', 'wont-fix'],
  'verified-fixed': ['reopened'],
  'not-a-bug': ['reopened'],
  'wont-fix': ['reopened'],
  'duplicate': ['reopened'],
};

const typeOf = v => (v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v);

/**
 * Small JSON Schema subset: type, enum, pattern, minLength, minItems, items, required, properties, anyOf,
 * format date-time, and allOf entries of the form {if: {field: [values]}, then: schema}.
 */
export function check(schema, v, path = '') {
  const at = path || 'value';
  const errs = [];
  if (schema.enum && !schema.enum.includes(v)) return [`${at} must be one of ${schema.enum.join('|')}`];
  if (schema.type) {
    const types = [].concat(schema.type);
    if (!types.includes(typeOf(v))) return [`${at} must be ${types.join(' or ')}`];
  }
  if (schema.anyOf && !schema.anyOf.some(s => check(s, v, path).length === 0)) errs.push(`${at} has an invalid value`);
  if (typeof v === 'string') {
    if (schema.minLength && v.trim().length < schema.minLength) errs.push(`${at} is empty`);
    if (schema.pattern && !new RegExp(schema.pattern).test(v)) errs.push(`${at} does not match ${schema.pattern}`);
    if (schema.format === 'date-time' && !(/^\d{4}-\d{2}-\d{2}T/.test(v) && !Number.isNaN(Date.parse(v)))) errs.push(`${at} must be an ISO date and time`);
  }
  if (Array.isArray(v)) {
    if (schema.minItems && v.length < schema.minItems) errs.push(`${at} needs at least ${schema.minItems} item(s)`);
    if (schema.items) v.forEach((x, i) => errs.push(...check(schema.items, x, `${at}[${i}]`)));
  } else if (typeOf(v) === 'object') {
    for (const k of schema.required ?? []) if (v[k] === undefined) errs.push(`${path ? `${path}.` : ''}${k} is required`);
    for (const [k, s] of Object.entries(schema.properties ?? {})) if (v[k] !== undefined) errs.push(...check(s, v[k], path ? `${path}.${k}` : k));
    for (const rule of schema.allOf ?? []) {
      if (Object.entries(rule.if).every(([k, vals]) => vals.includes(v[k]))) errs.push(...check(rule.then, v, path));
    }
  }
  return [...new Set(errs)];
}

export const validateScenario = x => check(SCHEMAS.scenario, x);
export const validateBug = x => check(SCHEMAS.bug, x);
export const validateLearnedLine = x => check(SCHEMAS.learned, x);
export const validateState = x => check(SCHEMAS.state, x);

/** Parse one "- [tag] fact (src: ...; ...)" line. Returns null when the line has no tag. */
export function parseFact(line) {
  const m = /^\s*-\s*\[([a-z-]+)\]\s*(.*)$/.exec(line);
  if (!m) return null;
  const i = m[2].lastIndexOf('(src:');
  if (i < 0) return { tag: m[1], fact: m[2].trim() };
  const out = { tag: m[1], fact: m[2].slice(0, i).trim(), confirmed: [] };
  const inside = m[2].slice(i + 1).trim().replace(/\)$/, '');
  const reasonAt = inside.search(/[,;]\s*reason:/);
  if (reasonAt >= 0) out.reason = inside.slice(inside.indexOf('reason:', reasonAt) + 7).trim();
  for (const part of (reasonAt >= 0 ? inside.slice(0, reasonAt) : inside).split(';')) {
    const p = /^\s*(src|confirmed|verified|retracted):\s*(.*)$/.exec(part);
    if (!p) continue;
    if (p[1] === 'confirmed') out.confirmed.push(p[2].trim()); else out[p[1]] = p[2].trim();
  }
  return out;
}

/** `strict`: every bullet must be a tagged fact. Otherwise only bullets that carry a tag are checked. */
export function validateKnowledgeLines(text, { strict = true } = {}) {
  const e = [];
  text.split(/\r?\n/).forEach((line, i) => {
    if (!/^\s*-\s/.test(line)) return;
    const f = parseFact(line);
    if (!f) { if (strict) e.push(`line ${i + 1}: missing confidence tag [${FACT_TAGS.join('|')}]`); return; }
    for (const m of check(SCHEMAS.knowledge, f)) e.push(`line ${i + 1}: ${m}`);
  });
  return e;
}

export function validateScreenDoc(data) {
  return ['id', 'title', 'confidence', 'source', 'appVersion', 'lastSeen']
    .filter(k => !(typeof data?.[k] === 'string' && data[k].trim())).map(k => `${k} is required in the frontmatter`)
    .concat(data?.confidence && !FACT_TAGS.includes(data.confidence) ? [`confidence must be one of ${FACT_TAGS.join('|')}`] : []);
}

export function findUncoveredAcs(intakeText, scenarios) {
  const wanted = [...new Set(intakeText.replace(/<!--[\s\S]*?-->/g, '').match(/\bAC-\d+\b/g) ?? [])];
  const covered = new Set(scenarios.flatMap(s => (Array.isArray(s?.ac) ? s.ac : [])));
  return wanted.filter(a => !covered.has(a));
}
