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
- Reproducible zero-dependency Node.js generator (`scripts/generate-data.mjs`), build script (`scripts/build.mjs`), automated test suite (`scripts/test.mjs`), and GitHub Actions CI workflow (`.github/workflows/ci.yml`).
- **SCKanji Pro** edition (`SCKanji-Pro.user.js`) and Japanese phrase conversion dataset (`data/ja-phrases-to-sc.{json,tsv}`):
  - UI-safe local Simplified Chinese font engine (`kanji_only` / `cjk_all` / `lang_zh_cn` / `off`) using `unicode-range` + computed `font-family` prepending, with local presets (`MO UDShinGo SC Gb4`, `Noto Sans SC`, `Source Han Sans SC`, `Microsoft YaHei`, `PingFang SC`) and custom font input.
  - Live switching between Full mode (3,991 chars) and Shinjitai-only mode (295 chars).
  - Optional context-aware Japanese phrase conversion (144 verified phrases such as `予定→预定`, `弁護士→辩护士`, `花弁→花瓣`, `欠席→缺席`, `空き缶→空き罐`, `沪過→滤过`).
  - User-defined custom conversion rules (`src=dst`) and character exclusion list, plus one-click reset.
- MIT License.
