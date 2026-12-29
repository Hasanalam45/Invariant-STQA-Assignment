// Runs a system's Hypothesis test file with pytest in a child process and
// turns the "@@EVENT {json}" lines it prints into runner events.

import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { existsSync } from 'node:fs';

export const TESTS_DIR = fileURLToPath(new URL('../../../tests-py/', import.meta.url));
// Use PYTHON from .env when that file exists; on another PC fall back to the
// Python on the PATH, so the project runs without editing anything.
const DEFAULT_PYTHON = process.platform === 'win32' ? 'python' : 'python3';
export const PYTHON = process.env.PYTHON && (!path.isAbsolute(process.env.PYTHON) || existsSync(process.env.PYTHON))
  ? process.env.PYTHON
  : DEFAULT_PYTHON;

export function runHypothesis({ system, examples, seed, bug, apiUrl, onlyRule }, emit) {
  return new Promise((resolve, reject) => {
    const target = path.join(TESTS_DIR, `test_${system}.py`) + (onlyRule ? `::test_${onlyRule}` : '');
    const args = ['-m', 'pytest', target, '-q', '-s', '--no-header', '-p', 'no:cacheprovider', `--hypothesis-seed=${seed}`];
    const child = spawn(PYTHON, args, {
      cwd: TESTS_DIR,
      env: {
        ...process.env,
        INVARIANT_API: apiUrl,
        INVARIANT_BUG: bug ? '1' : '0',
        INVARIANT_EXAMPLES: String(examples),
        INVARIANT_EMIT: '1',
        PYTHONIOENCODING: 'utf-8',
        PYTHONUNBUFFERED: '1',
        PYTHONDONTWRITEBYTECODE: '1',
      },
      windowsHide: true,
    });

    let stderr = '';
    const tail = [];
    child.stderr.on('data', (chunk) => { stderr += chunk.toString(); });
    createInterface({ input: child.stdout }).on('line', (line) => {
      const at = line.indexOf('@@EVENT ');
      if (at >= 0) {
        try { emit(JSON.parse(line.slice(at + 8))); } catch { /* ignore a malformed line */ }
      } else if (line.trim()) {
        tail.push(line);
        if (tail.length > 40) tail.shift();
      }
    });

    child.on('error', (error) => reject(new Error(`Could not start Python (${PYTHON}): ${error.message}`)));
    child.on('close', (code) => {
      // pytest exit codes: 0 all passed, 1 some tests failed. Anything else is a real error.
      if (code === 0 || code === 1) resolve({ code });
      else reject(new Error(`pytest exited with code ${code}\n${(stderr || tail.join('\n')).slice(-2000)}`));
    });
  });
}

export function checkPython() {
  return new Promise((resolve) => {
    const child = spawn(PYTHON, ['-c', 'import hypothesis, pytest, requests; print(hypothesis.__version__)'], { windowsHide: true });
    let out = '';
    child.stdout.on('data', (c) => { out += c; });
    child.on('error', () => resolve({ ok: false, version: null }));
    child.on('close', (code) => resolve({ ok: code === 0, version: code === 0 ? out.trim() : null }));
  });
}
