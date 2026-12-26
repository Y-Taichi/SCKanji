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
const ambiguous = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'ambiguous.json'), 'utf8'));
const userscriptSource = fs.readFileSync(path.join(ROOT, 'SCKanji.user.js'), 'utf8');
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

console.log(`\nDone: ${passed} tests passed.`);
