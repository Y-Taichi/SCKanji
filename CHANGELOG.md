# Changelog

All notable changes to **SCKanji** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-12-26

### Added
- Brand-new UI-safe Tampermonkey / Violentmonkey userscript (`SCKanji.user.js`):
  - Zero CSS / `font-family` overrides (preserves icon fonts, monospace code, math, and emojis).
  - Hydration-safe initialization (`@run-at document-idle` + `requestIdleCallback`).
  - Comprehensive skip rules for `<script>`, `<style>`, `<code>`, `<pre>`, `<textarea>`, `<input>`, `<select>`, `<svg>`, `contenteditable`, `.notranslate`, `[translate="no"]`, and major code/rich-text editors across both initial traversal and `MutationObserver`.
  - Resumable frame-budgeted `TreeWalker` chunk processing for smooth performance on large/infinite-scroll pages.
  - Surrogate-pair-safe Unicode code-point conversion (supports Extension B–G characters such as `𠮟→叱`).
  - Simple Tampermonkey menu commands for global ON/OFF toggle and per-domain exclusion with instant, reload-free text restoration.
  - `@updateURL` and `@downloadURL` support for automatic updates from the single canonical `SCKanji.user.js`.
- Verified open datasets in `data/`:
  - `shinjitai-to-sc.{json,csv,tsv}` (295 Japanese Shinjitai & JP-specific variant → Simplified Chinese mappings).
  - `shinjitai-reference.csv` and `docs/SHINJITAI_TABLE.md` (complete 438-character Shinjitai reference including identical and ambiguous characters).
  - `ja-to-sc.{json,csv,tsv}` (complete 3,991-character Japanese Shinjitai + Kyūjitai/Traditional + CJK Compatibility → Simplified Chinese map).
  - `ambiguous.json` documenting ambiguous 1-to-many / TGH-colliding Shinjitai (`弁`, `予`, `欠`, `缶`, `沪`, `麹`, `芸`, `浜`) and preserved Jōyō Kokuji.
- Reproducible zero-dependency Node.js generator (`scripts/generate-data.mjs`), build script (`scripts/build.mjs`), and automated test suite (`scripts/test.mjs`).
- MIT License.
