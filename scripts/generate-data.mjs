#!/usr/bin/env node
/**
 * SCKanji Dataset Generator
 *
 * Generates verified Japanese Shinjitai / Kyūjitai / Traditional Chinese -> Simplified Chinese
 * conversion tables in JSON, CSV, TSV, and Markdown formats from authoritative Unicode Unihan
 * and OpenCC source files.
 *
 * Usage:
 *   node scripts/generate-data.mjs [--sources <dir>]
 *
 * Required files inside <sources>:
 *   - JPShinjitaiCharacters.txt   (OpenCC)
 *   - TSCharacters.txt            (OpenCC)
 *   - unihan/Unihan_Variants.txt
 *   - unihan/Unihan_OtherMappings.txt
 *   - unihan/Unihan_IRGSources.txt
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function getSourcesDir() {
  const idx = process.argv.indexOf('--sources');
  if (idx !== -1 && process.argv[idx + 1]) {
    return path.resolve(process.argv[idx + 1]);
  }
  return path.join(ROOT, 'sources');
}

const SRC = getSourcesDir();

const parseCp = (s) => String.fromCodePoint(parseInt(s.replace(/^U\+/, ''), 16));
const toCp = (ch) => 'U+' + ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0');
const parseCpList = (val) => (val ? val.split(/\s+/).map((s) => parseCp(s.split('<')[0])) : []);

function parseUnihan(file) {
  const fullPath = path.join(SRC, 'unihan', file);
  const map = new Map();
  const text = fs.readFileSync(fullPath, 'utf8');
  for (const line of text.split(/\r?\n/)) {
    if (!line || line.startsWith('#')) continue;
    const [cp, field, val] = line.split('\t');
    if (!cp || !field || val === undefined) continue;
    const ch = parseCp(cp);
    if (!map.has(field)) map.set(field, new Map());
    map.get(field).set(ch, val);
  }
  return map;
}

function parseOpenCC(file) {
  const fullPath = path.join(SRC, file);
  const map = new Map();
  const text = fs.readFileSync(fullPath, 'utf8');
  for (const line of text.split(/\r?\n/)) {
    if (!line || line.startsWith('#')) continue;
    const [k, v] = line.split('\t');
    if (!k || !v) continue;
    map.set(k, v.trim().split(/\s+/));
  }
  return map;
}

function csvEscape(v) {
  const s = String(v ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function sortByCodePoint(entries) {
  return [...entries].sort((a, b) => a[0].codePointAt(0) - b[0].codePointAt(0));
}

// ============================================================================
// 1. Load Authoritative Sources
// ============================================================================
const variants = parseUnihan('Unihan_Variants.txt');
const other = parseUnihan('Unihan_OtherMappings.txt');
const irg = parseUnihan('Unihan_IRGSources.txt');

const kTGH = other.get('kTGH'); // Table of General Standard Chinese Characters (2013, 8,105 chars)
const kJoyo = other.get('kJoyoKanji'); // Japanese Jōyō Kanji (2010)
const kJinmeiyo = other.get('kJinmeiyoKanji'); // Japanese Jinmeiyō Kanji
const kJis0 = other.get('kJis0'); // JIS X 0208
const kJIS0213 = other.get('kJIS0213'); // JIS X 0213
const kJpOld = variants.get('kJapaneseOldVariant');
const kCompat = irg.get('kCompatibilityVariant');

const openccJP = parseOpenCC('JPShinjitaiCharacters.txt');
const openccTS = parseOpenCC('TSCharacters.txt');

function getJpStandard(ch) {
  if (kJoyo.has(ch)) return 'joyo';
  if (kJinmeiyo.has(ch)) return 'jinmeiyo';
  if (kJis0.has(ch)) {
    const row = parseInt(kJis0.get(ch).slice(0, 2), 10);
    return row <= 47 ? 'jis_level1' : 'jis_level2';
  }
  if (kJIS0213.has(ch)) return 'jis0213';
  return 'other';
}

// ============================================================================
// 2. Curated Linguistic Rules (Audited against Unicode Unihan & TGH 2013)
// ============================================================================

/**
 * Ambiguous / TGH-colliding Japanese Shinjitai characters.
 * Characters with `mapped: null` are intentionally left unchanged in 1:1 conversion
 * to prevent corrupting valid Chinese SC text or mis-converting 1-to-many mergers.
 */
