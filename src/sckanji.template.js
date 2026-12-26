// ==UserScript==
// @name         SCKanji
// @namespace    https://github.com/Y-Taichi/SCKanji
// @version      __VERSION__
// @description  Convert Japanese Kanji (Shinjitai & Kyūjitai/Traditional) to Simplified Chinese on web pages without breaking page UI.
// @description:ja Webページ上の日本語漢字（新字体・旧字体・繁体字）をUIを崩さずに中国語簡体字へリアルタイム変換します。
// @author       Y-Taichi
// @license      MIT
// @homepageURL  https://github.com/Y-Taichi/SCKanji
// @supportURL   https://github.com/Y-Taichi/SCKanji/issues
// @updateURL    https://raw.githubusercontent.com/Y-Taichi/SCKanji/main/SCKanji.user.js
// @downloadURL  https://raw.githubusercontent.com/Y-Taichi/SCKanji/main/SCKanji.user.js
// @match        *://*/*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        GM_unregisterMenuCommand
// @run-at       document-idle
// ==/UserScript==

(function () {
  'use strict';

  // Compact alternating [source, simplified] Unicode code-point pairs generated from data/ja-to-sc.json
  const MAP_PAIRS = '__MAP_PAIRS__';

  // Fast pre-check covering CJK Unified Ideographs, Extension A, Compatibility Ideographs, and Extension B-G surrogate lead units
  const CJK_RE = /[\u3400-\u9FFF\uF900-\uFAFF\uD840-\uD888]/;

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

  const STORAGE_ENABLED_KEY = 'sckanji_enabled';
  const STORAGE_EXCLUDED_KEY = 'sckanji_excluded_hosts';
  const FRAME_BUDGET_MS = 12;

  // Build Map once using code-point iteration (surrogate-pair safe)
  const kanjiMap = new Map();
  {
    const chars = Array.from(MAP_PAIRS);
    for (let i = 0; i < chars.length; i += 2) {
      kanjiMap.set(chars[i], chars[i + 1]);
    }
  }

  /**
   * Convert a string using the 1:1 Unicode code-point mapping table.
   * Returns null if no character changed (avoids redundant DOM writes).
   */
  function convertText(text) {
    if (!text || !CJK_RE.test(text)) return null;

    let changed = false;
    let out = '';
    for (const ch of text) {
      const mapped = kanjiMap.get(ch);
      if (mapped !== undefined && mapped !== ch) {
        out += mapped;
        changed = true;
      } else {
        out += ch;
      }
    }
    return changed ? out : null;
  }

  // Safe GM storage wrappers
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

  const currentHost = (typeof location !== 'undefined' && location.hostname) || '';

  function getExcludedHosts() {
    const raw = getStoredValue(STORAGE_EXCLUDED_KEY, []);
    return Array.isArray(raw) ? raw : [];
  }

  function isHostExcluded(host) {
    if (!host) return false;
    return getExcludedHosts().includes(host);
  }

  function isGloballyEnabled() {
    return Boolean(getStoredValue(STORAGE_ENABLED_KEY, true));
  }

  function isActiveOnCurrentPage() {
    return isGloballyEnabled() && !isHostExcluded(currentHost);
  }

  // Element & node skip checks (used by BOTH TreeWalker and MutationObserver)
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
    // Walk ancestors for non-HTML / SVG / skipped tags not matched by SKIP_SELECTOR
    while (el) {
      const tag = el.tagName ? el.tagName.toUpperCase() : '';
      if (SKIP_TAGS.has(tag) || el.isContentEditable) return true;
      el = el.parentElement;
    }
    return false;
  }

  // Track original & converted values per Text node (WeakMap prevents memory leaks)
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

    // Ignore our own write
    if (convertedTextMap.get(node) === current) return;

    const converted = convertText(current);
    if (converted === null || converted === current) {
      // Text changed externally to something not needing conversion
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
        return false; // Paused mid-walk; resume next frame from exact position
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

    // 1. Process individual text node mutations first
    for (const textNode of pendingTextNodes) {
      pendingTextNodes.delete(textNode);
      processTextNode(textNode);
      if (start && performance.now() - start > FRAME_BUDGET_MS) {
        scheduleFlush();
        return;
      }
    }

    // 2. Promote newly queued element roots into resumable TreeWalkers
    for (const root of pendingRoots) {
      pendingRoots.delete(root);
      if (!root.isConnected || shouldSkipElement(root)) continue;
      pendingWalkers.push(createSafeTextWalker(root));
    }

    // 3. Resume active TreeWalkers with strict frame budget (guaranteed O(N) progress)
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
  }

  // ==========================================================================
  // Simple Tampermonkey / Violentmonkey Menu Commands
  // ==========================================================================
  const registeredMenuIds = [];

  function refreshMenu() {
    if (typeof GM_registerMenuCommand !== 'function') return;

    if (typeof GM_unregisterMenuCommand === 'function') {
      while (registeredMenuIds.length > 0) {
        try {
          GM_unregisterMenuCommand(registeredMenuIds.pop());
        } catch {
          // Ignore managers that return non-unregisterable handles
        }
      }
    }

    const enabled = isGloballyEnabled();
    const excluded = isHostExcluded(currentHost);

    const id1 = GM_registerMenuCommand(
      enabled ? 'SCKanji: ON（クリックでOFF）' : 'SCKanji: OFF（クリックでON）',
      () => {
        const next = !isGloballyEnabled();
        setStoredValue(STORAGE_ENABLED_KEY, next);
        if (isActiveOnCurrentPage()) activate();
        else deactivate();
        refreshMenu();
      }
    );
    if (id1 !== undefined) registeredMenuIds.push(id1);

    if (currentHost) {
      const id2 = GM_registerMenuCommand(
        excluded
          ? `このサイトの除外を解除 (${currentHost})`
          : `このサイトを除外する (${currentHost})`,
        () => {
          const list = getExcludedHosts();
          const idx = list.indexOf(currentHost);
          if (idx === -1) list.push(currentHost);
          else list.splice(idx, 1);
          setStoredValue(STORAGE_EXCLUDED_KEY, list);
          if (isActiveOnCurrentPage()) activate();
          else deactivate();
          refreshMenu();
        }
      );
      if (id2 !== undefined) registeredMenuIds.push(id2);
    }
  }

  // ==========================================================================
  // Hydration-Safe Initialization
  // ==========================================================================
  function init() {
    refreshMenu();
    if (!isActiveOnCurrentPage()) return;

    // Defer slightly after document-idle so SPA frameworks finish hydration cleanly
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
