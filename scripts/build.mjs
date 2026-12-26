#!/usr/bin/env node
/**
 * Builds SCKanji.user.js from src/sckanji.template.js, data/ja-to-sc.json, and package.json.
 * Pass `--check` to verify SCKanji.user.js is strictly up to date (used in CI).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const mapObj = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'ja-to-sc.json'), 'utf8'));
const template = fs.readFileSync(path.join(ROOT, 'src', 'sckanji.template.js'), 'utf8');

// Encode alternating source/target code points safely for a JS single-quoted string literal
const pairs = [];
for (const [src, dst] of Object.entries(mapObj)) {
  if ([...src].length !== 1 || [...dst].length !== 1) {
    throw new Error(`Invalid mapping entry: ${src} -> ${dst}`);
  }
  if (src === dst) {
    throw new Error(`Self-mapping entry found: ${src}`);
  }
  if (src === "'" || src === '\\' || dst === "'" || dst === '\\') {
    throw new Error(`Unexpected escape character in mapping: ${src} -> ${dst}`);
  }
  pairs.push(src, dst);
}

const mapPairsString = pairs.join('');
const built = template
  .replace('__VERSION__', pkg.version)
  .replace('__MAP_PAIRS__', mapPairsString);

const outPath = path.join(ROOT, 'SCKanji.user.js');
const checkOnly = process.argv.includes('--check');

if (checkOnly) {
  if (!fs.existsSync(outPath)) {
    console.error('SCKanji.user.js does not exist. Run `npm run build`.');
    process.exit(1);
  }
  const existing = fs.readFileSync(outPath, 'utf8');
  if (existing !== built) {
    console.error('SCKanji.user.js is out of sync with src/ and data/. Run `npm run build`.');
    process.exit(1);
  }
  console.log(`SCKanji.user.js v${pkg.version} is up to date (${Object.keys(mapObj).length} mappings).`);
} else {
  fs.writeFileSync(outPath, built, 'utf8');
  const sizeKb = (Buffer.byteLength(built, 'utf8') / 1024).toFixed(1);
  console.log(`Built SCKanji.user.js v${pkg.version} (${Object.keys(mapObj).length} mappings, ${sizeKb} KB).`);
}
