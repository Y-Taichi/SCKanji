#!/usr/bin/env node
/**
 * Builds both Standard (`SCKanji.user.js`) and Pro (`SCKanji-Pro.user.js`) userscripts
 * from src/ templates, data/ datasets, and package.json.
 * Pass `--check` to verify both built scripts are strictly up to date (used in CI).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const fullMapObj = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'ja-to-sc.json'), 'utf8'));
const shinjitaiMapObj = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'data', 'shinjitai-to-sc.json'), 'utf8')
);
const phrasesObj = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'data', 'ja-phrases-to-sc.json'), 'utf8')
);

function encodePairs(mapObj, label) {
  const pairs = [];
  for (const [src, dst] of Object.entries(mapObj)) {
    if ([...src].length !== 1 || [...dst].length !== 1) {
      throw new Error(`Invalid mapping entry in ${label}: ${src} -> ${dst}`);
    }
    if (src === dst) {
      throw new Error(`Self-mapping entry found in ${label}: ${src}`);
    }
    if (src === "'" || src === '\\' || dst === "'" || dst === '\\') {
      throw new Error(`Unexpected escape character in ${label}: ${src} -> ${dst}`);
    }
    pairs.push(src, dst);
  }
  return pairs.join('');
}

const fullPairsStr = encodePairs(fullMapObj, 'ja-to-sc.json');
const shinjitaiPairsStr = encodePairs(shinjitaiMapObj, 'shinjitai-to-sc.json');
const phraseEntriesJson = JSON.stringify(Object.entries(phrasesObj));

const standardTemplate = fs.readFileSync(path.join(ROOT, 'src', 'sckanji.template.js'), 'utf8');
const proTemplate = fs.readFileSync(path.join(ROOT, 'src', 'sckanji-pro.template.js'), 'utf8');

const outputs = [
  {
    name: 'SCKanji.user.js',
    content: standardTemplate
      .replace('__VERSION__', pkg.version)
      .replace('__MAP_PAIRS__', fullPairsStr),
    summary: `${Object.keys(fullMapObj).length} mappings`,
  },
  {
    name: 'SCKanji-Pro.user.js',
    content: proTemplate
      .replace('__VERSION__', pkg.version)
      .replace('__FULL_MAP_PAIRS__', fullPairsStr)
      .replace('__SHINJITAI_MAP_PAIRS__', shinjitaiPairsStr)
      .replace('__PHRASE_ENTRIES__', phraseEntriesJson),
    summary: `${Object.keys(fullMapObj).length} full / ${Object.keys(shinjitaiMapObj).length} shinjitai / ${Object.keys(phrasesObj).length} phrases`,
  },
];

const checkOnly = process.argv.includes('--check');

for (const item of outputs) {
  const outPath = path.join(ROOT, item.name);
  if (checkOnly) {
    if (!fs.existsSync(outPath)) {
      console.error(`${item.name} does not exist. Run \`npm run build\`.`);
      process.exit(1);
    }
    const existing = fs.readFileSync(outPath, 'utf8');
    if (existing !== item.content) {
      console.error(`${item.name} is out of sync with src/ and data/. Run \`npm run build\`.`);
      process.exit(1);
    }
    console.log(`${item.name} v${pkg.version} is up to date (${item.summary}).`);
  } else {
    fs.writeFileSync(outPath, item.content, 'utf8');
    const sizeKb = (Buffer.byteLength(item.content, 'utf8') / 1024).toFixed(1);
    console.log(`Built ${item.name} v${pkg.version} (${item.summary}, ${sizeKb} KB).`);
  }
}
