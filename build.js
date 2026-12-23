// Bundles everything into one file with no outside requests.
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const font = (pkg, file) => 'data:font/woff2;base64,' + readFileSync(`node_modules/@fontsource-variable/${pkg}/files/${file}`).toString('base64');
const faces = `@font-face{font-family:Bricolage;src:url(${font('bricolage-grotesque', 'bricolage-grotesque-latin-wght-normal.woff2')}) format("woff2");font-weight:200 800;font-display:block}
@font-face{font-family:Atkinson;src:url(${font('atkinson-hyperlegible-next', 'atkinson-hyperlegible-next-latin-wght-normal.woff2')}) format("woff2");font-weight:200 800;font-display:block}`;
const js = (await build({ entryPoints: ['src/app.js'], bundle: true, minify: true, format: 'esm', target: 'es2022', write: false, charset: 'utf8' })).outputFiles[0].text.trim().replace(/<\/script/gi, '<\\/script');
const css = (faces + (await build({ entryPoints: ['src/style.css'], minify: true, write: false, charset: 'utf8' })).outputFiles[0].text).trim();
const hash = (s) => 'sha256-' + createHash('sha256').update(s, 'utf8').digest('base64');
const put = (s, k, v) => s.split(k).join(v);
let html = readFileSync('src/index.html', 'utf8');
for (const [k, v] of [['%SCRIPT_HASH%', hash(js)], ['%STYLE_HASH%', hash(css)], ['%STYLE%', css], ['%SCRIPT%', js]]) html = put(html, k, v);
mkdirSync('docs', { recursive: true });
writeFileSync('docs/index.html', html);
writeFileSync('docs/.nojekyll', '');
console.log(`docs/index.html ${(html.length / 1024).toFixed(0)} KB`);
