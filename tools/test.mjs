import { spawn } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const files = readdirSync(root)
  .filter(
    d =>
      d !== 'node_modules' && existsSync(join(root, d, 'project.json')) && existsSync(join(root, d, 'test')),
  )
  .flatMap(d =>
    readdirSync(join(root, d, 'test'))
      .filter(f => /\.m?js$/.test(f))
      .map(f => join(d, 'test', f)),
  );

const run = f =>
  new Promise(done => {
    let log = '';
    const p = spawn(process.execPath, [f], { cwd: root });
    p.stdout.on('data', d => (log += d));
    p.stderr.on('data', d => (log += d));
    p.on('close', code => {
      console.log(`\n${code ? 'FAIL' : 'PASS'} ${f}\n${log}`);
      done(code);
    });
  });

async function runLimited(files, limit) {
  const codes = [];
  const queue = [...files];
  const work = async () => {
    for (let f = queue.shift(); f; f = queue.shift()) codes.push(await run(f));
  };
  await Promise.all(Array.from({ length: limit }, work));
  return codes;
}

const codes = await runLimited(files, availableParallelism());
process.exit(codes.some(c => c !== 0) ? 1 : 0);
