import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const TEMPLATES = join(import.meta.dirname, '..', '..', 'templates');
export const KEY_PATTERN = /^[A-Z][A-Z0-9]+(-\d+)?$/;

export function assertNewKey(root, key) {
  if (!KEY_PATTERN.test(key ?? '')) throw new Error(`key must look like LEAVE or LEAVE-2, got "${key}"`);
  if (existsSync(join(root, 'features', key))) throw new Error(`features/${key} already exists`);
}

/** Create features/<KEY>/ from the templates. Returns the created paths. */
export function scaffoldFeature(root, key) {
  assertNewKey(root, key);
  const base = join(root, 'features', key);
  const now = new Date().toISOString();
  const made = [];
  const put = (rel, text) => { writeFileSync(join(base, rel), text); made.push(`features/${key}/${rel}`); };
  for (const d of ['scenarios', 'bugs', 'runs']) { mkdirSync(join(base, d), { recursive: true }); put(`${d}/.gitkeep`, ''); }
  for (const name of ['STATE.json', 'intake.md', 'questions.md', 'HANDOFF.md']) {
    put(name, readFileSync(join(TEMPLATES, name), 'utf8').replaceAll('__KEY__', key).replaceAll('__NOW__', now));
  }
  put('learned.jsonl', '');
  return made;
}