const AMBIGUOUS_SHINJITAI = [
  {
    shinjitai: '弁',
    kyujitai: ['辨', '辯', '瓣', '弁'],
    sc_candidates: ['辨', '辩', '瓣', '弁'],
    mapped: null,
    reason: '日本の新字体「弁」は「辨（辨别）」「辯（辩护/辩论）」「瓣（花瓣/安全瓣）」「弁」の4字を統合しており、文脈なしで単一の簡体字へ一意変換できないため無変換。',
  },
  {
    shinjitai: '予',
    kyujitai: ['豫', '預', '予'],
    sc_candidates: ['预', '豫', '予'],
    mapped: null,
    reason: '簡体字（通用規範漢字表 #184）でも「予（给予・予以）」が高頻度で使用されるため、単文字置換すると中国語テキストを破壊する。日本語では「予定→预定」「猶予→犹豫」と複数に対応するため無変換。',
  },
  {
    shinjitai: '欠',
    kyujitai: ['缺', '欠'],
    sc_candidates: ['缺', '欠'],
    mapped: null,
    reason: '簡体字（通用規範漢字表 #153）で「欠（欠缺・欠款・哈欠）」が基本字として使用されており、単文字置換すると「欠缺→缺缺」等の誤変換が起きるため無変換。',
  },
  {
    shinjitai: '缶',
    kyujitai: ['罐', '缶'],
    sc_candidates: ['罐', '缶'],
    mapped: null,
    reason: '「缶」自体が通用規範漢字表 (#3598) に独立字として存在し、「罐」との1対多関係にあるため単文字では無変換。',
  },
  {
    shinjitai: '沪',
    kyujitai: ['濾'],
    sc_candidates: ['滤', '沪'],
    mapped: null,
    reason: '日本の表外略字では「濾」の略字（沪過）として使われることがあるが、簡体字（通用規範漢字表 #869）では「滬（上海の略称：沪深・京沪）」の正式な簡体字であり衝突するため無変換。',
  },
  {
    shinjitai: '麹',
    kyujitai: ['麴'],
    sc_candidates: ['麹', '曲'],
    mapped: null,
    reason: '「麹」は2013年通用規範漢字表 (#7748) で正式な規範簡体字として収録されており、そのまま簡体字として通用するため無変換（旧字体「麴」は「曲」へ変換）。',
  },
  {
    shinjitai: '芸',
    kyujitai: ['藝'],
    sc_candidates: ['艺', '芸'],
    mapped: '艺',
    reason: '通用規範漢字表 (#3661) に別字「芸（yún、ヘンルーダ）」が存在するが、日本語テキストではほぼ100%「藝（芸術・芸能・園芸）」の新字体として使われるため「艺」へ変換。',
  },
  {
    shinjitai: '浜',
    kyujitai: ['濱'],
    sc_candidates: ['滨', '浜'],
    mapped: '滨',
    reason: '通用規範漢字表 (#4655) に呉方言字「浜（bāng、小川）」が存在するが、日本語テキストではほぼ100%「濱（横浜・浜松・海浜）」の新字体として使われるため「滨」へ変換。',
  },
];

const AMBIGUOUS_BY_CHAR = new Map(AMBIGUOUS_SHINJITAI.map((x) => [x.shinjitai, x]));

/**
 * Japanese Kokuji & JP-distinct Jōyō Kanji not in TGH 2013 that intentionally remain unchanged.
 */
const JOYO_UNCHANGED_NOTES = [
  { kanji: '働', category: 'kokuji', reason: '国字（対応する簡体字なし）' },
  { kanji: '畑', category: 'kokuji', reason: '国字（対応する簡体字なし）' },
  { kanji: '枠', category: 'kokuji', reason: '国字（旧スクリプトで誤って「框」へ置換されていたが別字のため無変換）' },
  { kanji: '峠', category: 'kokuji', reason: '国字（対応する簡体字なし）' },
  { kanji: '込', category: 'kokuji', reason: '国字（対応する簡体字なし）' },
  { kanji: '匂', category: 'kokuji', reason: '国字（対応する簡体字なし）' },
  { kanji: '栃', category: 'kokuji', reason: '国字（対応する簡体字なし）' },
  { kanji: '丼', category: 'jp_specific', reason: '日本独自用法の漢字（対応する簡体字なし）' },
  { kanji: '扱', category: 'jp_specific', reason: '日本独自用法の漢字（対応する簡体字なし）' },
  { kanji: '咲', category: 'jp_specific', reason: '日本語では「花が咲く」を意味する独立用法（笑へ置換不可）' },
  { kanji: '堀', category: 'jp_specific', reason: '日本語の固有語・地名・人名で使われる独立字（窟へ置換不可）' },
  { kanji: '塀', category: 'jp_specific', reason: '日本独自字形（対応する簡体字なし）' },
  { kanji: '捗', category: 'jp_specific', reason: '日本独自用法の漢字（対応する簡体字なし）' },
  { kanji: '雰', category: 'jp_distinct', reason: '中国語「氛围」は「氛」を用いるが、「雰」は独立した別字のため無変換' },
];

/**
 * Entries in OpenCC JPShinjitaiCharacters.txt that are archaic/old/vulgar forms rather than
 * modern Japanese Shinjitai. They still belong in ja-to-sc (Kyūjitai/Variant -> SC),
 * but are excluded from shinjitai-to-sc to keep the Shinjitai table strictly accurate.
 */
const NON_SHINJITAI_IN_OPENCC_JP = new Set(['䀋', '畵', '舖', '鬪', '塡', '凜', '曁', '鼈', '煙', '連']);

