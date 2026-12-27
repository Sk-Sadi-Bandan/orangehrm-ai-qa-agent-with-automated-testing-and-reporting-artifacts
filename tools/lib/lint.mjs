import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, basename, extname } from 'node:path';
import { parseFrontmatter } from './frontmatter.mjs';

export const REQUIRED_SKILLS = [
  'qa-resume', 'qa-intake', 'qa-prd-review', 'qa-test-design', 'qa-exec-web', 'qa-exec-android', 'qa-bug-report',
  'qa-knowledge-update', 'qa-regression-impact', 'qa-tracker', 'qa-release-readiness', 'qa-ship', 'qa-baseline-crawl',
];
const REQUIRED_HEADINGS = ['## Steps', '## Output', '## Stop and ask when'];

export function lintSkill(skillDir) {
  const name = basename(skillDir);
  const file = join(skillDir, 'SKILL.md');
  if (!existsSync(file)) return [`${name}: SKILL.md is missing`];
  const errs = [];
  const { data, body } = parseFrontmatter(readFileSync(file, 'utf8'));
  if (data.name !== name) errs.push(`${name}: frontmatter name "${data.name ?? ''}" must equal the directory name`);
  const d = data.description ?? '';
  if (!d.startsWith('Use when')) errs.push(`${name}: description must start with "Use when"`);
  if (d.length < 20 || d.length > 300) errs.push(`${name}: description must be 20-300 characters (is ${d.length})`);
  const headings = new Set(body.split('\n').map(l => l.trimEnd()));
  for (const h of REQUIRED_HEADINGS) if (!headings.has(h)) errs.push(`${name}: missing heading "${h}"`);
  const root = join(skillDir, '..', '..', '..');
  for (const ref of new Set(body.match(/\btemplates\/[A-Za-z0-9._/-]*[A-Za-z0-9_-]/g) ?? [])) {
    if (!existsSync(join(root, ref))) errs.push(`${name}: references ${ref} which does not exist`);
  }
  return errs;
}

export function lintAgent(file, root) {
  const stem = basename(file, extname(file));
  const errs = [];
  const { data } = parseFrontmatter(readFileSync(file, 'utf8'));
  if (data.name !== stem) errs.push(`${stem}: frontmatter name "${data.name ?? ''}" must equal the file name`);
  if (!data.description) errs.push(`${stem}: description is required`);
  for (const s of (data.skills ?? '').split(',').map(x => x.trim()).filter(Boolean)) {
    if (!existsSync(join(root, '.claude', 'skills', s, 'SKILL.md'))) errs.push(`${stem}: skill "${s}" does not exist under .claude/skills/`);
  }
  return errs;
}

export function lintRepo(root, { requireAll = false } = {}) {
  const errors = [];
  const skillsDir = join(root, '.claude', 'skills');
  const agentsDir = join(root, '.claude', 'agents');
  const skills = existsSync(skillsDir) ? readdirSync(skillsDir).filter(n => statSync(join(skillsDir, n)).isDirectory()) : [];
  const agents = existsSync(agentsDir) ? readdirSync(agentsDir).filter(f => f.endsWith('.md')) : [];
  for (const n of skills) errors.push(...lintSkill(join(skillsDir, n)));
  for (const f of agents) errors.push(...lintAgent(join(agentsDir, f), root));
  if (requireAll) {
    for (const n of REQUIRED_SKILLS) if (!skills.includes(n)) errors.push(`required skill ${n} is missing`);
    if (!agents.length) errors.push('no agent definition under .claude/agents/');
  }
  return { errors, skills: skills.length, agents: agents.length };
}
