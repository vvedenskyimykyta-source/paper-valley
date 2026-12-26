// Builds the demo as plain files in ./out, for GitHub Pages or any static host.
// The demo has no database and no login, so the server parts are left out of the copy.
//   npm run build:demo
//   NEXT_PUBLIC_BASE=/paper-valley NEXT_PUBLIC_SITE=https://you.github.io npm run build:demo
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..'), work = resolve(root, '.demo');
rmSync(work, { recursive: true, force: true });
mkdirSync(work);
for (const f of ['app', 'lib', 'screens', 'ui', 'public', 'next.config.ts', 'package.json', 'tsconfig.json']) cpSync(resolve(root, f), resolve(work, f), { recursive: true });
for (const f of ['app/api', 'app/auth', 'app/login', 'lib/gate.ts']) rmSync(resolve(work, f), { recursive: true });
cpSync(resolve(root, 'scripts/demo/page.tsx'), resolve(work, 'app/[[...path]]/page.tsx'));
cpSync(resolve(root, 'scripts/demo/not-found.tsx'), resolve(work, 'app/not-found.tsx'));
symlinkSync(resolve(root, 'node_modules'), resolve(work, 'node_modules'), 'junction');

const config = readFileSync(resolve(work, 'next.config.ts'), 'utf8');
writeFileSync(resolve(work, 'next.config.ts'), config
  .replace(/  async headers\(\) \{[\s\S]*?\n  \},\n/, '')
  .replace('const config: NextConfig = {', `const config: NextConfig = {\n  output: 'export',\n  turbopack: { root: ${JSON.stringify(root)} },`));

const run = spawnSync(process.execPath, [resolve(root, 'node_modules/next/dist/bin/next'), 'build', work], { cwd: work, stdio: 'inherit', env: { ...process.env, NEXT_PUBLIC_DEMO: '1' } });
if (run.status || !existsSync(resolve(work, 'out'))) process.exit(run.status || 1);
rmSync(resolve(root, 'out'), { recursive: true, force: true });
cpSync(resolve(work, 'out'), resolve(root, 'out'), { recursive: true });
writeFileSync(resolve(root, 'out/.nojekyll'), '');
rmSync(work, { recursive: true, force: true });
console.log('\nThe demo is in ./out');