/**
 * Japanese Shinjitai / Extended Shinjitai / Jōyō & Jinmeiyō JP glyph variants
 * missing from or requiring disambiguation over OpenCC JPShinjitaiCharacters.txt.
 * Every target SC character is strictly verified to be in official TGH 2013 (kTGH).
 */
const EXTRA_SHINJITAI_ENTRIES = [
  // Missing Jōyō Shinjitai & disambiguations
  { shinjitai: '鉱', sc: '矿', kyujitai: '鑛', type: 'simplified_diff', notes: '常用漢字新字体（旧字体：鑛/礦）' },
  { shinjitai: '娯', sc: '娱', kyujitai: '娛', type: 'simplified_diff', notes: '常用漢字新字体（呉/吳/吴の字形差）' },
  { shinjitai: '隷', sc: '隶', kyujitai: '隸', type: 'simplified_diff', notes: '常用漢字新字体' },
  { shinjitai: '頬', sc: '颊', kyujitai: '頰', type: 'simplified_diff', notes: '常用漢字新字体（2010年追加）' },
  { shinjitai: '駄', sc: '驮', kyujitai: '馱', type: 'simplified_diff', notes: '常用漢字新字体' },
  { shinjitai: '𠮟', sc: '叱', kyujitai: '叱', type: 'jp_variant_to_sc', notes: '2010年常用漢字表の標準字形（U+20B9F）→規範簡体字「叱」' },
  // Jōyō JP standard glyph variants whose canonical Chinese SC (第一批异体字整理表 / 通用规范汉字表) differs
  { shinjitai: '窓', sc: '窗', kyujitai: '窗', type: 'jp_variant_to_sc', notes: '日本常用漢字字体→中国規範字「窗」' },
  { shinjitai: '喩', sc: '喻', kyujitai: '喻', type: 'jp_variant_to_sc', notes: '日本常用漢字字体→中国規範字「喻」' },
  { shinjitai: '妬', sc: '妒', kyujitai: '妒', type: 'jp_variant_to_sc', notes: '日本常用漢字字体→中国規範字「妒」' },
  { shinjitai: '疎', sc: '疏', kyujitai: '疏', type: 'jp_variant_to_sc', notes: '日本常用漢字字体→中国規範字「疏」' },
  { shinjitai: '倣', sc: '仿', kyujitai: '倣', type: 'jp_variant_to_sc', notes: '日本常用漢字→中国規範字「仿」（第一批異体字整理表）' },
  { shinjitai: '砲', sc: '炮', kyujitai: '砲', type: 'jp_variant_to_sc', notes: '日本常用漢字→中国規範字「炮」（第一批異体字整理表）' },
  { shinjitai: '搾', sc: '榨', kyujitai: '榨', type: 'jp_variant_to_sc', notes: '日本常用漢字→中国規範字「榨」' },
  { shinjitai: '瑠', sc: '琉', kyujitai: '琉', type: 'jp_variant_to_sc', notes: '日本常用漢字→中国規範字「琉」（瑠璃→琉璃）' },
  { shinjitai: '脇', sc: '胁', kyujitai: '脅', type: 'jp_variant_to_sc', notes: '日本常用漢字→中国規範字「胁」' },
  { shinjitai: '碁', sc: '棋', kyujitai: '棋', type: 'jp_variant_to_sc', notes: '日本常用漢字→中国規範字「棋」（囲碁→围棋）' },
  { shinjitai: '菓', sc: '果', kyujitai: '果', type: 'jp_variant_to_sc', notes: '日本常用漢字→中国規範字「果」（第一批異体字整理表）' },
  // Jinmeiyō / Hyōgai / JIS X 0208 Extended Shinjitai (拡張新字体・簡易慣用字体)
  { shinjitai: '楕', sc: '椭', kyujitai: '橢', type: 'simplified_diff', notes: '人名用漢字新字体（楕円→椭圆）' },
  { shinjitai: '讃', sc: '赞', kyujitai: '讚', type: 'jp_variant_to_sc', notes: '表外漢字簡易慣用字体・人名用漢字（絶讃→绝赞）' },
  { shinjitai: '砿', sc: '矿', kyujitai: '礦', type: 'simplified_diff', notes: '表外漢字簡易慣用字体（礦→矿）' },
  { shinjitai: '涜', sc: '渎', kyujitai: '瀆', type: 'simplified_diff', notes: '表外漢字簡易慣用字体（冒涜→冒渎）' },
  { shinjitai: '侭', sc: '尽', kyujitai: '儘', type: 'simplified_diff', notes: 'JIS拡張新字体（儘→尽）' },
  { shinjitai: '壷', sc: '壶', kyujitai: '壺', type: 'simplified_diff', notes: 'JIS拡張新字体（壺→壶）' },
  { shinjitai: '欝', sc: '郁', kyujitai: '鬱', type: 'jp_variant_to_sc', notes: '日本慣用異体字（鬱→郁）' },
  { shinjitai: '篭', sc: '笼', kyujitai: '籠', type: 'simplified_diff', notes: 'JIS拡張新字体（籠→笼）' },
  { shinjitai: '蝿', sc: '蝇', kyujitai: '蠅', type: 'simplified_diff', notes: 'JIS拡張新字体（蠅→蝇）' },
  { shinjitai: '諌', sc: '谏', kyujitai: '諫', type: 'simplified_diff', notes: 'JIS拡張新字体（諫→谏）' },
  { shinjitai: '賎', sc: '贱', kyujitai: '賤', type: 'simplified_diff', notes: 'JIS拡張新字体（賤→贱）' },
  { shinjitai: '頚', sc: '颈', kyujitai: '頸', type: 'simplified_diff', notes: 'JIS拡張新字体（頸→颈）' },
  { shinjitai: '鯵', sc: '鲹', kyujitai: '鰺', type: 'simplified_diff', notes: 'JIS拡張新字体（鰺→鲹）' },
  { shinjitai: '鴬', sc: '莺', kyujitai: '鶯', type: 'simplified_diff', notes: 'JIS拡張新字体（鶯→莺）' },
  { shinjitai: '靭', sc: '韧', kyujitai: '韌', type: 'simplified_diff', notes: '日本慣用字体（強靭→强韧）' },
  { shinjitai: '嚢', sc: '囊', kyujitai: '囊', type: 'sc_keeps_orthodox', notes: 'JIS拡張新字体（U+56A2）→規範字「囊」（U+56CA）' },
  { shinjitai: '潅', sc: '灌', kyujitai: '灌', type: 'sc_keeps_orthodox', notes: 'JIS拡張新字体（潅漑→灌溉）' },
  { shinjitai: '呑', sc: '吞', kyujitai: '吞', type: 'jp_variant_to_sc', notes: '日本慣用字体（U+5451）→規範字「吞」（U+541E）' },
  { shinjitai: '苺', sc: '莓', kyujitai: '莓', type: 'jp_variant_to_sc', notes: '人名用漢字字体（U+82FA）→規範字「莓」（U+8393）' },
  { shinjitai: '嶋', sc: '岛', kyujitai: '島', type: 'jp_variant_to_sc', notes: '日本異体字（島→岛）' },
  { shinjitai: '廻', sc: '回', kyujitai: '迴', type: 'jp_variant_to_sc', notes: '日本異体字（迴→回）' },
  { shinjitai: '冨', sc: '富', kyujitai: '富', type: 'jp_variant_to_sc', notes: '日本異体字（富）' },
  { shinjitai: '叡', sc: '睿', kyujitai: '睿', type: 'jp_variant_to_sc', notes: '人名用漢字→中国規範字「睿」' },
  { shinjitai: '菫', sc: '堇', kyujitai: '堇', type: 'jp_variant_to_sc', notes: '人名用漢字→中国規範字「堇」' },
  { shinjitai: '毘', sc: '毗', kyujitai: '毗', type: 'jp_variant_to_sc', notes: '人名用漢字→中国規範字「毗」' },
  { shinjitai: '燿', sc: '耀', kyujitai: '耀', type: 'jp_variant_to_sc', notes: '人名用漢字→中国規範字「耀」' },
  { shinjitai: '埜', sc: '野', kyujitai: '野', type: 'jp_variant_to_sc', notes: '人名用漢字→中国規範字「野」' },
  { shinjitai: '韮', sc: '韭', kyujitai: '韭', type: 'jp_variant_to_sc', notes: '日本慣用字体→中国規範字「韭」' },
  { shinjitai: '燐', sc: '磷', kyujitai: '磷', type: 'jp_variant_to_sc', notes: '日本慣用字体→中国規範字「磷」' },
  { shinjitai: '簒', sc: '篡', kyujitai: '篡', type: 'jp_variant_to_sc', notes: '日本慣用字体→中国規範字「篡」' },
  { shinjitai: '躱', sc: '躲', kyujitai: '躲', type: 'jp_variant_to_sc', notes: '日本慣用字体→中国規範字「躲」' },
];

