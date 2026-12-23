// Turns the offer builder's source into the files the website serves at /offer.
// Run "npm run build:offer" after changing anything in tools/offer-builder/src or offer.html.
import { build } from 'esbuild';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('./', import.meta.url));
const out = fileURLToPath(new URL('../../public/offer-builder/', import.meta.url));

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
await build({ entryPoints: [`${here}src/offer/app.ts`], outfile: `${out}app.js`, bundle: true, minify: true, format: 'esm', target: 'es2022', charset: 'utf8' });

const css = `${await readFile(`${here}src/brand.css`, 'utf8')}\n${(await readFile(`${here}src/styles.css`, 'utf8')).replace('@import "/src/brand.css";', '')}`;
await writeFile(`${out}styles.css`, css.replaceAll('/src/fonts/', '/offer-builder/fonts/'));
await cp(`${here}src/fonts`, `${out}fonts`, { recursive: true });
await cp(`${here}src/mark.svg`, `${out}mark.svg`);

const page = (await readFile(`${here}offer.html`, 'utf8'))
  .replace('/src/offer/app.ts', '/offer-builder/app.js')
  .replaceAll('/src/', '/offer-builder/');
await writeFile(`${out}index.html`, page);
