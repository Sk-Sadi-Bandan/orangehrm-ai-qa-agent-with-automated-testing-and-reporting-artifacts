import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { BUG_TRANSITIONS } from './schema.mjs';

/** Pure: a new bug with the update applied and a history entry appended. */
export function applyBugUpdate(bug, { status, version, note, by } = {}, now) {
  if (!by) throw new Error('by is required');
  if (status === undefined && version === undefined && !note) throw new Error('nothing to update');
  const from = bug.status;
  if (status !== undefined && !(BUG_TRANSITIONS[from] ?? []).includes(status)) throw new Error(`invalid transition ${from} -> ${status}`);
  if (status === 'ready-for-retest' && !version) throw new Error('--version is required: the app version to retest');
  const next = { ...bug, status: status ?? from, history: [...(bug.history ?? []), { at: now, by, from, to: status ?? from, note: note ?? '' }] };
  if (version !== undefined) next.fix = { ...(bug.fix ?? {}), version };
  return next;
}

export function findBugFile(root, id, feature) {
  const base = join(root, 'features');
  const keys = existsSync(base) ? readdirSync(base).filter(k => !feature || k === feature) : [];
  const hits = keys.filter(k => existsSync(join(base, k, 'bugs', `${id}.json`)));
  if (hits.length === 0) throw new Error(`${id} not found under features/*/bugs/`);
  if (hits.length > 1) throw new Error(`${id} exists in ${hits.join(', ')}; pass --feature <KEY>`);
  return { key: hits[0], file: join(base, hits[0], 'bugs', `${id}.json`) };
}
