import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const repository = fileURLToPath(new URL('../../', import.meta.url));
const registry = JSON.parse(readFileSync(new URL('../../docs/common/releases/deployment-branches.json', import.meta.url), 'utf8'));
const args = process.argv.slice(2);
if (args.some(value => value !== '--apply') || args.length > 1) throw new Error('Usage: prepare-deployment-branches.mjs [--apply]');
const apply = args.includes('--apply');
const git = args => execFileSync('git', args, {cwd: repository, encoding:'utf8', stdio:['ignore','pipe','pipe']}).trim();
const targets = new Set();
const branches = new Set();
for (const row of registry.targets) {
  if (!/^[a-z][a-z0-9-]*$/.test(row.target) || targets.has(row.target) || branches.has(row.branch)) throw new Error('Duplicate or invalid target/branch');
  git(['check-ref-format', '--branch', row.branch]);
  targets.add(row.target);
  branches.add(row.branch);
  row.resolvedBase = git(['rev-parse', '--verify', `${row.base}^{commit}`]);
}
const existing = new Set(git(['for-each-ref', '--format=%(refname:short)', 'refs/heads']).split('\n'));
const result = [];
for (const row of registry.targets) {
  let status = 'existing';
  if (!existing.has(row.branch)) {
    status = apply ? 'created' : 'planned';
    if (apply) git(['branch', '--', row.branch, row.resolvedBase]);
  }
  result.push({target:row.target, branch:row.branch, status, commit:status === 'planned' ? null : git(['rev-parse', `refs/heads/${row.branch}`]), initialSource:row.resolvedBase});
}
console.log(JSON.stringify({observedAt:new Date().toISOString(), applied:apply, targets:result}, null, 2));
