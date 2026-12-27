import { spawnSync } from 'node:child_process';
import { validateRepo } from './validate.mjs';

function git(cwd, ...args) {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8' });
  if (r.error) throw new Error(`git not available: ${r.error.message}`);
  if (r.status !== 0) throw new Error(`git ${args[0]} failed: ${(r.stderr || r.stdout).trim()}`);
  return r.stdout;
}

/** Lists unsaved work. Commits only with `commit`, pushes only with `push`. Both need the QA's yes. */
export function syncRepo(root, { commit = false, push = false } = {}) {
  const branch = git(root, 'symbolic-ref', '--short', 'HEAD').trim();
  const files = git(root, 'status', '--porcelain', '-uall', '-z').split('\0').filter(Boolean);
  const out = [`branch ${branch}, ${files.length} unsaved file(s)`];
  if (!commit && !push) return [...out, ...files.map(f => `  ${f}`), ...(files.length ? ['Nothing was committed. Use --commit, and --push to share, after the QA says yes.'] : [])].join('\n');
  if (!branch.startsWith('qa/')) throw new Error(`refusing to commit or push on ${branch}; feature work goes on qa/<KEY>`);
  if (commit && files.length) {
    const other = [...new Set(files.map(f => /(?:^|\s|\/)features\/([^/]+)\//.exec(f)?.[1]).filter(k => k && branch !== `qa/${k}`))];
    if (other.length) throw new Error(`wrong branch: you are on ${branch}, but files of ${other.join(', ')} changed`);
    const leaks = validateRepo(root).filter(e => e.includes('possible secret'));
    if (leaks.length) throw new Error(`refusing to commit:\n  ${leaks.join('\n  ')}`);
    git(root, 'add', '-A');
    const env = git(root, 'diff', '--cached', '--name-only').split('\n').filter(n => /(^|\/)\.env/.test(n));
    if (env.length) { git(root, 'reset', '-q'); throw new Error(`refusing to commit ${env.join(', ')}; add it to .gitignore`); }
    git(root, 'commit', '-q', '-m', `qa: save ${branch} ${new Date().toISOString()}`);
    out.push('committed');
  }
  if (push) { git(root, 'push', '-u', 'origin', branch); out.push(`pushed ${branch}`); }
  return out.join('\n');
}
