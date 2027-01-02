import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { basename, extname, join, resolve } from 'node:path';

const root = join(import.meta.dirname, '..');
const outputArgument = process.argv[2];
const out = resolve(outputArgument ?? join(root, '_site'));
const SKIP = new Set(['node_modules', 'test', 'project.json', 'package.json', 'tsconfig.json', 'README.md']);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

const projects = readdirSync(root, { withFileTypes: true })
  .filter(d => d.isDirectory() && existsSync(join(root, d.name, 'project.json')))
  .map(d => ({ dir: d.name, ...JSON.parse(readFileSync(join(root, d.name, 'project.json'), 'utf8')) }))
  .sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.dir.localeCompare(b.dir));

const filesIn = path =>
  statSync(path).isDirectory()
    ? readdirSync(path, { recursive: true })
        .sort()
        .map(name => join(path, name))
        .filter(f => statSync(f).isFile())
    : [path];

const compile = (project, outDir) =>
  execFileSync(
    process.execPath,
    [join(root, 'node_modules/typescript/bin/tsc'), '-p', project, '--noEmit', 'false', '--outDir', outDir],
    { stdio: 'inherit' },
  );

function contentHash(path) {
  const hash = createHash('sha256');
  for (const file of filesIn(path)) hash.update(file.slice(path.length)).update(readFileSync(file));
  return hash.digest('hex').slice(0, 10);
}

// GitHub Pages lets browsers keep files for ten minutes. A new name for changed files keeps old and new from mixing.
function publishUnderVersionedNames(dir, names) {
  const page = join(dir, 'index.html');
  let html = readFileSync(page, 'utf8');
  for (const name of names) {
    const extension = extname(name);
    const versioned = `${basename(name, extension)}-${contentHash(join(dir, name))}${extension}`;
    const linked = new RegExp(`((?:src|href)=")${name.replaceAll('.', '\\.')}(?=["/])`, 'g');
    if (!linked.test(html)) throw new Error(`${page} does not link to ${name}`);
    html = html.replace(linked, `$1${versioned}`);
    renameSync(join(dir, name), join(dir, versioned));
  }
  writeFileSync(page, html);
}

if (outputArgument === undefined) rmSync(out, { recursive: true, force: true });
else if (outputArgument === '' || (existsSync(out) && readdirSync(out).length))
  throw new Error(`the output folder must be new or empty: "${outputArgument}"`);
mkdirSync(out, { recursive: true });
for (const p of projects) {
  for (const key of ['title', 'description'])
    if (!p[key]) throw new Error(`${p.dir}/project.json needs "${key}"`);
  const src = join(root, p.dir, p.site ?? '.');
  if (!existsSync(join(src, 'index.html'))) throw new Error(`${p.dir}: no index.html in ${src}`);
  const isTypeScript = existsSync(join(src, 'tsconfig.json'));
  const isSource = f => isTypeScript && f === join(src, 'src');
  cpSync(src, join(out, p.dir), {
    recursive: true,
    filter: f => f === src || (!SKIP.has(basename(f)) && !basename(f).startsWith('.') && !isSource(f)),
  });
  if (isTypeScript) compile(src, join(out, p.dir, 'js'));
  if (p.versioned) publishUnderVersionedNames(join(out, p.dir), p.versioned);
  if (p.cover && !existsSync(join(out, p.dir, p.cover)))
    throw new Error(`${p.dir}: cover ${p.cover} is missing from the published files`);
}

const bands = projects
  .filter(p => !p.hidden)
  .map(
    p => `<a class="band" href="${esc(encodeURIComponent(p.dir))}/" style="background:${esc(p.background ?? '#fff')};color:${esc(p.text ?? '#14213a')}">
  <div><h2>${esc(p.title)}</h2><p>${esc(p.description)}</p><b style="background:${esc(p.text ?? '#14213a')};color:${esc(p.background ?? '#fff')}">${esc(p.action ?? 'Open')}</b></div>
  ${p.cover ? `<img src="${esc(encodeURIComponent(p.dir))}/${esc(p.cover)}" alt="">` : ''}
</a>`,
  )
  .join('\n');
writeFileSync(
  join(out, 'index.html'),
  readFileSync(join(root, 'tools/landing.html'), 'utf8').replace('<!-- projects -->', () => bands),
);
console.log(`Built ${projects.length} project(s): ${projects.map(p => p.dir).join(', ')}`);