/**
 * Extra Kyūjitai / Japanese variant -> SC mappings for the full `ja-to-sc` dataset
 * (characters that are Kyūjitai or traditional variants missing from OpenCC TSCharacters.txt).
 */
const EXTRA_KYUJITAI_TO_SC = new Map([
  ['鑛', '矿'],
  ['擧', '举'],
  ['衞', '卫'],
  ['澁', '涩'],
  ['緖', '绪'],
  ['顚', '颠'],
  ['鬭', '斗'],
  ['鬪', '斗'],
  ['鄕', '乡'],
  ['餠', '饼'],
  ['竝', '并'],
  ['倂', '并'],
  ['愼', '慎'],
  ['敍', '叙'],
  ['郞', '郎'],
  ['飜', '翻'],
  ['萠', '萌'],
  ['晄', '晃'],
  ['硏', '研'],
  ['甁', '瓶'],
  ['槪', '概'],
  ['襃', '褒'],
  ['飮', '饮'],
  ['䀋', '盐'],
  ['畵', '画'],
  ['舖', '铺'],
  ['塡', '填'],
  ['凜', '凛'],
  ['曁', '暨'],
  ['鼈', '鳖'],
  ['彊', '强'],
  ['蘂', '蕊'],
  ['蕋', '蕊'],
  ['蠏', '蟹'],
  ['寳', '宝'],
  ['幇', '帮'],
  ['廐', '厩'],
  ['懽', '欢'],
  ['葢', '盖'],
  ['臈', '腊'],
  ['鵞', '鹅'],
  ['鑚', '钻'],
  ['覊', '羁'],
]);

