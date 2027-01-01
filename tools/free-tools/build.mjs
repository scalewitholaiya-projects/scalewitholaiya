// Turns the free tools' source into the files the website serves.
// Run "npm run build:tools" after changing anything in tools/free-tools/src or the .html pages.
import { build } from 'esbuild';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('./', import.meta.url));
const out = fileURLToPath(new URL('../../public/free-tools/', import.meta.url));

const TOOLS = ['lost-patient-check', 'lost-customer-check', 'offer', 'assessment', 'calculator', 'checklist', 'prompts', 'diagnostic', 'website-check', 'questions'];

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
await build({ entryPoints: Object.fromEntries(TOOLS.map((t) => [t, `${here}src/${t}/app.ts`])), outdir: out, bundle: true, minify: true, format: 'esm', target: 'es2022', charset: 'utf8' });

const css = `${await readFile(`${here}src/brand.css`, 'utf8')}\n${(await readFile(`${here}src/styles.css`, 'utf8')).replace('@import "/src/brand.css";', '')}`;
await writeFile(`${out}styles.css`, css.replaceAll('/src/fonts/', '/free-tools/fonts/'));
await cp(`${here}src/fonts`, `${out}fonts`, { recursive: true });
await cp(`${here}src/mark.svg`, `${out}mark.svg`);

for (const tool of TOOLS) {
  const page = (await readFile(`${here}${tool}.html`, 'utf8'))
    .replace(`/src/${tool}/app.ts`, `/free-tools/${tool}.js`)
    .replaceAll('/src/', '/free-tools/');
  await writeFile(`${out}${tool}.html`, page);
}
