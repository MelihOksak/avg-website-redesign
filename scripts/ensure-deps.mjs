// Lets `npm start` work on a fresh clone: installs js-yaml if node_modules is missing.
import { existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
if (!existsSync(new URL('../node_modules/js-yaml', import.meta.url))) {
  console.log('Installing dependencies (js-yaml)…');
  execSync('npm install --no-audit --no-fund', { stdio: 'inherit', cwd: new URL('..', import.meta.url) });
}
