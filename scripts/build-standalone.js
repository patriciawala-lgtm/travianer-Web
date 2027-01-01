import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = (path) => readFileSync(join(root, path), 'utf8');
const modulePaths = ['src/game/data.js', 'src/game/engine.js', 'src/main.js'];

const javascript = modulePaths.map((path) => {
  return read(path)
    .replace(/^import\s*\{[\s\S]*?\}\s*from\s*['"][^'"]+['"];\s*/gm, '')
    .replace(/^export\s+/gm, '');
}).join('\n');

const css = read('src/styles.css').replace(/<\/style/gi, '<\\/style');
const safeJavascript = javascript.replace(/<\/script/gi, '<\\/script');
const template = read('index.html');
const stylesheetLink = '<link rel="stylesheet" href="./src/styles.css">';
const moduleScript = '<script type="module" src="./src/main.js"></script>';

if (!template.includes(stylesheetLink) || !template.includes(moduleScript)) {
  throw new Error('Die HTML-Vorlage enthält die erwarteten Platzhalter nicht.');
}

const html = template
  .replace(stylesheetLink, `<style>\n${css}\n</style>`)
  .replace(moduleScript, `<script>\n(() => {\n'use strict';\n${safeJavascript}\n})();\n</script>`);

writeFileSync(join(root, 'dorfpfad.html'), html);