/**
 * Entries in OpenCC TSCharacters.txt to override/skip for high-accuracy SC output:
 * - '吒': already TGH #6531 (used in 哪吒); converting to 咤 corrupts Chinese text.
 * - '薴': OpenCC chains 薴 -> 苧 -> 苎; flatten directly to 苎 for strict idempotence!
 */
const TS_OVERRIDES = new Map([
  ['吒', null],
  ['薴', '苎'],
]);

// ============================================================================
// 3. Resolve All Japanese Shinjitai Entries
// ============================================================================
function resolveOpenccJpEntry(shin, kyuList) {
  const nonSelf = kyuList.filter((c) => c !== shin);
  const primaryKyu = nonSelf[0] || shin;

  // Check explicit ambiguous table first
  if (AMBIGUOUS_BY_CHAR.has(shin)) {
    const info = AMBIGUOUS_BY_CHAR.get(shin);
    if (info.mapped === null) {
      return {
        shinjitai: shin,
        sc: shin,
        kyujitai: info.kyujitai.join('/'),
        type: 'ambiguous_unmapped',
        notes: info.reason,
      };
    }
    return {
      shinjitai: shin,
      sc: info.mapped,
      kyujitai: info.kyujitai.join('/'),
      type: 'simplified_diff',
      notes: info.reason,
    };
  }

  // Try direct TS mapping first if shin itself has a non-self TGH target
  const directTS = openccTS.get(shin);
  if (directTS && directTS[0] !== shin && kTGH.has(directTS[0])) {
    const sc = directTS[0];
    const type = sc === primaryKyu ? 'sc_keeps_orthodox' : 'simplified_diff';
    return { shinjitai: shin, sc, kyujitai: nonSelf.join('/'), type, notes: '' };
  }

  // If shin itself is already in kTGH (and not an ambiguous entry above), it is ALREADY identical to SC!
  if (kTGH.has(shin)) {
    return {
      shinjitai: shin,
      sc: shin,
      kyujitai: nonSelf.join('/'),
      type: 'identical',
      notes: '日中同一字形（変換不要）',
    };
  }

  // Resolve each Kyūjitai candidate to a TGH SC character
  for (const kyu of nonSelf) {
    const norm = kCompat.has(kyu) ? parseCp(kCompat.get(kyu)) : kyu;
    if (EXTRA_KYUJITAI_TO_SC.has(norm)) {
      const sc = EXTRA_KYUJITAI_TO_SC.get(norm);
      const type = sc === norm ? 'sc_keeps_orthodox' : 'simplified_diff';
      return { shinjitai: shin, sc, kyujitai: nonSelf.join('/'), type, notes: '' };
    }
    const ts = openccTS.get(norm);
    if (ts && ts[0] !== norm && kTGH.has(ts[0])) {
      const sc = ts[0];
      return { shinjitai: shin, sc, kyujitai: nonSelf.join('/'), type: 'simplified_diff', notes: '' };
    }
    if (kTGH.has(norm)) {
      return { shinjitai: shin, sc: norm, kyujitai: nonSelf.join('/'), type: 'sc_keeps_orthodox', notes: '' };
    }
    if (ts) {
      const tghCand = ts.find((c) => kTGH.has(c));
      if (tghCand) {
        return { shinjitai: shin, sc: tghCand, kyujitai: nonSelf.join('/'), type: 'simplified_diff', notes: '' };
      }
    }
  }

  return null;
}

const shinjitaiRefMap = new Map();

// 3a. Process OpenCC JPShinjitaiCharacters.txt
for (const [shin, kyuList] of openccJP) {
  if (NON_SHINJITAI_IN_OPENCC_JP.has(shin)) continue;
  // Skip JP-only Kokuji/distinct chars with no SC equivalent (桝, 槙)
  if (shin === '桝' || shin === '槙') continue;
  const entry = resolveOpenccJpEntry(shin, kyuList);
  if (entry) {
    shinjitaiRefMap.set(shin, entry);
  }
}

// 3b. Apply extra curated Shinjitai / JP-variant entries (overrides if already present, e.g. 鉱, 連)
for (const item of EXTRA_SHINJITAI_ENTRIES) {
  shinjitaiRefMap.set(item.shinjitai, {
    shinjitai: item.shinjitai,
    sc: item.sc,
    kyujitai: item.kyujitai,
    type: item.type,
    notes: item.notes,
  });
}

// 3c. Build active Shinjitai -> SC conversion map (strictly where shinjitai !== sc)
const shinjitaiToSc = new Map();
for (const [shin, entry] of sortByCodePoint(shinjitaiRefMap.entries())) {
  if (entry.sc !== shin && entry.type !== 'ambiguous_unmapped') {
    shinjitaiToSc.set(shin, entry.sc);
  }
}

