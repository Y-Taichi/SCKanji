// ==UserScript==
// @name         SCKanji Pro
// @namespace    https://github.com/Y-Taichi/SCKanji
// @version      __VERSION__
// @description  Pro edition of SCKanji: UI-safe Simplified Chinese local font switcher, Full/Shinjitai modes, Japanese phrase conversion, and custom rules.
// @description:ja SCKanji Pro版：UIを崩さないローカル簡体字フォント切替・完全版/新字体モード切替・熟語文脈変換・カスタムルール/除外文字設定に対応。
// @author       Y-Taichi
// @license      MIT
// @homepageURL  https://github.com/Y-Taichi/SCKanji
// @supportURL   https://github.com/Y-Taichi/SCKanji/issues
// @updateURL    https://raw.githubusercontent.com/Y-Taichi/SCKanji/main/SCKanji-Pro.user.js
// @downloadURL  https://raw.githubusercontent.com/Y-Taichi/SCKanji/main/SCKanji-Pro.user.js
// @match        *://*/*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        GM_unregisterMenuCommand
// @run-at       document-idle
// ==/UserScript==

(function () {
  'use strict';

  // Compact alternating [source, simplified] Unicode code-point pairs generated from data/
  const FULL_MAP_PAIRS = '__FULL_MAP_PAIRS__';
  const SHINJITAI_MAP_PAIRS = '__SHINJITAI_MAP_PAIRS__';
  // High-precision Japanese phrase/context disambiguation pairs sorted longest-first
  const PHRASE_ENTRIES = __PHRASE_ENTRIES__;

  const CJK_RE = /[\u3400-\u9FFF\uF900-\uFAFF\uD840-\uD888]/;
  const CJK_OR_KANA_RE = /[\u3000-\u30FF\u3400-\u9FFF\uF900-\uFAFF\uD840-\uD888]/;

  const FONT_FAMILY_ID = 'SCKanji_Pro_SC';
  const FONT_STYLE_ID = 'sckanji-pro-font-style';

  const FONT_PRESETS = [
    {
      label: 'MO UDShinGo SC Gb4 (+ Noto Sans SC / Microsoft YaHei)',
      stack: 'MO UDShinGo SC Gb4, Noto Sans SC, Microsoft YaHei, PingFang SC',
    },
    {
      label: 'Noto Sans SC',
      stack: 'Noto Sans SC, Source Han Sans SC, Microsoft YaHei, PingFang SC',
    },
    {
      label: 'Source Han Sans SC',
      stack: 'Source Han Sans SC, Noto Sans SC, Microsoft YaHei, PingFang SC',
    },
    {
      label: 'Microsoft YaHei',
      stack: 'Microsoft YaHei, Noto Sans SC, PingFang SC',
    },
    {
      label: 'PingFang SC',
      stack: 'PingFang SC, Hiragino Sans GB, Noto Sans SC, Microsoft YaHei',
    },
  ];

  const FONT_MODES = ['kanji_only', 'cjk_all', 'lang_zh_cn', 'off'];
  const FONT_MODE_LABELS = {
    kanji_only: '漢字のみ',
    cjk_all: '日本語全体（漢字＋かな）',
    lang_zh_cn: 'lang="zh-CN" 優先',
    off: 'OFF',
  };

  const DEFAULT_CONFIG = {
    enabled: true,
    excludedHosts: [],
    conversionMode: 'full', // 'full' (3,991 chars) | 'shinjitai' (295 chars)
    phraseEnabled: true, // Context-aware Japanese phrases (予定→预定, 弁護士→辩护士, 欠席→缺席, etc.)
    fontMode: 'kanji_only', // 'kanji_only' | 'cjk_all' | 'lang_zh_cn' | 'off'
    fontStack: FONT_PRESETS[0].stack,
    excludedChars: '', // Characters to never convert (e.g. "浜芸")
    customRules: '', // Custom rules "src=dst" separated by comma or newline
  };

  const SKIP_TAGS = new Set([
    'SCRIPT',
    'STYLE',
    'NOSCRIPT',
    'TEMPLATE',
    'TEXTAREA',
    'INPUT',
    'SELECT',
    'OPTION',
    'OPTGROUP',
    'CODE',
    'PRE',
    'KBD',
    'SAMP',
    'VAR',
    'MATH',
    'SVG',
    'IFRAME',
    'OBJECT',
    'EMBED',
    'CANVAS',
    'AUDIO',
    'VIDEO',
    'HEAD',
    'TITLE',
  ]);

  const SKIP_SELECTOR = [
    '[contenteditable=""]',
    '[contenteditable="true"]',
    '[contenteditable="plaintext-only"]',
    '[role="textbox"]',
    '[translate="no"]',
    '.notranslate',
    '[data-sckanji-ignore]',
    '.monaco-editor',
    '.CodeMirror',
    '.cm-editor',
    '.ace_editor',
    '.ProseMirror',
    '.tiptap',
    '.ql-editor',
    '[data-lexical-editor="true"]',
    '[data-slate-editor="true"]',
  ].join(',');

  // Extra protection when prepending local SC fonts: never touch icon/code/math elements
  const ICON_CLASS_RE =
    /\b(fa|fas|far|fab|fal|fad|fa-[\w-]+|bi|bi-[\w-]+|ri-[\w-]+|ti-[\w-]+|mdi|mdi-[\w-]+|codicon|octicon|glyphicon|material-icons[\w-]*|material-symbols[\w-]*|iconfont|icon|katex[\w-]*|mjx[\w-]*)\b/i;
  const PROTECTED_FONT_RE =
    /icon|symbol|awesome|codicon|octicon|glyph|icomoon|mono|code|courier|consolas|menlo|fira|jetbrains|katex|math|emoji/i;

  const STORAGE_KEY = 'sckanji_pro_config';
  const FRAME_BUDGET_MS = 12;

  // ==========================================================================
  // Build Character Maps
  // ==========================================================================
  function parsePairs(pairStr) {
    const map = new Map();
    const chars = Array.from(pairStr);
    for (let i = 0; i < chars.length; i += 2) {
      map.set(chars[i], chars[i + 1]);
    }
    return map;
  }

  const fullMap = parsePairs(FULL_MAP_PAIRS);
  const shinjitaiMap = parsePairs(SHINJITAI_MAP_PAIRS);

  // ==========================================================================
  // Config Storage Helpers
  // ==========================================================================
  function getStoredValue(key, defaultValue) {
    try {
      if (typeof GM_getValue === 'function') {
        return GM_getValue(key, defaultValue);
      }
    } catch {
      // Fallback below
    }
    return defaultValue;
  }

  function setStoredValue(key, value) {
    try {
      if (typeof GM_setValue === 'function') {
        GM_setValue(key, value);
      }
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }

  function loadConfig() {
    const saved = getStoredValue(STORAGE_KEY, null);
    if (!saved || typeof saved !== 'object') {
      return { ...DEFAULT_CONFIG, excludedHosts: [] };
    }
    return {
      enabled: typeof saved.enabled === 'boolean' ? saved.enabled : DEFAULT_CONFIG.enabled,
      excludedHosts: Array.isArray(saved.excludedHosts) ? [...saved.excludedHosts] : [],
      conversionMode: saved.conversionMode === 'shinjitai' ? 'shinjitai' : 'full',
      phraseEnabled:
        typeof saved.phraseEnabled === 'boolean' ? saved.phraseEnabled : DEFAULT_CONFIG.phraseEnabled,
      fontMode: FONT_MODES.includes(saved.fontMode) ? saved.fontMode : DEFAULT_CONFIG.fontMode,
      fontStack:
        typeof saved.fontStack === 'string' && saved.fontStack.trim()
          ? saved.fontStack.trim()
          : DEFAULT_CONFIG.fontStack,
      excludedChars: typeof saved.excludedChars === 'string' ? saved.excludedChars : '',
      customRules: typeof saved.customRules === 'string' ? saved.customRules : '',
    };
  }

  let config = loadConfig();

  function saveConfig() {
    setStoredValue(STORAGE_KEY, config);
  }

  const currentHost = (typeof location !== 'undefined' && location.hostname) || '';

  function isHostExcluded(host) {
    return Boolean(host) && config.excludedHosts.includes(host);
  }

  function isActiveOnCurrentPage() {
    return config.enabled && !isHostExcluded(currentHost);
  }

  // ==========================================================================
  // Compiled Conversion Engine (Char Map + Phrases + Custom Rules + Exclusions)
  // ==========================================================================
  let activeBaseMap = fullMap;
  let excludedCharSet = new Set();
  let customSingleMap = new Map();
  let phraseLookup = new Map();
  let phraseRegex = null;
  let hasNonCjkCustomRule = false;

  function escapeRegex(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function parseCustomRules(raw) {
    const entries = [];
    if (!raw || !raw.trim()) return entries;
    const tokens = raw.split(/[\r\n,、;；]+/);
    for (const token of tokens) {
      const trimmed = token.trim();
      if (!trimmed) continue;
      // Support "A=B", "A->B", "A→B"
      const m = trimmed.match(/^(.+?)\s*(?:=|->|→)\s*(.*)$/);
      if (!m) continue;
      const src = m[1].trim();
      const dst = m[2].trim();
      if (src && src !== dst) {
        entries.push([src, dst]);
      }
    }
    return entries;
  }

  function compileConversionEngine() {
    activeBaseMap = config.conversionMode === 'shinjitai' ? shinjitaiMap : fullMap;

    excludedCharSet = new Set();
    for (const ch of config.excludedChars) {
      if (!/\s/.test(ch)) excludedCharSet.add(ch);
    }

    customSingleMap = new Map();
    phraseLookup = new Map();
    hasNonCjkCustomRule = false;

    const multiEntries = [];
    const customEntries = parseCustomRules(config.customRules);
    for (const [src, dst] of customEntries) {
      if (!CJK_RE.test(src)) hasNonCjkCustomRule = true;
      if (Array.from(src).length === 1 && Array.from(dst).length <= 1) {
        customSingleMap.set(src, dst);
      } else {
        multiEntries.push([src, dst]);
      }
    }

    // Add built-in Japanese phrase rules (lower precedence than user custom rules)
    if (config.phraseEnabled) {
      const customSrcSet = new Set(multiEntries.map(([s]) => s));
      for (const [src, dst] of PHRASE_ENTRIES) {
        if (customSrcSet.has(src)) continue;
        // Honor user-excluded characters: skip built-in phrases containing an excluded character
        let blocked = false;
        if (excludedCharSet.size > 0) {
          for (const ch of src) {
            if (excludedCharSet.has(ch)) {
              blocked = true;
              break;
            }
          }
        }
        if (!blocked) {
          multiEntries.push([src, dst]);
        }
      }
    }

    if (multiEntries.length > 0) {
      // Sort longest-first by code-point length for greedy matching
      multiEntries.sort((a, b) => Array.from(b[0]).length - Array.from(a[0]).length);
      for (const [src, dst] of multiEntries) {
        if (!phraseLookup.has(src)) phraseLookup.set(src, dst);
      }
      phraseRegex = new RegExp([...phraseLookup.keys()].map(escapeRegex).join('|'), 'g');
    } else {
      phraseRegex = null;
    }
  }

  compileConversionEngine();

  function convertSingleSegment(segment) {
    if (!segment) return { text: '', changed: false };
    if (!hasNonCjkCustomRule && !CJK_RE.test(segment)) {
      return { text: segment, changed: false };
    }
    let changed = false;
    let out = '';
    for (const ch of segment) {
      if (excludedCharSet.has(ch)) {
        out += ch;
        continue;
      }
      const custom = customSingleMap.get(ch);
      if (custom !== undefined) {
        out += custom;
        if (custom !== ch) changed = true;
        continue;
      }
      const mapped = activeBaseMap.get(ch);
      if (mapped !== undefined && mapped !== ch) {
        out += mapped;
        changed = true;
      } else {
        out += ch;
      }
    }
    return { text: out, changed };
  }

  function convertText(text) {
    if (!text) return null;
    if (!hasNonCjkCustomRule && !CJK_RE.test(text)) return null;

    if (!phraseRegex) {
      const res = convertSingleSegment(text);
      return res.changed ? res.text : null;
    }

    phraseRegex.lastIndex = 0;
    let lastIndex = 0;
    let changed = false;
    let out = '';
    let match;

    while ((match = phraseRegex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        const seg = convertSingleSegment(text.slice(lastIndex, match.index));
        out += seg.text;
        if (seg.changed) changed = true;
      }
      const matched = match[0];
      const replacement = phraseLookup.get(matched);
      if (replacement !== undefined) {
        out += replacement;
        if (replacement !== matched) changed = true;
      } else {
        out += matched;
      }
      lastIndex = match.index + matched.length;
    }

    if (lastIndex === 0) {
      const res = convertSingleSegment(text);
      return res.changed ? res.text : null;
    }

    if (lastIndex < text.length) {
      const seg = convertSingleSegment(text.slice(lastIndex));
      out += seg.text;
      if (seg.changed) changed = true;
    }

    return changed && out !== text ? out : null;
  }

  // ==========================================================================
  // UI-Safe Local Font Engine (Zero Icon/Code Breakage)
  // ==========================================================================
  const originalInlineFontMap = new WeakMap();
  let originalHtmlLang = undefined; // undefined = not touched, null = had no lang attr

  function parseFontNames(stackStr) {
    return stackStr
      .split(',')
      .map((s) => s.trim().replace(/^["']|["']$/g, '').replace(/["'\\\r\n;{}]/g, '').trim())
      .filter(Boolean);
  }

  function buildFontFaceCss(fontNames, mode) {
    if (fontNames.length === 0) return '';
    const unicodeRange =
      mode === 'cjk_all'
        ? 'U+3000-30FF, U+3400-4DBF, U+4E00-9FFF, U+F900-FAFF, U+FF00-FFEF, U+20000-2FA1F'
        : 'U+3400-4DBF, U+4E00-9FFF, U+F900-FAFF, U+20000-2FA1F';

    const regularSrc = fontNames.map((n) => `local("${n}")`).join(', ');
    const boldSrc = fontNames
      .flatMap((n) => [
        `local("${n} Bold")`,
        `local("${n}-Bold")`,
        `local("${n} Medium")`,
        `local("${n}")`,
      ])
      .join(', ');

    return [
      `@font-face {`,
      `  font-family: "${FONT_FAMILY_ID}";`,
      `  src: ${regularSrc};`,
      `  unicode-range: ${unicodeRange};`,
      `  font-weight: 100 599;`,
      `  font-style: normal;`,
      `}`,
      `@font-face {`,
      `  font-family: "${FONT_FAMILY_ID}";`,
      `  src: ${boldSrc};`,
      `  unicode-range: ${unicodeRange};`,
      `  font-weight: 600 900;`,
      `  font-style: normal;`,
      `}`,
    ].join('\n');
  }

  function installFontEnvironment() {
    if (typeof document === 'undefined') return;
    uninstallFontEnvironment();

    if (config.fontMode === 'off') return;

    if (config.fontMode === 'lang_zh_cn') {
      const html = document.documentElement;
      if (html) {
        originalHtmlLang = html.getAttribute('lang');
        html.setAttribute('lang', 'zh-CN');
      }
      return;
    }

    const fontNames = parseFontNames(config.fontStack);
    const css = buildFontFaceCss(fontNames, config.fontMode);
    if (!css) return;

    const style = document.createElement('style');
    style.id = FONT_STYLE_ID;
    style.textContent = css;
    (document.head || document.documentElement).appendChild(style);
  }

  function uninstallFontEnvironment() {
    if (typeof document === 'undefined') return;

    const existingStyle = document.getElementById(FONT_STYLE_ID);
    if (existingStyle && existingStyle.parentNode) {
      existingStyle.parentNode.removeChild(existingStyle);
    }

    if (originalHtmlLang !== undefined && document.documentElement) {
      if (originalHtmlLang === null) {
        document.documentElement.removeAttribute('lang');
      } else {
        document.documentElement.setAttribute('lang', originalHtmlLang);
      }
      originalHtmlLang = undefined;
    }

    if (document.body) {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT);
      let el = document.body;
      while (el) {
        const saved = originalInlineFontMap.get(el);
        if (saved !== undefined) {
          if (saved.value) {
            el.style.setProperty('font-family', saved.value, saved.priority);
          } else {
            el.style.removeProperty('font-family');
          }
          originalInlineFontMap.delete(el);
        }
        el = walker.nextNode();
      }
    }
  }

  function isProtectedFontElement(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return true;
    const tag = el.tagName ? el.tagName.toUpperCase() : '';
    if (SKIP_TAGS.has(tag)) return true;
    const cls = typeof el.className === 'string' ? el.className : '';
    if (cls && ICON_CLASS_RE.test(cls)) return true;
    return false;
  }

  function applySafeElementFont(el, textSample) {
    if (config.fontMode !== 'kanji_only' && config.fontMode !== 'cjk_all') return;
    if (!el || originalInlineFontMap.has(el)) return;
    if (isProtectedFontElement(el)) return;

    // Only touch elements that actually contain Hanzi (or CJK/Kana in cjk_all mode)
    const triggerRe = config.fontMode === 'cjk_all' ? CJK_OR_KANA_RE : CJK_RE;
    if (!triggerRe.test(textSample)) return;

    if (typeof getComputedStyle !== 'function' || !el.style) return;

    let computedFont = '';
    try {
      computedFont = getComputedStyle(el).fontFamily || '';
    } catch {
      return;
    }

    if (!computedFont || computedFont.includes(FONT_FAMILY_ID)) return;
    // Double protection: check the PRIMARY font family (not trailing emoji/symbol fallbacks used by GitHub/Tailwind!)
    const primaryFont = computedFont.split(',')[0] || '';
    if (PROTECTED_FONT_RE.test(primaryFont)) return;

    originalInlineFontMap.set(el, {
      value: el.style.getPropertyValue('font-family'),
      priority: el.style.getPropertyPriority('font-family'),
    });

    // Prepend SCKanji_Pro_SC while strictly preserving the element's exact original font stack!
    el.style.setProperty('font-family', `"${FONT_FAMILY_ID}", ${computedFont}`, 'important');
  }

  // ==========================================================================
  // Element & Node Skip Checks (Shared by TreeWalker and MutationObserver)
  // ==========================================================================
  function shouldSkipElement(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return true;
    const tag = el.tagName ? el.tagName.toUpperCase() : '';
    if (SKIP_TAGS.has(tag)) return true;
    if (el.isContentEditable) return true;
    if (typeof el.closest === 'function' && el.closest(SKIP_SELECTOR)) return true;
    return false;
  }

  function shouldSkipTextNode(textNode) {
    if (!textNode || textNode.nodeType !== Node.TEXT_NODE) return true;
    let el = textNode.parentElement;
    if (!el) return true;
    if (shouldSkipElement(el)) return true;
    while (el) {
      const tag = el.tagName ? el.tagName.toUpperCase() : '';
      if (SKIP_TAGS.has(tag) || el.isContentEditable) return true;
      el = el.parentElement;
    }
    return false;
  }

  // ==========================================================================
  // DOM Processing & Restoration
  // ==========================================================================
  const originalTextMap = new WeakMap();
  const convertedTextMap = new WeakMap();

  let originalTitle = null;
  let convertedTitle = null;
  let observer = null;
  let titleObserver = null;
  let isActive = false;

  const pendingRoots = new Set();
  const pendingWalkers = [];
  const pendingTextNodes = new Set();
  let flushScheduled = false;

  function processTextNode(node) {
    if (!isActive || !node || !node.isConnected) return;
    if (shouldSkipTextNode(node)) return;

    const current = node.nodeValue;
    if (!current) return;

    // Apply UI-safe local SC font to parent element if it contains CJK text (even for identical Kanji like 学・国)
    applySafeElementFont(node.parentElement, current);

    // Ignore our own text write
    if (convertedTextMap.get(node) === current) return;

    const converted = convertText(current);
    if (converted === null || converted === current) {
      originalTextMap.delete(node);
      convertedTextMap.delete(node);
      return;
    }

    originalTextMap.set(node, current);
    convertedTextMap.set(node, converted);
    node.nodeValue = converted;
  }

  function convertTitle() {
    if (!isActive || typeof document === 'undefined') return;
    const current = document.title;
    if (!current || current === convertedTitle) return;
    const converted = convertText(current);
    if (converted !== null && converted !== current) {
      originalTitle = current;
      convertedTitle = converted;
      document.title = converted;
    } else {
      originalTitle = null;
      convertedTitle = null;
    }
  }

  function restoreTitle() {
    if (typeof document === 'undefined') return;
    if (originalTitle !== null && document.title === convertedTitle) {
      document.title = originalTitle;
    }
    originalTitle = null;
    convertedTitle = null;
  }

  function createSafeTextWalker(root) {
    return document.createTreeWalker(
      root,
      NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
      {
        acceptNode(node) {
          if (node.nodeType === Node.ELEMENT_NODE) {
            return shouldSkipElement(node)
              ? NodeFilter.FILTER_REJECT
              : NodeFilter.FILTER_SKIP;
          }
          return NodeFilter.FILTER_ACCEPT;
        },
      }
    );
  }

  function processWalkerChunk(walker, budgetStart) {
    let node;
    let count = 0;
    while ((node = walker.nextNode())) {
      processTextNode(node);
      count++;
      if (budgetStart && count % 64 === 0 && performance.now() - budgetStart > FRAME_BUDGET_MS) {
        return false;
      }
    }
    return true;
  }

  function restoreSubtree(root) {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const orig = originalTextMap.get(node);
      if (orig !== undefined && node.nodeValue === convertedTextMap.get(node)) {
        node.nodeValue = orig;
      }
      originalTextMap.delete(node);
      convertedTextMap.delete(node);
    }
  }

  function scheduleFlush() {
    if (flushScheduled || !isActive) return;
    flushScheduled = true;
    const raf =
      typeof requestAnimationFrame === 'function'
        ? requestAnimationFrame
        : (fn) => setTimeout(fn, 16);
    raf(flushQueue);
  }

  function flushQueue() {
    flushScheduled = false;
    if (!isActive) {
      pendingRoots.clear();
      pendingWalkers.length = 0;
      pendingTextNodes.clear();
      return;
    }

    const start = typeof performance !== 'undefined' ? performance.now() : 0;

    for (const textNode of pendingTextNodes) {
      pendingTextNodes.delete(textNode);
      processTextNode(textNode);
      if (start && performance.now() - start > FRAME_BUDGET_MS) {
        scheduleFlush();
        return;
      }
    }

    for (const root of pendingRoots) {
      pendingRoots.delete(root);
      if (!root.isConnected || shouldSkipElement(root)) continue;
      pendingWalkers.push(createSafeTextWalker(root));
    }

    while (pendingWalkers.length > 0) {
      const walker = pendingWalkers[0];
      const completed = processWalkerChunk(walker, start);
      if (!completed) {
        scheduleFlush();
        return;
      }
      pendingWalkers.shift();
      if (start && performance.now() - start > FRAME_BUDGET_MS && pendingWalkers.length > 0) {
        scheduleFlush();
        return;
      }
    }
  }

  function startObserving() {
    if (!document.body) return;
    if (!observer) {
      observer = new MutationObserver((mutations) => {
        if (!isActive) return;
        for (const m of mutations) {
          if (m.type === 'characterData') {
            if (m.target.nodeType === Node.TEXT_NODE) {
              if (convertedTextMap.get(m.target) !== m.target.nodeValue) {
                pendingTextNodes.add(m.target);
              }
            }
          } else if (m.type === 'childList') {
            for (const added of m.addedNodes) {
              if (added.nodeType === Node.ELEMENT_NODE) {
                if (!shouldSkipElement(added)) {
                  pendingRoots.add(added);
                }
              } else if (added.nodeType === Node.TEXT_NODE) {
                pendingTextNodes.add(added);
              }
            }
          }
        }
        if (pendingRoots.size > 0 || pendingTextNodes.size > 0) {
          scheduleFlush();
        }
      });
    }
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    const titleEl = document.querySelector('title');
    if (titleEl) {
      if (!titleObserver) {
        titleObserver = new MutationObserver(() => {
          if (isActive) convertTitle();
        });
      }
      titleObserver.observe(titleEl, { childList: true, characterData: true, subtree: true });
    }
  }

  function stopObserving() {
    if (observer) observer.disconnect();
    if (titleObserver) titleObserver.disconnect();
    pendingRoots.clear();
    pendingWalkers.length = 0;
    pendingTextNodes.clear();
  }

  function activate() {
    if (isActive) return;
    isActive = true;
    installFontEnvironment();
    convertTitle();
    if (document.body) {
      pendingRoots.add(document.body);
      scheduleFlush();
      startObserving();
    }
  }

  function deactivate() {
    if (!isActive) return;
    isActive = false;
    stopObserving();
    restoreTitle();
    if (document.body) {
      restoreSubtree(document.body);
    }
    uninstallFontEnvironment();
  }

  function reapply() {
    const wasActive = isActive;
    if (wasActive) deactivate();
    compileConversionEngine();
    if (isActiveOnCurrentPage()) activate();
    refreshMenu();
  }

  // ==========================================================================
  // Tampermonkey / Violentmonkey Pro Menu Commands
  // ==========================================================================
  const registeredMenuIds = [];

  function registerMenu(label, handler) {
    const id = GM_registerMenuCommand(label, handler);
    if (id !== undefined) registeredMenuIds.push(id);
  }

  function refreshMenu() {
    if (typeof GM_registerMenuCommand !== 'function') return;

    if (typeof GM_unregisterMenuCommand === 'function') {
      while (registeredMenuIds.length > 0) {
        try {
          GM_unregisterMenuCommand(registeredMenuIds.pop());
        } catch {
          // Ignore managers that do not support unregister
        }
      }
    }

    registerMenu(
      config.enabled ? 'SCKanji Pro: ON（クリックでOFF）' : 'SCKanji Pro: OFF（クリックでON）',
      () => {
        config.enabled = !config.enabled;
        saveConfig();
        reapply();
      }
    );

    if (currentHost) {
      const excluded = isHostExcluded(currentHost);
      registerMenu(
        excluded
          ? `このサイトの除外を解除 (${currentHost})`
          : `このサイトを除外する (${currentHost})`,
        () => {
          const idx = config.excludedHosts.indexOf(currentHost);
          if (idx === -1) config.excludedHosts.push(currentHost);
          else config.excludedHosts.splice(idx, 1);
          saveConfig();
          reapply();
        }
      );
    }

    const modeLabel = config.conversionMode === 'full' ? '完全版 (3,991字)' : '新字体のみ (295字)';
    registerMenu(`変換モード: ${modeLabel}`, () => {
      config.conversionMode = config.conversionMode === 'full' ? 'shinjitai' : 'full';
      saveConfig();
      reapply();
    });

    registerMenu(
      `熟語・文脈変換: ${config.phraseEnabled ? 'ON' : 'OFF'}`,
      () => {
        config.phraseEnabled = !config.phraseEnabled;
        saveConfig();
        reapply();
      }
    );

    registerMenu(`フォント適用: ${FONT_MODE_LABELS[config.fontMode]}`, () => {
      const idx = FONT_MODES.indexOf(config.fontMode);
      config.fontMode = FONT_MODES[(idx + 1) % FONT_MODES.length];
      saveConfig();
      reapply();
    });

    const primaryFont = parseFontNames(config.fontStack)[0] || '未設定';
    registerMenu(`フォント指定 (現在: ${primaryFont})`, () => {
      if (typeof prompt !== 'function') return;
      const presetHelp = FONT_PRESETS.map((p, i) => `${i + 1}: ${p.label}`).join('\n');
      const input = prompt(
        `使用するローカル簡体字フォント名（カンマ区切りで優先順指定可）またはプリセット番号を入力してください：\n\n${presetHelp}`,
        config.fontStack
      );
      if (input === null) return;
      const trimmed = input.trim();
      if (!trimmed) return;
      const num = Number(trimmed);
      if (Number.isInteger(num) && num >= 1 && num <= FONT_PRESETS.length) {
        config.fontStack = FONT_PRESETS[num - 1].stack;
      } else {
        config.fontStack = trimmed;
      }
      saveConfig();
      reapply();
    });

    const exclCount = excludedCharSet.size;
    registerMenu(`除外文字を設定 (現在: ${exclCount}文字)`, () => {
      if (typeof prompt !== 'function') return;
      const input = prompt(
        '変換しない漢字をそのまま並べて入力してください（例: 浜芸 / 空欄で解除）：',
        config.excludedChars
      );
      if (input === null) return;
      config.excludedChars = input.replace(/\s+/g, '');
      saveConfig();
      reapply();
    });

    const customCount = parseCustomRules(config.customRules).length;
    registerMenu(`カスタム変換ルール (現在: ${customCount}件)`, () => {
      if (typeof prompt !== 'function') return;
      const input = prompt(
        'カスタム変換ルールを「原=変換後」の形式でカンマ区切り入力してください（例: 予定=预定, 桜=樱 / 空欄で解除）：',
        config.customRules
      );
      if (input === null) return;
      config.customRules = input.trim();
      saveConfig();
      reapply();
    });

    registerMenu('設定を初期値にリセット', () => {
      config = { ...DEFAULT_CONFIG, excludedHosts: [] };
      saveConfig();
      reapply();
    });
  }

  // ==========================================================================
  // Hydration-Safe Initialization
  // ==========================================================================
  function init() {
    refreshMenu();
    if (!isActiveOnCurrentPage()) return;

    const start = () => {
      if (isActiveOnCurrentPage()) activate();
    };
    if (typeof requestIdleCallback === 'function') {
      requestIdleCallback(start, { timeout: 300 });
    } else {
      setTimeout(start, 150);
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init, { once: true });
    } else {
      init();
    }
  }
})();
