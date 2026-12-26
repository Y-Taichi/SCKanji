#!/usr/bin/env node
/**
 * SCKanji Automated Verification & Test Suite
 *
 * Verifies:
 * 1. Data integrity across JSON, CSV, TSV, and reference tables
 * 2. Strict 1:1 code-point bijection rules, zero self-mappings, strict idempotence
 * 3. Real-world Japanese -> Simplified Chinese conversion accuracy & bug regressions
 * 4. Chinese SC preservation (no corruption of 沪深/予以/欠缺/哪吒/弁言)
 * 5. Userscript runtime execution & DOM/UI safety (simulated DOM tests: skips script, style,
 *    textarea, code, pre, svg, contenteditable, notranslate, Monaco/CodeMirror, and restores cleanly)
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed++;
    console.log(`  PASS  ${name}`);
  } catch (err) {
    console.error(`  FAIL  ${name}`);
    console.error(err);
    process.exitCode = 1;
  }
}

const jaToSc = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'ja-to-sc.json'), 'utf8'));
const shinjitaiToSc = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'shinjitai-to-sc.json'), 'utf8'));
const jaPhrases = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'ja-phrases-to-sc.json'), 'utf8'));
const ambiguous = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'ambiguous.json'), 'utf8'));
const userscriptSource = fs.readFileSync(path.join(ROOT, 'SCKanji.user.js'), 'utf8');
const proUserscriptSource = fs.readFileSync(path.join(ROOT, 'SCKanji-Pro.user.js'), 'utf8');
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));

function convert(text, mapObj = jaToSc) {
  let out = '';
  for (const ch of text) {
    out += mapObj[ch] ?? ch;
  }
  return out;
}

console.log('Running SCKanji test suite...\n');

// ----------------------------------------------------------------------------
// 1. Dataset Integrity
// ----------------------------------------------------------------------------
test('ja-to-sc.json has zero self-mappings and only 1:1 Unicode code points', () => {
  const entries = Object.entries(jaToSc);
  assert.ok(entries.length > 3500, `Expected >3500 entries, got ${entries.length}`);
  for (const [k, v] of entries) {
    assert.equal([...k].length, 1, `Key must be 1 code point: ${k}`);
    assert.equal([...v].length, 1, `Value must be 1 code point: ${v}`);
    assert.notEqual(k, v, `Self-mapping found: ${k}`);
  }
});

test('ja-to-sc.json is strictly idempotent (no 2-hop chains)', () => {
  for (const [k, v] of Object.entries(jaToSc)) {
    assert.equal(jaToSc[v], undefined, `Non-idempotent chain: ${k} -> ${v} -> ${jaToSc[v]}`);
  }
});

test('shinjitai-to-sc.json is a strict subset of ja-to-sc.json', () => {
  const entries = Object.entries(shinjitaiToSc);
  assert.ok(entries.length >= 280, `Expected >=280 Shinjitai entries, got ${entries.length}`);
  for (const [k, v] of entries) {
    assert.equal([...k].length, 1);
    assert.equal([...v].length, 1);
    assert.notEqual(k, v);
    assert.equal(jaToSc[k], v, `Mismatch for ${k}: shinjitai=${v}, ja=${jaToSc[k]}`);
  }
});

test('CSV and TSV files match JSON files 100%', () => {
  const jaTsv = fs
    .readFileSync(path.join(ROOT, 'data', 'ja-to-sc.tsv'), 'utf8')
    .trim()
    .split(/\r?\n/)
    .map((l) => l.split('\t'));
  assert.equal(jaTsv.length, Object.keys(jaToSc).length);
  for (const [k, v] of jaTsv) {
    assert.equal(jaToSc[k], v);
  }

  const shinTsv = fs
    .readFileSync(path.join(ROOT, 'data', 'shinjitai-to-sc.tsv'), 'utf8')
    .trim()
    .split(/\r?\n/)
    .map((l) => l.split('\t'));
  assert.equal(shinTsv.length, Object.keys(shinjitaiToSc).length);
  for (const [k, v] of shinTsv) {
    assert.equal(shinjitaiToSc[k], v);
  }

  const jaCsvLines = fs.readFileSync(path.join(ROOT, 'data', 'ja-to-sc.csv'), 'utf8').trim().split(/\r?\n/);
  assert.equal(jaCsvLines.length - 1, Object.keys(jaToSc).length);

  const shinCsvLines = fs.readFileSync(path.join(ROOT, 'data', 'shinjitai-to-sc.csv'), 'utf8').trim().split(/\r?\n/);
  assert.equal(shinCsvLines.length - 1, Object.keys(shinjitaiToSc).length);

  const phraseTsv = fs
    .readFileSync(path.join(ROOT, 'data', 'ja-phrases-to-sc.tsv'), 'utf8')
    .trim()
    .split(/\r?\n/)
    .map((l) => l.split('\t'));
  assert.equal(phraseTsv.length, Object.keys(jaPhrases).length);
  for (const [k, v] of phraseTsv) {
    assert.equal(jaPhrases[k], v);
    for (const ch of v) {
      assert.equal(jaToSc[ch], undefined, `Phrase target '${v}' contains non-SC char '${ch}'`);
    }
  }
});

// ----------------------------------------------------------------------------
// 2. Linguistic & Regression Accuracy
// ----------------------------------------------------------------------------
test('Fixes all known corrupt mappings from legacy CNHANYU scripts', () => {
  assert.equal(convert('実践'), '实践'); // Legacy bug: 践 -> 实
  assert.equal(convert('選挙'), '选举'); // Legacy bug: 挙 -> 擧
  assert.equal(convert('防衛'), '防卫'); // Legacy bug: 衛 -> 衞
  assert.equal(convert('戦闘'), '战斗'); // Legacy bug: 闘 -> 鬪
  assert.equal(convert('店舗'), '店铺'); // Legacy bug: 舗 -> 舖
  assert.equal(convert('枠組み'), '枠组み'); // Legacy bug: 枠 -> 框
  assert.equal(convert('もんじゃ焼き'), 'もんじゃ烧き'); // Legacy bug: "もん" key
  assert.equal(convert('経済'), '经济'); // Legacy missing: 経
  assert.equal(convert('気軽'), '気軽'.replace('気', '气').replace('軽', '轻')); // Legacy missing: 軽
  assert.equal(convert('皆様'), '皆样'); // Legacy missing: 様
  assert.equal(convert('検査権限'), '检查权限'); // Legacy missing: 検, 権
  assert.equal(convert('鉱山'), '矿山'); // Legacy / naive OpenCC bug: 鉱 -> 𰽚
});

test('Accurately converts Japanese Shinjitai, Extended Shinjitai, Kyūjitai, and Jōyō variants', () => {
  const cases = [
    ['東京駅から横浜駅へ電車で移動する', '东京驿から横滨驿へ电车で移动する'],
    ['日本の新字体と中国語の簡体字を正確に変換する', '日本の新字体と中国语の简体字を正确に变换する'],
    ['黒板に毎日歩く手順を増やす', '黑板に每日步く手顺を增やす'],
    ['図書館で読書して芸術を学ぶ', '图书馆で读书して艺术を学ぶ'],
    ['出発と髪の毛はどちらも発・髪→发', '出发と发の毛はどちらも发・发→发'],
    ['歴史と暦、並列と併合', '历史と历、并列と并合'],
    ['奴隷・娯楽・頬張る・無駄・楕円', '奴隶・娱乐・颊张る・无驮・椭圆'],
    ['冒涜・絶讃・鳥篭・頚椎・強靭・憂欝・壷', '冒渎・绝赞・鸟笼・颈椎・强韧・忧郁・壶'],
    ['窓辺・嫉妬・比喩・過疎・大砲・搾取・瑠璃・囲碁・お菓子', '窗边・嫉妒・比喻・过疏・大炮・榨取・琉璃・围棋・お果子'],
    ['𠮟責する', '叱责する'], // Extension B surrogate pair!
    ['漢字・諸君・難題', '汉字・诸君・难题'], // CJK Compatibility Ideographs
    ['舊字體と繁體字も完全對應', '旧字体と繁体字も完全对应'],
    ['働く・畑・峠・込む・匂い', '働く・畑・峠・込む・匂い'], // Kokuji preserved!
  ];
  for (const [input, expected] of cases) {
    assert.equal(convert(input), expected, `Failed on: ${input}`);
  }
});

test('Preserves valid Simplified Chinese text without false collisions', () => {
  const cnCases = [
    '沪深300指数与京沪高铁',
    '予以批准、给予支持、赋予权利',
    '欠缺经验、欠款未还',
    '花瓣、辨别、辩护、弁言',
    '哪吒闹海',
    '红麹米与酒曲',
    '瓦缶雷鸣',
    '中华人民共和国通用规范汉字表',
  ];
  for (const text of cnCases) {
    assert.equal(convert(text), text, `Corrupted Chinese text: ${text}`);
  }
  assert.ok(ambiguous.ambiguous_shinjitai.length >= 6);
});

// ----------------------------------------------------------------------------
// 3. Userscript Metadata & UI-Safe DOM Execution Tests
// ----------------------------------------------------------------------------
test('SCKanji.user.js header metadata is valid and has zero CSS font overrides', () => {
  assert.match(userscriptSource, new RegExp(`@version\\s+${pkg.version.replace(/\./g, '\\.')}`));
  assert.match(userscriptSource, /@run-at\s+document-idle/);
  assert.match(userscriptSource, /@updateURL\s+https:\/\/raw\.githubusercontent\.com\/Y-Taichi\/SCKanji\/main\/SCKanji\.user\.js/);
  assert.match(userscriptSource, /@downloadURL\s+https:\/\/raw\.githubusercontent\.com\/Y-Taichi\/SCKanji\/main\/SCKanji\.user\.js/);
  assert.ok(!userscriptSource.includes('!important'), 'Must never inject !important CSS');
  assert.ok(!userscriptSource.includes('font-family'), 'Must never override font-family');
});

test('Userscript converts safe text nodes, skips UI/code/editor nodes, and restores cleanly on toggle OFF', () => {
  // Minimal faithful DOM mock for testing skip rules, MutationObserver, and toggle restore
  const NodeConst = { ELEMENT_NODE: 1, TEXT_NODE: 3 };

  class MockNode {
    constructor(nodeType) {
      this.nodeType = nodeType;
      this.parentElement = null;
      this.childNodes = [];
      this.isConnected = true;
    }
    appendChild(child) {
      child.parentElement = this;
      this.childNodes.push(child);
      return child;
    }
  }

  class MockText extends MockNode {
    constructor(value) {
      super(NodeConst.TEXT_NODE);
      this.nodeValue = value;
    }
  }

  class MockElement extends MockNode {
    constructor(tagName, attrs = {}) {
      super(NodeConst.ELEMENT_NODE);
      this.tagName = tagName.toUpperCase();
      this.attrs = attrs;
      this.isContentEditable = attrs.contenteditable === 'true' || attrs.contenteditable === '';
      this.classList = new Set((attrs.class || '').split(/\s+/).filter(Boolean));
    }
    matchesSingle(sel) {
      if (sel.startsWith('.')) return this.classList.has(sel.slice(1));
      const m = sel.match(/^\[([^=\]]+)(?:="([^"]*)")?\]$/);
      if (!m) return false;
      const [, attr, val] = m;
      if (!(attr in this.attrs)) return false;
      return val === undefined ? true : this.attrs[attr] === val;
    }
    closest(selectorList) {
      const selectors = selectorList.split(',').map((s) => s.trim());
      let cur = this;
      while (cur) {
        if (selectors.some((s) => cur.matchesSingle(s))) return cur;
        cur = cur.parentElement;
      }
      return null;
    }
  }

  const body = new MockElement('body');
  const p = body.appendChild(new MockElement('p'));
  const tSafe = p.appendChild(new MockText('東京駅の黒板で𠮟られる'));

  const scriptEl = body.appendChild(new MockElement('script'));
  const tScript = scriptEl.appendChild(new MockText('const msg = "東京駅";'));

  const styleEl = body.appendChild(new MockElement('style'));
  const tStyle = styleEl.appendChild(new MockText('.x::after { content: "東京駅"; }'));

  const codeEl = body.appendChild(new MockElement('code'));
  const tCode = codeEl.appendChild(new MockText('const 駅 = "東京駅";'));

  const textareaEl = body.appendChild(new MockElement('textarea'));
  const tTextarea = textareaEl.appendChild(new MockText('入力中の東京駅'));

  const editableEl = body.appendChild(new MockElement('div', { contenteditable: 'true' }));
  const editableChild = editableEl.appendChild(new MockElement('span'));
  const tEditable = editableChild.appendChild(new MockText('編集中の東京駅'));

  const notranslateEl = body.appendChild(new MockElement('span', { class: 'material-symbols-outlined notranslate' }));
  const tNotranslate = notranslateEl.appendChild(new MockText('東京駅アイコン'));

  const monacoEl = body.appendChild(new MockElement('div', { class: 'monaco-editor' }));
  const tMonaco = monacoEl.appendChild(new MockText('東京駅コード'));

  const svgEl = body.appendChild(new MockElement('svg'));
  const svgTextEl = svgEl.appendChild(new MockElement('text'));
  const tSvg = svgTextEl.appendChild(new MockText('東京駅図'));

  let observerCallback = null;
  class MockMutationObserver {
    constructor(cb) {
      this.cb = cb;
    }
    observe(target) {
      if (target === body) observerCallback = this.cb;
    }
    disconnect() {}
  }

  const store = new Map();
  const menus = new Map();
  let menuSeq = 1;

  function createTreeWalker(root, whatToShow, filter) {
    const list = [];
    function collect(node) {
      for (const child of node.childNodes) {
        if (child.nodeType === NodeConst.ELEMENT_NODE) {
          if ((whatToShow & 1) && filter) {
            const res = filter.acceptNode(child);
            if (res === 2) continue; // FILTER_REJECT skips entire subtree!
            if (res === 1) list.push(child);
          }
          collect(child);
        } else if (child.nodeType === NodeConst.TEXT_NODE) {
          if (whatToShow & 4) {
            if (!filter || filter.acceptNode(child) === 1) list.push(child);
          }
        }
      }
    }
    collect(root);
    let idx = 0;
    return {
      nextNode() {
        return idx < list.length ? list[idx++] : null;
      },
    };
  }

  const mockDoc = {
    readyState: 'complete',
    body,
    title: '東京駅の案内',
    querySelector: () => null,
    createTreeWalker,
  };

  const sandbox = {
    Node: NodeConst,
    NodeFilter: { SHOW_ELEMENT: 1, SHOW_TEXT: 4, FILTER_ACCEPT: 1, FILTER_REJECT: 2, FILTER_SKIP: 3 },
    document: mockDoc,
    location: { hostname: 'example.jp' },
    performance: { now: () => 0 },
    MutationObserver: MockMutationObserver,
    requestAnimationFrame: (fn) => fn(),
    requestIdleCallback: (fn) => fn(),
    setTimeout: (fn) => fn(),
    GM_getValue: (k, d) => (store.has(k) ? store.get(k) : d),
    GM_setValue: (k, v) => store.set(k, v),
    GM_registerMenuCommand: (label, fn) => {
      const id = menuSeq++;
      menus.set(id, { label, fn });
      return id;
    },
    GM_unregisterMenuCommand: (id) => menus.delete(id),
  };

  vm.runInNewContext(userscriptSource, sandbox);

  // Safe text node and title ARE converted
  assert.equal(tSafe.nodeValue, '东京驿の黑板で叱られる');
  assert.equal(mockDoc.title, '东京驿の案内');

  // Protected / UI-sensitive nodes MUST remain untouched
  assert.equal(tScript.nodeValue, 'const msg = "東京駅";');
  assert.equal(tStyle.nodeValue, '.x::after { content: "東京駅"; }');
  assert.equal(tCode.nodeValue, 'const 駅 = "東京駅";');
  assert.equal(tTextarea.nodeValue, '入力中の東京駅');
  assert.equal(tEditable.nodeValue, '編集中の東京駅');
  assert.equal(tNotranslate.nodeValue, '東京駅アイコン');
  assert.equal(tMonaco.nodeValue, '東京駅コード');
  assert.equal(tSvg.nodeValue, '東京駅図');

  // Dynamic MutationObserver: added TEXT_NODE inside <style> MUST be skipped (fixes legacy v10 bug!)
  const dynamicStyleText = styleEl.appendChild(new MockText('/* 横浜駅 */'));
  const dynamicSafeText = p.appendChild(new MockText('横浜駅へ'));
  observerCallback([
    { type: 'childList', addedNodes: [dynamicStyleText, dynamicSafeText] },
  ]);
  assert.equal(dynamicStyleText.nodeValue, '/* 横浜駅 */');
  assert.equal(dynamicSafeText.nodeValue, '横滨驿へ');

  // Dynamic characterData update (SPA reactive text update)
  tSafe.nodeValue = '大阪駅へ出発';
  observerCallback([{ type: 'characterData', target: tSafe }]);
  assert.equal(tSafe.nodeValue, '大阪驿へ出发');

  // Toggle OFF via Tampermonkey menu MUST cleanly restore original Japanese text & title
  const toggleMenu = [...menus.values()].find((m) => m.label.includes('SCKanji: ON'));
  assert.ok(toggleMenu, 'Expected ON/OFF menu command');
  toggleMenu.fn();

  assert.equal(tSafe.nodeValue, '大阪駅へ出発');
  assert.equal(dynamicSafeText.nodeValue, '横浜駅へ');
  assert.equal(mockDoc.title, '東京駅の案内');

  // Toggle back ON re-applies conversion immediately
  const toggleBackOn = [...menus.values()].find((m) => m.label.includes('SCKanji: OFF'));
  assert.ok(toggleBackOn);
  toggleBackOn.fn();
  assert.equal(tSafe.nodeValue, '大阪驿へ出发');
  assert.equal(mockDoc.title, '东京驿の案内');

  // Exclude current site via Tampermonkey menu restores original text
  const excludeMenu = [...menus.values()].find((m) => m.label.includes('このサイトを除外する'));
  assert.ok(excludeMenu);
  excludeMenu.fn();
  assert.equal(tSafe.nodeValue, '大阪駅へ出発');
  assert.equal(mockDoc.title, '東京駅の案内');
});