// ============================================================================
// 4. Build Complete `ja-to-sc` Map (Shinjitai + Kyūjitai/Traditional + Compat)
// ============================================================================
const jaToSc = new Map();
const jaToScOrigin = new Map();

// 4a. Base: OpenCC TSCharacters.txt (non-self mappings)
for (const [trad, vals] of openccTS) {
  if (TS_OVERRIDES.has(trad)) {
    const ov = TS_OVERRIDES.get(trad);
    if (ov && ov !== trad) {
      jaToSc.set(trad, ov);
      jaToScOrigin.set(trad, 'traditional_to_sc');
    }
    continue;
  }
  const sc = vals[0];
  if (sc !== trad) {
    jaToSc.set(trad, sc);
    jaToScOrigin.set(trad, 'traditional_to_sc');
  }
}

// 4b. Extra Kyūjitai / JP traditional variants
for (const [kyu, sc] of EXTRA_KYUJITAI_TO_SC) {
  if (kyu !== sc) {
    jaToSc.set(kyu, sc);
    jaToScOrigin.set(kyu, 'kyujitai_variant_to_sc');
  }
}

// 4c. Japanese Shinjitai & JP glyph variants (authoritative over TS where both exist)
for (const [shin, sc] of shinjitaiToSc) {
  jaToSc.set(shin, sc);
  const ref = shinjitaiRefMap.get(shin);
  jaToScOrigin.set(shin, ref?.type || 'shinjitai');
}

// 4d. Japanese CJK Compatibility Ideographs (U+F900..U+FAFF) -> canonical SC
// Covers all Jinmeiyō & JIS X 0213 compatibility Kyūjitai (e.g. 漢→汉, 諸→诸, 難→难, 海→海)
for (const [compat, targetCp] of kCompat) {
  const cp = compat.codePointAt(0);
  if (cp < 0xf900 || cp > 0xfaff) continue;
  const canonical = parseCp(targetCp);
  const sc = jaToSc.get(canonical) || canonical;
  if (sc !== compat) {
    jaToSc.set(compat, sc);
    jaToScOrigin.set(compat, 'cjk_compatibility');
  }
}

// 4e. Enforce strict flattening / idempotence across any indirect hops
for (const [k, v] of [...jaToSc.entries()]) {
  let curr = v;
  let hops = 0;
  while (jaToSc.has(curr) && hops < 5) {
    curr = jaToSc.get(curr);
    hops++;
  }
  if (curr === k) {
    jaToSc.delete(k);
    jaToScOrigin.delete(k);
  } else if (curr !== v) {
    jaToSc.set(k, curr);
  }
}

// ============================================================================
// 5. Strict Self-Verification Before Writing Any File
// ============================================================================
const errors = [];

// 5a. Check every shinjitaiToSc entry
for (const [k, v] of shinjitaiToSc) {
  if ([...k].length !== 1 || [...v].length !== 1) errors.push(`Non-single-char in shinjitai: ${k}->${v}`);
  if (k === v) errors.push(`Self-mapping in shinjitai: ${k}`);
  if (!kTGH.has(v)) errors.push(`Shinjitai target not in TGH 2013: ${k}->${v}`);
  if (jaToSc.get(k) !== v) errors.push(`Mismatch between shinjitaiToSc and jaToSc for ${k}: ${v} vs ${jaToSc.get(k)}`);
}

// 5b. Check every jaToSc entry for strict 1:1 and idempotence
for (const [k, v] of jaToSc) {
  if ([...k].length !== 1 || [...v].length !== 1) errors.push(`Non-single-char in jaToSc: ${k}->${v}`);
  if (k === v) errors.push(`Self-mapping in jaToSc: ${k}`);
  if (jaToSc.has(v)) errors.push(`Not idempotent: ${k} -> ${v} -> ${jaToSc.get(v)}`);
}

// 5c. Check 100% of Jōyō Kanji (2,140) coverage!
const joyoAllowUnchanged = new Set(JOYO_UNCHANGED_NOTES.map((x) => x.kanji));
for (const ch of kJoyo.keys()) {
  if (kTGH.has(ch)) continue;
  if (joyoAllowUnchanged.has(ch)) continue;
  const mapped = jaToSc.get(ch);
  if (!mapped) {
    errors.push(`Unmapped non-TGH Joyo Kanji: ${ch} (${toCp(ch)})`);
  } else if (!kTGH.has(mapped)) {
    errors.push(`Joyo Kanji maps to non-TGH char: ${ch} -> ${mapped} (${toCp(mapped)})`);
  }
}

if (errors.length > 0) {
  console.error('VERIFICATION FAILED:\n' + errors.join('\n'));
  process.exit(1);
}

// ============================================================================
// 6. Write Clean Output Files to data/ and docs/
// ============================================================================
const dataDir = path.join(ROOT, 'data');
const docsDir = path.join(ROOT, 'docs');
fs.mkdirSync(dataDir, { recursive: true });
fs.mkdirSync(docsDir, { recursive: true });

