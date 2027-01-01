// Builds the website into _site: the landing page plus every folder that has a project.json.
// Usage: node tools/build.mjs
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, basename } from 'node:path';

const root = join(import.meta.dirname, '..'),
  out = join(root, '_site');
const SKIP = new Set(['node_modules', 'test', 'project.json', 'package.json', 'README.md']);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

const projects = readdirSync(root, { withFileTypes: true })
  .filter(d => d.isDirectory() && existsSync(join(root, d.name, 'project.json')))
  .map(d => ({ dir: d.name, ...JSON.parse(readFileSync(join(root, d.name, 'project.json'), 'utf8')) }))
  .sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.dir.localeCompare(b.dir));

rmSync(out, { recursive: true, force: true });
mkdirSync(out);
for (const p of projects) {
  for (const key of ['title', 'description'])
    if (!p[key]) throw new Error(`${p.dir}/project.json needs "${key}"`);
  const src = join(root, p.dir, p.site ?? '.'); // "site": folder to publish, e.g. "dist"
  if (!existsSync(join(src, 'index.html'))) throw new Error(`${p.dir}: no index.html in ${src}`);
  cpSync(src, join(out, p.dir), {
    recursive: true,
    filter: f => f === src || (!SKIP.has(basename(f)) && !basename(f).startsWith('.')),
  });
  if (p.cover && !existsSync(join(out, p.dir, p.cover)))
    throw new Error(`${p.dir}: cover ${p.cover} is missing from the published files`);
}

const bands = projects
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
