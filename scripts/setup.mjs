import { execFileSync } from 'node:child_process';
import { cp, mkdir, chmod } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
const destination = resolve(root, git('rev-parse', '--git-path', 'localiento-hooks'));
await mkdir(destination, { recursive: true });
for (const name of ['pre-commit', 'pre-push']) {
  const target = join(destination, name);
  await cp(new URL('../.githooks/' + name, import.meta.url), target);
  await chmod(target, 0o755);
}
git('config', 'core.hooksPath', destination);
git('config', 'commit.gpgsign', 'true');
console.log('Installed branch guards and enabled signed commits. Keep your own Git identity and signing key configured.');