const sortedShinjitai = sortByCodePoint(shinjitaiToSc.entries());
const sortedJaToSc = sortByCodePoint(jaToSc.entries());
const sortedRef = sortByCodePoint(shinjitaiRefMap.entries());

// 6a. data/shinjitai-to-sc.json
fs.writeFileSync(
  path.join(dataDir, 'shinjitai-to-sc.json'),
  JSON.stringify(Object.fromEntries(sortedShinjitai), null, 2) + '\n',
  'utf8'
);

// 6b. data/shinjitai-to-sc.tsv
fs.writeFileSync(
  path.join(dataDir, 'shinjitai-to-sc.tsv'),
  sortedShinjitai.map(([k, v]) => `${k}\t${v}`).join('\n') + '\n',
  'utf8'
);

// 6c. data/shinjitai-to-sc.csv
{
  const header = 'shinjitai,sc,kyujitai,shinjitai_unicode,sc_unicode,kyujitai_unicode,type,jp_standard,tgh_id,notes';
  const rows = sortedShinjitai.map(([k, v]) => {
    const ref = shinjitaiRefMap.get(k);
    const kyuStr = ref?.kyujitai || '';
    const kyuCp = kyuStr
      ? kyuStr
          .split('/')
          .map((c) => toCp(c))
          .join('/')
      : '';
    return [
      k,
      v,
      kyuStr,
      toCp(k),
      toCp(v),
      kyuCp,
      ref?.type || '',
      getJpStandard(k),
      kTGH.get(v) || '',
      ref?.notes || '',
    ]
      .map(csvEscape)
      .join(',');
  });
  fs.writeFileSync(path.join(dataDir, 'shinjitai-to-sc.csv'), [header, ...rows].join('\n') + '\n', 'utf8');
}

// 6d. data/shinjitai-reference.csv (ALL Shinjitai including identical & ambiguous!)
{
  const header = 'shinjitai,sc,kyujitai,shinjitai_unicode,sc_unicode,kyujitai_unicode,status,jp_standard,tgh_id,notes';
  const rows = sortedRef.map(([k, ref]) => {
    const kyuStr = ref.kyujitai || '';
    const kyuCp = kyuStr
      ? kyuStr
          .split('/')
          .map((c) => toCp(c))
          .join('/')
      : '';
    return [
      k,
      ref.sc,
      kyuStr,
      toCp(k),
      toCp(ref.sc),
      kyuCp,
      ref.type,
      getJpStandard(k),
      kTGH.get(ref.sc) || '',
      ref.notes || '',
    ]
      .map(csvEscape)
      .join(',');
  });
  fs.writeFileSync(path.join(dataDir, 'shinjitai-reference.csv'), [header, ...rows].join('\n') + '\n', 'utf8');
}

// 6e. data/ja-to-sc.json
fs.writeFileSync(
  path.join(dataDir, 'ja-to-sc.json'),
  JSON.stringify(Object.fromEntries(sortedJaToSc), null, 2) + '\n',
  'utf8'
);

// 6f. data/ja-to-sc.tsv
fs.writeFileSync(
  path.join(dataDir, 'ja-to-sc.tsv'),
  sortedJaToSc.map(([k, v]) => `${k}\t${v}`).join('\n') + '\n',
  'utf8'
);

// 6g. data/ja-to-sc.csv
{
  const header = 'source,sc,source_unicode,sc_unicode,origin,jp_standard,tgh_id';
  const rows = sortedJaToSc.map(([k, v]) =>
    [k, v, toCp(k), toCp(v), jaToScOrigin.get(k) || '', getJpStandard(k), kTGH.get(v) || '']
      .map(csvEscape)
      .join(',')
  );
  fs.writeFileSync(path.join(dataDir, 'ja-to-sc.csv'), [header, ...rows].join('\n') + '\n', 'utf8');
}

// 6h. data/ambiguous.json
fs.writeFileSync(
  path.join(dataDir, 'ambiguous.json'),
  JSON.stringify(
    {
      description:
        'Ambiguous / TGH-colliding Japanese Shinjitai characters and Japanese Kokuji / distinct Jōyō Kanji intentionally documented.',
      ambiguous_shinjitai: AMBIGUOUS_SHINJITAI,
      joyo_unchanged_kokuji_and_distinct: JOYO_UNCHANGED_NOTES,
    },
    null,
    2
  ) + '\n',
  'utf8'
);

