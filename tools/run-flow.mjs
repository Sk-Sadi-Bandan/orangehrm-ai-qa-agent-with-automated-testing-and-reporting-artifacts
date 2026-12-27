import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

export const APP_ID = 'com.orangehrm.opensource';

/** KEY=VALUE lines, # comments, optional quotes. */
export function parseEnvFile(text) {
  const out = {};
  for (const raw of text.split(/\r?\n/)) {
    const m = /^\s*(?:export\s+)?([A-Za-z_]\w*)\s*=\s*(.*?)\s*$/.exec(raw);
    if (m) out[m[1]] = m[2].replace(/^(["'])(.*)\1$/, '$2');
  }
  return out;
}
/** Quote one argument for cmd.exe, which is needed to start maestro.bat. */
export function quoteWin(a) {
  if (/["%!\r\n]/.test(a)) throw new Error(`unsupported character in argument: ${a}`);
  return /^[\w.:\\/=,-]+$/.test(a) ? a : `"${a}"`;
}

/**
 * Run a saved flow on the demo only. Maestro reads shell variables that start with MAESTRO_, so secrets
 * in .env.qa use that prefix. Their values are removed from the output before it is shown.
 */
export function runFlow(root, flow, extra = []) {
  if (!flow) throw new Error('usage: run-flow <flow.yaml> [maestro args]');
  const envFile = join(root, '.env.qa');
  const file = existsSync(envFile) ? parseEnvFile(readFileSync(envFile, 'utf8')) : {};
  const env = { ...process.env };
  for (const [k, v] of Object.entries(file)) if (!env[k]) env[k] = v;
  if (env.QA_ENV !== 'demo') throw new Error('refusing: QA_ENV must be demo (set it in .env.qa)');
  const path = resolve(root, flow);
  if (!existsSync(path)) throw new Error(`flow file not found: ${flow}`);
  const appId = /^appId:\s*["']?([^\s"']+)/m.exec(readFileSync(path, 'utf8'))?.[1];
  if (appId !== APP_ID) throw new Error(`refusing: the flow's appId is ${appId ?? 'missing'}, expected ${APP_ID}`);
  const args = ['test', path, ...extra];
  const opt = { env, cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 };
  const r = process.platform === 'win32'
    ? spawnSync(['maestro', ...args].map(quoteWin).join(' '), { ...opt, shell: true })
    : spawnSync('maestro', args, opt);
  if (r.error) throw new Error(`could not start maestro: ${r.error.message}`);
  const secrets = Object.keys(file).filter(k => k !== 'QA_ENV').flatMap(k => [file[k], env[k]]).filter(Boolean).sort((a, b) => b.length - a.length);
  const clean = t => secrets.reduce((s, v) => s.replaceAll(v, '***'), t ?? '');
  process.stdout.write(clean(r.stdout));
  process.stderr.write(clean(r.stderr));
  return r.status ?? 1;
}
