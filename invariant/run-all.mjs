// Starts the API (backend) and the dashboard (frontend) in this one window, then opens the browser.
// Usage: npm run all      Stop: Ctrl+C
import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const URL = 'http://localhost:3000';
const color = { api: '\x1b[35m', web: '\x1b[36m', reset: '\x1b[0m' };

// First run on a new PC: install the packages automatically.
for (const dir of ['backend', 'frontend']) {
  if (!existsSync(path.join(root, dir, 'node_modules'))) {
    console.log(`Installing packages in ${dir}/ (first run only)...`);
    const r = spawnSync('npm', ['install'], { cwd: path.join(root, dir), stdio: 'inherit', shell: true });
    if (r.status !== 0) process.exit(r.status ?? 1);
  }
}

const children = [];
let opened = false;

function run(name, dir, args) {
  const child = spawn('npm', args, { cwd: path.join(root, dir), shell: true });
  children.push(child);
  const print = (chunk) => {
    for (const line of chunk.toString().split(/\r?\n/)) {
      if (line.trim()) console.log(`${color[name]}[${name}]${color.reset} ${line}`);
    }
    if (name === 'web' && !opened && /ready|localhost:3000/i.test(chunk.toString())) openBrowser();
  };
  child.stdout.on('data', print);
  child.stderr.on('data', print);
  child.on('exit', (code) => {
    console.log(`${color[name]}[${name}]${color.reset} stopped (code ${code}).`);
    stopAll();
  });
}

function openBrowser() {
  opened = true;
  console.log(`\n  Invariant is running: ${URL}   (press Ctrl+C to stop)\n`);
  if (process.env.NO_BROWSER) return;
  const cmd = process.platform === 'win32' ? 'start ""' : process.platform === 'darwin' ? 'open' : 'xdg-open';
  spawn(`${cmd} ${URL}`, { shell: true, stdio: 'ignore' });
}

let stopping = false;
function stopAll() {
  if (stopping) return;
  stopping = true;
  for (const c of children) {
    if (c.exitCode === null) {
      if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(c.pid), '/T', '/F'], { stdio: 'ignore' });
      else c.kill('SIGTERM');
    }
  }
  process.exit(0);
}
process.on('SIGINT', stopAll);
process.on('SIGTERM', stopAll);

run('api', 'backend', ['start']);
run('web', 'frontend', ['run', 'dev']);
setTimeout(() => { if (!opened) openBrowser(); }, 15000);
