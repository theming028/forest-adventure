import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

// The app has one self-contained Vite entry. Fail loudly if a new chunk or
// stylesheet would otherwise create a network dependency in the local edition.
const shell = await readFile('dist/index.html', 'utf8');
const script = shell.match(/<script type="module"[^>]*src="\/(assets\/[^"/]+\.js)"><\/script>/);
const css = shell.match(/<link rel="stylesheet"[^>]*href="\/(assets\/[^"/]+\.css)">/);
if (!script || !css) throw new Error('Expected one Vite entry and stylesheet');
const [source, styles] = await Promise.all(
  [script[1], css[1]].map((name) => readFile(resolve('dist', name), 'utf8')),
);
const file = shell
  .replace(script[0], () => `<script type="module">${source.replace(/<\/script/gi, '<\\/script')}</script>`)
  .replace(css[0], () => `<style>${styles}</style>`);
if (/(src|href)="\/assets\/|\bimport\s*\(\s*['"]\.\//.test(file))
  throw new Error('Extra external assets in offline build');
await writeFile('dist/Forest-Adventure.html', file);
