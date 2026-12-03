// Checks that interface text is localized: no hard-coded text in templates, every language has the
// same keys, and every key is both defined and used.
// Usage: node scripts/i18n.mjs check

import { readdirSync, readFileSync } from 'node:fs';
import { dirname, extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const translationsPath = join(root, 'src/app/core/i18n/translations');
const sourcePath = join(root, 'src/app');
const baseLanguage = 'en';

// Text that is the same in every language.
const untranslatedText = new Set(['alhirad AI']);

const relativePath = (path) => relative(root, path).replaceAll('\\', '/');

function listFiles(folder) {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    return entry.isDirectory() ? listFiles(path) : [path];
  });
}

function flatten(value, prefix = '') {
  return Object.entries(value).flatMap(([key, child]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return typeof child === 'object' ? flatten(child, path) : [[path, child]];
  });
}

function checkLanguages(errors) {
  const files = readdirSync(translationsPath).filter((file) => extname(file) === '.json');
  const languages = new Map(
    files.map((file) => [
      file.replace('.json', ''),
      new Map(flatten(JSON.parse(readFileSync(join(translationsPath, file), 'utf8')))),
    ]),
  );
  const base = languages.get(baseLanguage);

  for (const [language, keys] of languages) {
    for (const key of base.keys()) {
      if (!keys.has(key)) errors.push(`${language}.json: missing "${key}"`);
    }
    for (const [key, value] of keys) {
      if (!base.has(key)) errors.push(`${language}.json: "${key}" is not in ${baseLanguage}.json`);
      if (typeof value !== 'string' || !value.trim()) errors.push(`${language}.json: "${key}" is empty`);
    }
  }
  return base;
}

function checkTemplate(path, source, errors) {
  const template = source
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\{\{[\s\S]*?\}\}/g, '')
    // @let declarations are code, not text.
    .replace(/@let\s[^;]*;/g, '')
    // Control flow blocks and their closing braces aren't text.
    .replace(/@[a-z]+(\s+[a-z]+)?\s*(\([^{]*\))?\s*\{/g, '')
    .replace(/^\s*\}\s*$/gm, '');

  for (const match of template.matchAll(/>([^<>]*)</g)) {
    const text = match[1].replace(/[}\s]+/g, ' ').trim();
    if (/\p{L}/u.test(text) && !untranslatedText.has(text)) {
      errors.push(`${relativePath(path)}: hard-coded text "${text}"`);
    }
  }
  for (const match of template.matchAll(/\s(aria-label|placeholder|title|alt)="([^"]+)"/g)) {
    if (/\p{L}/u.test(match[2]) && !untranslatedText.has(match[2])) {
      errors.push(`${relativePath(path)}: hard-coded ${match[1]} "${match[2]}"`);
    }
  }
}

function checkUsage(base, errors) {
  const namespaces = new Set([...base.keys()].map((key) => key.split('.')[0]));
  const keyPattern = /['"`]([a-z][a-zA-Z]*(?:\.[a-zA-Z]+)+)['"`]/g;
  const used = new Set();

  const files = listFiles(sourcePath).filter((path) => ['.html', '.ts'].includes(extname(path)));
  for (const path of files) {
    const source = readFileSync(path, 'utf8');
    if (extname(path) === '.html') checkTemplate(path, source, errors);

    for (const [, key] of source.matchAll(keyPattern)) {
      if (!namespaces.has(key.split('.')[0])) continue;
      used.add(key);
      if (!base.has(key)) errors.push(`${relativePath(path)}: unknown key "${key}"`);
    }
  }

  for (const key of base.keys()) {
    if (!used.has(key)) errors.push(`${baseLanguage}.json: unused key "${key}"`);
  }
}

const errors = [];
const base = checkLanguages(errors);
checkUsage(base, errors);

if (errors.length) {
  console.error(errors.join('\n'));
  console.error(`\nLocalization check failed. See context/code-standards.md → Localization.`);
  process.exit(1);
}
console.log(`Localization OK: ${base.size} keys.`);