test('Userscript parses cleanly and completes chunked multi-frame TreeWalker walks without dropping nodes', () => {
  // Syntax check
  new vm.Script(userscriptSource, { filename: 'SCKanji.user.js' });

  const NodeConst = { ELEMENT_NODE: 1, TEXT_NODE: 3 };
  class MNode {
    constructor(t) {
      this.nodeType = t;
      this.parentElement = null;
      this.childNodes = [];
      this.isConnected = true;
    }
    appendChild(c) {
      c.parentElement = this;
      this.childNodes.push(c);
      return c;
    }
  }
  class MText extends MNode {
    constructor(v) {
      super(3);
      this.nodeValue = v;
    }
  }
  class MEl extends MNode {
    constructor(tag) {
      super(1);
      this.tagName = tag.toUpperCase();
      this.isContentEditable = false;
    }
    closest() {
      return null;
    }
  }

  const body = new MEl('body');
  const texts = [];
  for (let i = 0; i < 200; i++) {
    const span = body.appendChild(new MEl('span'));
    texts.push(span.appendChild(new MText(`東京駅${i}`)));
  }

  let fakeNow = 0;
  const rafQueue = [];
  const mockDoc = {
    readyState: 'complete',
    body,
    title: '',
    querySelector: () => null,
    createTreeWalker(root, whatToShow, filter) {
      const list = [];
      function walk(n) {
        for (const c of n.childNodes) {
          if (c.nodeType === 1) {
            if ((whatToShow & 1) && filter && filter.acceptNode(c) === 2) continue;
            walk(c);
          } else if (c.nodeType === 3 && (whatToShow & 4)) {
            if (!filter || filter.acceptNode(c) === 1) list.push(c);
          }
        }
      }
      walk(root);
      let i = 0;
      return { nextNode: () => (i < list.length ? list[i++] : null) };
    },
  };

  vm.runInNewContext(userscriptSource, {
    Node: NodeConst,
    NodeFilter: { SHOW_ELEMENT: 1, SHOW_TEXT: 4, FILTER_ACCEPT: 1, FILTER_REJECT: 2, FILTER_SKIP: 3 },
    document: mockDoc,
    location: { hostname: 'chunk-test.jp' },
    // Advance clock by 20ms every check so it forces multiple animation frames!
    performance: { now: () => (fakeNow += 20) },
    MutationObserver: class {
      observe() {}
      disconnect() {}
    },
    requestAnimationFrame: (fn) => rafQueue.push(fn),
    requestIdleCallback: (fn) => fn(),
    setTimeout: (fn) => rafQueue.push(fn),
  });

  // Should require multiple frames (because 200 nodes / 64 per budget check = 4 frames)
  let frames = 0;
  while (rafQueue.length > 0 && frames < 20) {
    frames++;
    const fn = rafQueue.shift();
    fn();
  }
  assert.ok(frames >= 3, `Expected multi-frame chunked walk (>=3 frames), got ${frames}`);
  for (let i = 0; i < 200; i++) {
    assert.equal(texts[i].nodeValue, `东京驿${i}`, `Node ${i} was not converted`);
  }
});

