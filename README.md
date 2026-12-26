# SCKanji

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Version](https://img.shields.io/badge/version-v1.0.0-brightgreen.svg)](https://github.com/Y-Taichi/SCKanji/releases)
[![CI](https://github.com/Y-Taichi/SCKanji/actions/workflows/ci.yml/badge.svg)](https://github.com/Y-Taichi/SCKanji/actions/workflows/ci.yml)
[![Install SCKanji](https://img.shields.io/badge/Tampermonkey-Install%20Standard-00485B.svg)](https://raw.githubusercontent.com/Y-Taichi/SCKanji/main/SCKanji.user.js)
[![Install SCKanji Pro](https://img.shields.io/badge/Tampermonkey-Install%20Pro-0B6E4F.svg)](https://raw.githubusercontent.com/Y-Taichi/SCKanji/main/SCKanji-Pro.user.js)

**日本の漢字（新字体・旧字体・繁体字）を中国語の規範簡体字（Simplified Chinese）へ正確に1対1変換するための、機械検証済み対応表データセットおよび UI 非破壊 Tampermonkey ユーザースクリプトです。**

> **English Summary:** SCKanji provides a verified, Unicode/TGH-2013-audited **Japanese Kanji (Shinjitai & Kyūjitai/Traditional) → Simplified Chinese** mapping dataset (JSON / CSV / TSV / Markdown) and two lightweight, UI-safe Tampermonkey / Violentmonkey userscripts (**Standard** and **Pro** with UI-safe local SC font switching, phrase conversion, and custom rules).

---

## 🚀 ユーザースクリプトのインストール（Standard / Pro 選択）

用途に合わせて **Standard 版** または **Pro 版** のどちらか一方をインストールしてください（同時有効化は不要です）。

| エディション | インストールリンク | 特徴・おすすめ用途 |
| :--- | :--- | :--- |
| **Standard 版**<br>(`SCKanji.user.js`) | 👉 **[SCKanji.user.js をインストール](https://raw.githubusercontent.com/Y-Taichi/SCKanji/main/SCKanji.user.js)** | **超軽量・シンプル構成**。純粋な文字コード変換（3,991字）＋ ON/OFF・サイト除外のみ。CSS/フォントには一切触れません。 |
| **Pro 版**<br>(`SCKanji-Pro.user.js`) | 👉 **[SCKanji-Pro.user.js をインストール](https://raw.githubusercontent.com/Y-Taichi/SCKanji/main/SCKanji-Pro.user.js)** | **高機能版**。UI非破壊のローカル簡体字フォント切替・完全版/新字体モード切替・熟語文脈変換（144語）・カスタム変換ルール＆除外文字設定に対応。 |

> いずれも [Tampermonkey](https://www.tampermonkey.net/) / [Violentmonkey](https://violentmonkey.github.io/) に対応し、`@updateURL` / `@downloadURL` による自動更新をサポートしています。

---

## ✨ 特徴

### 1. UI を崩さない共通コア設計（Standard / Pro 共通）
- **グローバル `*` フォント上書きの完全排除**: アイコンフォント（Material Symbols / FontAwesome / Octicons / Codicons）、等幅コードフォント、数式、絵文字を一切壊しません。
- **SPA・ハイドレーション安全設計**: `@run-at document-idle` と遅延初期化により、React / Next.js / Vue / Nuxt / Svelte 等の SSR ハイドレーション不整合を防止します。
- **厳格な除外ガード**: `<script>`・`<style>`・`<code>`・`<pre>`・`<textarea>`・`<input>`・`<select>`・`<svg>`・`contenteditable`・`.notranslate`・`[translate="no"]`・主要コード/リッチテキストエディタ（Monaco / CodeMirror / ProseMirror 等）を、初期走査だけでなく `MutationObserver` で動的追加されたノードでも完全に除外します。
- **DOM 構造非破壊 & 高速軽量**: テキストノードの分割や `<span>` ラッピングを行わず、変換が発生したノードのみ `nodeValue` を更新。フレームバジェット制御（12ms チャンク）により、長大なページや無限スクロールでも滑らかに動作します。
- **サロゲートペア完全対応**: Unicode コードポイント単位で走査するため、`𠮟`（`U+20B9F`）→ `叱` などの補助漢字（CJK Extension B〜G）も正確に処理します。
- **リロード不要の即時復元**: OFF 切替やサイト除外時は、元の日本語テキスト・ページタイトル・フォント設定を即座に復元します。

### 2. Pro 版 (`SCKanji-Pro.user.js`) の追加機能
拡張機能メニューから以下の機能をリアルタイムに切り替えられます（設定変更時はページを再読み込みせず即座に再反映されます）：

- **UI非破壊ローカル簡体字フォント切替**
  - `@font-face` の `unicode-range` と**要素本来の計算済み `font-family` 継承プリペンド**により、アイコン・英字・コード・絵文字を壊さずに漢字（または日本語全体）のみを指定したローカル簡体字フォントで描画します。
  - ローカルフォント（`local(...)`）優先のため、CSP（Content Security Policy）が厳しいサイト（GitHub・X 等）でも確実に動作します。
  - **4つのフォント適用モード**:
    - `漢字のみ`（デフォルト推奨：`U+3400-4DBF, U+4E00-9FFF, U+F900-FAFF, U+20000-2FA1F` のみ適用）
    - `日本語全体（漢字＋かな）`（漢字とひらがな・カタカナ・約物を統一書体で表示、英字アイコン・コードは保護）
    - `lang="zh-CN" 優先`（CSS変更なしでブラウザ標準の簡体字グリフを優先表示）
    - `OFF`（テキスト変換のみ）
  - **内蔵ローカルフォントプリセット＋自由入力**: `MO UDShinGo SC Gb4` / `Noto Sans SC` / `Source Han Sans SC` / `Microsoft YaHei` / `PingFang SC`（カンマ区切りで複数フォールバック指定可能、Regular/Bold ウェイト対応）。
- **変換モード切替**: `完全版 (3,991字)` ↔ `新字体のみ (295字)` をワンクリック切替。
- **熟語・文脈変換（ON/OFF）**: 単文字では曖昧または中国語と衝突する漢字を文脈で正確に変換します（例：`予定→预定`・`弁護士→辩护士`・`花弁→花瓣`・`欠席→缺席`・`空き缶→空き罐`・`沪過→滤过`・`連合→联合` 等144語。一方で中国語の `沪深300`・`予以`・`欠缺` はそのまま保護）。
- **除外文字設定**: 変換したくない漢字を指定（例：`浜芸`）。
- **カスタム変換ルール**: `原=変換後` 形式（カンマ/改行区切り、1文字・熟語の両対応）で独自の置換ルールを最優先適用。

### 3. 機械検証済みの「日本の新字体 ↔ 簡体字」オープンデータ (`data/`)
Unicode Consortium の **Unihan Database**（`kTGH`＝中華人民共和国『通用規範漢字表（2013年）』8,105字、`kJoyoKanji`、`kJinmeiyoKanji`、`kJapaneseOldVariant` 等）および **OpenCC** 辞書をもとに構築し、自動テストで以下を厳密に保証しています。

- **1対1コードポイント保証**: 複数文字キーや無意味な自己写像（`口→口` 等）を完全排除
- **厳密なべき等性（Idempotence）**: すべての収録文字について `convert(convert(x)) === convert(x)` を保証（`衛→衞` や `挙→擧` のような旧字体への誤変換・2段階変換漏れゼロ）
- **常用漢字表 100% 網羅監査**: すべての常用漢字が「規範簡体字と同一」「規範簡体字へ1対1変換」「国字/日本独自字・衝突回避リストに明記」のいずれかに分類済み
- **中国語簡体字の非破壊**: `沪`（上海）・`予`（给予）・`欠`（欠缺）・`弁`・`缶`・`麹`・`哪吒` などの有効な簡体字を誤変換しません

---

## 📊 簡体字 ↔ 日本の新字体 対応表データセット

用途に応じて**「新字体専用表」**・**「完全版」**・**「熟語文脈変換表」**を JSON / CSV / TSV / Markdown で公開しています。

| ファイル | 形式 | 件数 | 内容・用途 |
| :--- | :---: | ---: | :--- |
| [`data/shinjitai-to-sc.json`](data/shinjitai-to-sc.json) | JSON | 295 | **日本の新字体・日本独自字体 → 簡体字**（`{ "駅": "驿", "黒": "黑", ... }`） |
| [`data/shinjitai-to-sc.csv`](data/shinjitai-to-sc.csv) | CSV | 295 | 上記＋旧字体・Unicode符号位置・分類・日本規格・通用規範漢字表番号・備考 |
| [`data/shinjitai-to-sc.tsv`](data/shinjitai-to-sc.tsv) | TSV | 295 | OpenCC 等でそのまま使えるタブ区切り形式（`shinjitai<TAB>sc`） |
| [`data/shinjitai-reference.csv`](data/shinjitai-reference.csv) | CSV | 438 | **新字体完全リファレンス**（変換対象295字＋日中同一字形137字＋衝突回避6字） |
| [`data/ja-to-sc.json`](data/ja-to-sc.json) | JSON | 3,991 | **完全版**：日本の新字体＋日本語で使われる旧字体・繁体字・CJK互換漢字 → 簡体字 |
| [`data/ja-to-sc.csv`](data/ja-to-sc.csv) | CSV | 3,991 | 完全版のメタデータ付き CSV |
| [`data/ja-to-sc.tsv`](data/ja-to-sc.tsv) | TSV | 3,991 | 完全版の OpenCC 互換 TSV |
| [`data/ja-phrases-to-sc.json`](data/ja-phrases-to-sc.json) | JSON | 144 | **熟語・文脈変換表**（`予定→预定`, `弁護士→辩护士`, `花弁→花瓣`, `欠席→缺席` 等） |
| [`data/ja-phrases-to-sc.tsv`](data/ja-phrases-to-sc.tsv) | TSV | 144 | 上記熟語変換表の OpenCC 互換 TSV |
| [`data/ambiguous.json`](data/ambiguous.json) | JSON | — | 1対多統合・簡体字衝突のため無変換とした漢字および国字の設計理由ドキュメント |
| [`docs/SHINJITAI_TABLE.md`](docs/SHINJITAI_TABLE.md) | Markdown | 438 | GitHub 上でそのまま閲覧・検索できる新字体 ↔ 旧字体 ↔ 簡体字の対照表 |

### 変換例

| カテゴリ | 日本語（変換前） | 簡体字（変換後） |
| :--- | :--- | :--- |
| 日中で異なる簡略化 | `東京駅から横浜駅へ電車で移動` | `东京驿から横滨驿へ电车で移动` |
| 日本のみ新字体化（中国は正字体維持） | `黒板に毎日歩く手順を増やす` | `黑板に每日步く手顺を增やす` |
| 常用・人名・JIS 拡張新字体 | `奴隷・娯楽・頬・駄目・楕円・冒涜・鳥篭` | `奴隶・娱乐・颊・驮目・椭圆・冒渎・鸟笼` |
| 補助漢字 / CJK 互換漢字 | `𠮟責・漢字・諸君・難題` | `叱责・汉字・诸君・难题` |
| 熟語・文脈変換（Pro 版） | `予定通り弁護士が花弁と欠席と空き缶と沪過を確認` | `预定通り辩护士が花瓣と缺席と空き罐と滤过を确认` |
| 国字・中国語衝突回避（そのまま維持） | `働く・枠・沪深300・予以・欠缺` | `働く・枠・沪深300・予以・欠缺` |

---

## 💻 対応表データの利用例

### JavaScript / TypeScript

```js
const res = await fetch(
  'https://raw.githubusercontent.com/Y-Taichi/SCKanji/main/data/ja-to-sc.json'
);
const map = await res.json();

function toSimplifiedChinese(text) {
  let out = '';
  for (const ch of text) {
    out += map[ch] ?? ch;
  }
  return out;
}

console.log(toSimplifiedChinese('東京駅の図書館で歴史と芸術を学ぶ'));
// => 东京驿の图书馆で历史と艺术を学ぶ
```

### Python

```python
import json
import urllib.request

url = "https://raw.githubusercontent.com/Y-Taichi/SCKanji/main/data/ja-to-sc.json"
with urllib.request.urlopen(url) as f:
    mapping = json.load(f)

table = str.maketrans(mapping)
print("東京駅の黒板で歴史を学ぶ".translate(table))
# => 东京驿の黑板で历史を学ぶ
```

### 新字体のみ変換したい場合（例：既存の繁体字→簡体字コンバータの前処理）

OpenCC などの一般的な繁体字→簡体字コンバータ（`t2s`）は日本の新字体（`駅`・`黒`・`様`・`経` 等）を変換できません。`data/shinjitai-to-sc.json`（または `.tsv`）を前段・併用辞書として組み込むことで、日本語テキストも漏れなく簡体字化できます。

---

## 🛠️ リポジトリ構成と開発・バージョン管理

本リポジトリでは、旧バージョンのファイルをリポジトリ内に混在させず、**Standard 版 (`SCKanji.user.js`)** と **Pro 版 (`SCKanji-Pro.user.js`)** を単一のバージョン（[Semantic Versioning](https://semver.org/)）・Git タグ・GitHub Releases で一元管理しています。

```text
SCKanji/
├── SCKanji.user.js              # Standard 版ユーザースクリプト（ビルド生成物）
├── SCKanji-Pro.user.js          # Pro 版ユーザースクリプト（ビルド生成物）
├── src/
│   ├── sckanji.template.js      # Standard 版テンプレート
│   └── sckanji-pro.template.js  # Pro 版テンプレート
├── data/                        # 機械検証済みの対応表データセット (JSON / CSV / TSV)
├── docs/
│   └── SHINJITAI_TABLE.md       # 新字体 ↔ 簡体字 リファレンス一覧表
├── scripts/
│   ├── generate-data.mjs        # Unihan + OpenCC ソースからのデータ生成・検証スクリプト
│   ├── build.mjs                # data/ と src/ から Standard / Pro 両スクリプトをビルド
│   └── test.mjs                 # データ整合性・変換回帰・DOM/UI・フォント安全性テスト
├── .github/workflows/ci.yml     # GitHub Actions CI（ビルド同期＆自動テスト）
├── CHANGELOG.md
└── LICENSE
```

### ローカルでのビルド・テスト（Node.js 18+、外部依存パッケージなし）

```bash
# Standard 版 / Pro 版の両ユーザースクリプトをビルド
npm run build

# ビルド同期確認 + 自動テスト実行
npm run check
```

---

## 📚 データ出典・クレジット

- [Unicode Unihan Database](https://www.unicode.org/charts/unihan.html) (`kTGH`, `kJoyoKanji`, `kJinmeiyoKanji`, `kJapaneseOldVariant`, `kCompatibilityVariant`)
- [OpenCC (Open Chinese Convert)](https://github.com/BYVoid/OpenCC) (`JPShinjitaiCharacters.txt`, `TSCharacters.txt`, Apache-2.0)
- 文化庁『常用漢字表』『表外漢字字体表』・法務省『人名用漢字』
- 中華人民共和国教育部『通用規範漢字表（2013年）』

---

## 📄 ライセンス

[MIT License](LICENSE) — ユーザースクリプトおよび対応表データセットのいずれも商用・非商用を問わず自由に利用・改変・再配布いただけます。