// 6i. docs/SHINJITAI_TABLE.md (Search-friendly, human-readable Markdown reference)
{
  const byType = {
    simplified_diff: [],
    sc_keeps_orthodox: [],
    jp_variant_to_sc: [],
    ambiguous_unmapped: [],
    identical: [],
  };
  for (const [k, ref] of sortedRef) {
    if (byType[ref.type]) byType[ref.type].push(ref);
  }

  const fmtRows = (list) =>
    list
      .map(
        (r) =>
          `| ${r.shinjitai} (\`${toCp(r.shinjitai)}\`) | ${r.sc} (\`${toCp(r.sc)}\`) | ${r.kyujitai || '—'} | ${getJpStandard(r.shinjitai)} | ${kTGH.get(r.sc) || '—'} | ${r.notes || ''} |`
      )
      .join('\n');

  const md = `# 日本の新字体 ↔ 中国語簡体字 完全対応表

このドキュメントは、日本の**新字体**（常用漢字表・人名用漢字表・表外漢字字体表・JIS拡張新字体）と中国語の**規範簡体字**（中華人民共和国『通用規範漢字表（2013年）』8,105字基準）の対応関係を、Unicode Unihan Database および OpenCC 辞書に基づき機械検証したリファレンス表です。

- プログラムから利用する場合は [data/shinjitai-to-sc.json](../data/shinjitai-to-sc.json) / [data/shinjitai-to-sc.csv](../data/shinjitai-to-sc.csv) / [data/shinjitai-to-sc.tsv](../data/shinjitai-to-sc.tsv) をご利用ください。
- 日本語で使われる旧字体・繁体字（例: \`語→语\`, \`東→东\`, \`車→车\`）も含めた完全変換マップは [data/ja-to-sc.json](../data/ja-to-sc.json) に収録しています。

## サマリー

| 分類 | 文字数 | 説明 |
| :--- | ---: | :--- |
| 1. 日中で異なる簡略化（変換あり） | ${byType.simplified_diff.length} | 日本と中国で異なる字形に簡略化された漢字（例: 駅→驿、鉄→铁、様→样） |
| 2. 日本のみ新字体化・簡体字は正字体（変換あり） | ${byType.sc_keeps_orthodox.length} | 日本では略字化されたが、中国簡体字では正字体/旧字体を維持する漢字（例: 黒→黑、歩→步、毎→每） |
| 3. 日本独自字体・異体字→簡体字（変換あり） | ${byType.jp_variant_to_sc.length} | 常用漢字・人名用漢字・JIS字体のうち中国の規範簡体字と字形コードが異なる漢字（例: 窓→窗、妬→妒、𠮟→叱） |
| 4. 1対多・簡体字衝突のため単文字無変換 | ${byType.ambiguous_unmapped.length} | 文脈依存または中国語簡体字と衝突するため単文字置換しない漢字（弁・予・欠・缶・沪・麹） |
| 5. 日中同一字形（変換不要） | ${byType.identical.length} | 日本の新字体と中国語簡体字が完全に同一のUnicode符号位置にある漢字（例: 学・国・会・体） |
| **合計（新字体リファレンス収録数）** | **${sortedRef.length}** | うちアクティブ変換対象（\`shinjitai-to-sc\`）: **${sortedShinjitai.length}** 文字 |

---

## 1. 日中で異なる簡略化 (${byType.simplified_diff.length}文字)

| 日本の新字体 | 簡体字 (SC) | 旧字体 | 日本規格 | 通用規範漢字表 | 備考 |
| :---: | :---: | :---: | :---: | :---: | :--- |
${fmtRows(byType.simplified_diff)}

---

## 2. 日本のみ新字体化・簡体字は正字体を維持 (${byType.sc_keeps_orthodox.length}文字)

| 日本の新字体 | 簡体字 (SC) | 旧字体 | 日本規格 | 通用規範漢字表 | 備考 |
| :---: | :---: | :---: | :---: | :---: | :--- |
${fmtRows(byType.sc_keeps_orthodox)}

---

## 3. 日本独自字体・異体字 → 規範簡体字 (${byType.jp_variant_to_sc.length}文字)

| 日本の漢字 | 簡体字 (SC) | 旧字体/原字 | 日本規格 | 通用規範漢字表 | 備考 |
| :---: | :---: | :---: | :---: | :---: | :--- |
${fmtRows(byType.jp_variant_to_sc)}

---

## 4. 1対多統合・簡体字衝突のため単文字無変換 (${byType.ambiguous_unmapped.length}文字)

| 日本の新字体 | 変換後 | 旧字体候補 | 日本規格 | 通用規範漢字表 | 無変換の理由 |
| :---: | :---: | :---: | :---: | :---: | :--- |
${fmtRows(byType.ambiguous_unmapped)}

---

## 5. 日中同一字形・変換不要 (${byType.identical.length}文字)

日本の新字体と中国語簡体字が同じ Unicode 符号位置を共有しているため、文字置換は不要です。

${byType.identical.map((r) => `\`${r.shinjitai}\`(${r.kyujitai})`).join(' ')}
`;

  fs.writeFileSync(path.join(docsDir, 'SHINJITAI_TABLE.md'), md, 'utf8');
}

// Print clean summary
const originCounts = {};
for (const orig of jaToScOrigin.values()) {
  originCounts[orig] = (originCounts[orig] || 0) + 1;
}
console.log('Successfully generated SCKanji datasets!');
console.log('  shinjitai-to-sc (active):', sortedShinjitai.length);
console.log('  shinjitai-reference (all):', sortedRef.length);
console.log('  ja-to-sc (complete):', sortedJaToSc.length);
console.log('  ja-to-sc breakdown:', originCounts);