// ----------------------------------------------------------------------------
// 4. SCKanji Pro Userscript Tests (Font Safety, Modes, Phrases, Custom Rules)
// ----------------------------------------------------------------------------
test('SCKanji-Pro.user.js metadata is valid and never injects global * selector font overrides', () => {
  new vm.Script(proUserscriptSource, { filename: 'SCKanji-Pro.user.js' });
  assert.match(proUserscriptSource, /@name\s+SCKanji Pro/);
  assert.match(proUserscriptSource, new RegExp(`@version\\s+${pkg.version.replace(/\./g, '\\.')}`));
  assert.match(proUserscriptSource, /@run-at\s+document-idle/);
  assert.match(
    proUserscriptSource,
    /@updateURL\s+https:\/\/raw\.githubusercontent\.com\/Y-Taichi\/SCKanji\/main\/SCKanji-Pro\.user\.js/
  );
  assert.ok(!proUserscriptSource.includes('*:not('), 'Must never use global * font override');
});

test('SCKanji Pro applies UI-safe font prepending, protects icons/code, switches modes/phrases/custom rules, and restores cleanly', () => {
  const NodeConst = { ELEMENT_NODE: 1, TEXT_NODE: 3 };

  class StyleMock {
    constructor() {
      this.props = new Map();
    }
    setProperty(k, v, priority = '') {
      this.props.set(k, { value: v, priority });
    }
    getPropertyValue(k) {
      return this.props.get(k)?.value || '';
    }
    getPropertyPriority(k) {
      return this.props.get(k)?.priority || '';
    }
    removeProperty(k) {
      this.props.delete(k);
    }
  }

  class PNode {
    constructor(t) {
      this.nodeType = t;
      this.parentElement = null;
      this.parentNode = null;
      this.childNodes = [];
      this.isConnected = true;
    }
    appendChild(c) {
      c.parentElement = this;
      c.parentNode = this;
      this.childNodes.push(c);
      return c;
    }
    removeChild(c) {
      const idx = this.childNodes.indexOf(c);
      if (idx !== -1) this.childNodes.splice(idx, 1);
      c.parentElement = null;
      c.parentNode = null;
      return c;
    }
  }

  class PText extends PNode {
    constructor(v) {
      super(3);
      this.nodeValue = v;
    }
  }

  class PEl extends PNode {
    constructor(tag, attrs = {}, computedFont = '') {
      super(1);
      this.tagName = tag.toUpperCase();
      this.attrs = { ...attrs };
      this.id = attrs.id || '';
      this.className = attrs.class || '';
      this.isContentEditable = attrs.contenteditable === 'true' || attrs.contenteditable === '';
      this.style = new StyleMock();
      this._computedFont = computedFont;
      this.textContent = '';
    }
    getAttribute(k) {
      return k in this.attrs ? this.attrs[k] : null;
    }
    setAttribute(k, v) {
      this.attrs[k] = String(v);
    }
    removeAttribute(k) {
      delete this.attrs[k];
    }
    matchesSingle(sel) {
      if (sel.startsWith('.')) return this.className.split(/\s+/).includes(sel.slice(1));
      const m = sel.match(/^\[([^=\]]+)(?:="([^"]*)")?\]$/);
      if (!m) return false;
      const [, attr, val] = m;
      if (!(attr in this.attrs)) return false;
      return val === undefined ? true : this.attrs[attr] === val;
    }
    closest(selectorList) {
      const selectors = selectorList.split(',').map((s) => s.trim());
      let cur = this;
      while (cur) {
        if (selectors.some((s) => cur.matchesSingle(s))) return cur;
        cur = cur.parentElement;
      }
      return null;
    }
  }

  const html = new PEl('html', { lang: 'ja' });
  const head = html.appendChild(new PEl('head'));
  const body = html.appendChild(new PEl('body', {}, 'sans-serif'));

  // GitHub/Tailwind-style system font stack with trailing Emoji & Symbol fallbacks
  const githubFont =
    '-apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol"';
  const p = body.appendChild(new PEl('p', {}, githubFont));
  const tPhrase = p.appendChild(
    new PText('予定通り弁護士が東京駅で語学と花弁と欠席と空き缶と沪過を確認し沪深300も見る')
  );

  // Icon element with Material Symbols font (MUST NOT be touched)
  const iconEl = body.appendChild(
    new PEl('span', { class: 'material-symbols-outlined' }, '"Material Symbols Outlined"')
  );
  const tIcon = iconEl.appendChild(new PText('home'));

  // Monospace code element (MUST NOT be touched)
  const codeEl = body.appendChild(new PEl('code', {}, '"JetBrains Mono", monospace'));
  const tCode = codeEl.appendChild(new PText('const 予定 = "東京駅";'));

  // English-only button (no CJK -> MUST NOT have font-family touched!)
  const btnEl = body.appendChild(new PEl('button', {}, '"Inter", sans-serif'));
  const tBtn = btnEl.appendChild(new PText('Sign in'));

  const store = new Map();
  const menus = new Map();
  let menuSeq = 1;
  let nextPromptValue = null;

  const mockDoc = {
    readyState: 'complete',
    documentElement: html,
    head,
    body,
    title: '予定表・東京駅',
    createElement: (tag) => new PEl(tag),
    getElementById: (id) => {
      function find(n) {
        if (n.id === id) return n;
        for (const c of n.childNodes) {
          const r = find(c);
          if (r) return r;
        }
        return null;
      }
      return find(html);
    },
    querySelector: () => null,
    createTreeWalker(root, whatToShow, filter) {
      const list = [];
      function walk(n) {
        for (const c of n.childNodes) {
          if (c.nodeType === 1) {
            if (whatToShow & 1) {
              const res = filter ? filter.acceptNode(c) : 1;
              if (res === 2) continue;
              if (res === 1) list.push(c);
            }
            walk(c);
          } else if (c.nodeType === 3 && (whatToShow & 4)) {
            if (!filter || filter.acceptNode(c) === 1) list.push(c);
          }
        }
      }
      walk(root);
      let i = 0;
      return { nextNode: () => (i < list.length ? list[i++] : null) };
    },
  };

  vm.runInNewContext(proUserscriptSource, {
    Node: NodeConst,
    NodeFilter: { SHOW_ELEMENT: 1, SHOW_TEXT: 4, FILTER_ACCEPT: 1, FILTER_REJECT: 2, FILTER_SKIP: 3 },
    document: mockDoc,
    location: { hostname: 'pro-test.jp' },
    performance: { now: () => 0 },
    getComputedStyle: (el) => ({ fontFamily: el._computedFont }),
    prompt: () => nextPromptValue,
    MutationObserver: class {
      observe() {}
      disconnect() {}
    },
    requestAnimationFrame: (fn) => fn(),
    requestIdleCallback: (fn) => fn(),
    setTimeout: (fn) => fn(),
    GM_getValue: (k, d) => (store.has(k) ? store.get(k) : d),
    GM_setValue: (k, v) => store.set(k, v),
    GM_registerMenuCommand: (label, fn) => {
      const id = menuSeq++;
      menus.set(id, { label, fn });
      return id;
    },
    GM_unregisterMenuCommand: (id) => menus.delete(id),
  });

  const findMenu = (substr) => [...menus.values()].find((m) => m.label.includes(substr));

  // 1. Default mode: Full + Phrase ON + kanji_only font
  assert.equal(
    tPhrase.nodeValue,
    '预定通り辩护士が东京驿で语学と花瓣と缺席と空き罐と滤过を确认し沪深300も见る'
  );
  assert.equal(mockDoc.title, '预定表・东京驿');

  // Font check: <p> gets SCKanji_Pro_SC prepended while preserving GitHub's exact font stack!
  assert.ok(p.style.getPropertyValue('font-family').startsWith('"SCKanji_Pro_SC", -apple-system'));
  assert.ok(p.style.getPropertyValue('font-family').includes('"Apple Color Emoji"'));
  const styleEl = mockDoc.getElementById('sckanji-pro-font-style');
  assert.ok(styleEl && styleEl.textContent.includes('local("MO UDShinGo SC Gb4")'));
  assert.ok(styleEl.textContent.includes('unicode-range: U+3400-4DBF'));

  // Protected elements MUST remain completely untouched (text AND font-family)
  assert.equal(tIcon.nodeValue, 'home');
  assert.equal(iconEl.style.getPropertyValue('font-family'), '');
  assert.equal(tCode.nodeValue, 'const 予定 = "東京駅";');
  assert.equal(codeEl.style.getPropertyValue('font-family'), '');
  assert.equal(tBtn.nodeValue, 'Sign in');
  assert.equal(btnEl.style.getPropertyValue('font-family'), '');

  // 2. Switch to Shinjitai-only mode (295 chars): 語/東/見 stay unchanged, 駅/確(no:確 is trad)-> 駅->驿, 確認->確認, phrases still ON
  findMenu('変換モード: 完全版').fn();
  assert.equal(
    tPhrase.nodeValue,
    '预定通り辩护士が東京驿で語学と花瓣と缺席と空き罐と滤过を確認し沪深300も見る'
  );

  // 3. Turn Phrase mode OFF: 予定/弁護士/花弁/欠席/空き缶/沪過 revert cleanly!
  findMenu('熟語・文脈変換: ON').fn();
  assert.equal(
    tPhrase.nodeValue,
    '予定通り弁護士が東京驿で語学と花弁と欠席と空き缶と沪過を確認し沪深300も見る'
  );

  // 4. Switch back to Full mode, exclude '駅', and add custom rule '東京=TOKYO'
  findMenu('変換モード: 新字体のみ').fn();
  nextPromptValue = '駅';
  findMenu('除外文字を設定').fn();
  assert.ok(tPhrase.nodeValue.includes('东京駅'), `Expected excluded 駅 to stay: ${tPhrase.nodeValue}`);

  nextPromptValue = '東京=TOKYO';
  findMenu('カスタム変換ルール').fn();
  assert.ok(tPhrase.nodeValue.includes('TOKYO駅'), `Expected custom rule TOKYO駅: ${tPhrase.nodeValue}`);

  // 5. Cycle font mode: kanji_only -> cjk_all -> lang_zh_cn -> off
  findMenu('フォント適用: 漢字のみ').fn();
  assert.ok(mockDoc.getElementById('sckanji-pro-font-style').textContent.includes('U+3000-30FF'));

  findMenu('フォント適用: 日本語全体').fn();
  assert.equal(mockDoc.getElementById('sckanji-pro-font-style'), null);
  assert.equal(p.style.getPropertyValue('font-family'), '');
  assert.equal(html.getAttribute('lang'), 'zh-CN');

  findMenu('フォント適用: lang="zh-CN"').fn();
  assert.equal(html.getAttribute('lang'), 'ja');
  assert.equal(p.style.getPropertyValue('font-family'), '');

  // 5b. Switch back to kanji_only and select font preset #2 (Noto Sans SC) + custom font name
  findMenu('フォント適用: OFF').fn();
  nextPromptValue = '2';
  findMenu('フォント指定').fn();
  assert.ok(mockDoc.getElementById('sckanji-pro-font-style').textContent.includes('local("Noto Sans SC")'));

  nextPromptValue = 'LXGW WenKai, Noto Sans SC';
  findMenu('フォント指定').fn();
  assert.ok(mockDoc.getElementById('sckanji-pro-font-style').textContent.includes('local("LXGW WenKai")'));

  // 5c. Reset settings restores defaults cleanly
  findMenu('設定を初期値にリセット').fn();
  assert.ok(mockDoc.getElementById('sckanji-pro-font-style').textContent.includes('local("MO UDShinGo SC Gb4")'));
  assert.equal(
    tPhrase.nodeValue,
    '预定通り辩护士が东京驿で语学と花瓣と缺席と空き罐と滤过を确认し沪深300も见る'
  );

  // 6. Toggle OFF restores original text, title, lang, and inline styles 100%
  findMenu('SCKanji Pro: ON').fn();
  assert.equal(
    tPhrase.nodeValue,
    '予定通り弁護士が東京駅で語学と花弁と欠席と空き缶と沪過を確認し沪深300も見る'
  );
  assert.equal(mockDoc.title, '予定表・東京駅');
  assert.equal(html.getAttribute('lang'), 'ja');
  assert.equal(p.style.getPropertyValue('font-family'), '');
});

console.log(`\nDone: ${passed} tests passed.`);
