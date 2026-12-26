// npm run demo: the app with invented people, on this computer, without a database.
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
spawn(process.execPath, [resolve(root, 'node_modules/next/dist/bin/next'), 'dev', ...process.argv.slice(2)], { cwd: root, stdio: 'inherit', env: { ...process.env, NEXT_PUBLIC_DEMO: '1' } }).on('exit', (c) => process.exit(c ?? 0));
