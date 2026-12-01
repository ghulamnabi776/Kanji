const KANA_MAP: Record<string, string> = {
  // Basic Hiragana
  あ: 'a', い: 'i', う: 'u', え: 'e', お: 'o',
  か: 'ka', き: 'ki', く: 'ku', け: 'ke', こ: 'ko',
  さ: 'sa', し: 'shi', す: 'su', せ: 'se', そ: 'so',
  た: 'ta', ち: 'chi', つ: 'tsu', て: 'te', と: 'to',
  な: 'na', に: 'ni', ぬ: 'nu', ね: 'ne', の: 'no',
  は: 'ha', ひ: 'hi', ふ: 'fu', へ: 'he', ほ: 'ho',
  ま: 'ma', み: 'mi', む: 'mu', め: 'me', も: 'mo',
  や: 'ya', ゆ: 'yu', よ: 'yo',
  ら: 'ra', り: 'ri', る: 'ru', れ: 're', ろ: 'ro',
  わ: 'wa', ゐ: 'wi', ゑ: 'we', を: 'wo', ん: 'n',
  が: 'ga', ぎ: 'gi', ぐ: 'gu', げ: 'ge', ご: 'go',
  ざ: 'za', じ: 'ji', ず: 'zu', ぜ: 'ze', ぞ: 'zo',
  だ: 'da', ぢ: 'ji', づ: 'zu', で: 'de', ど: 'do',
  ば: 'ba', び: 'bi', ぶ: 'bu', べ: 'be', ぼ: 'bo',
  ぱ: 'pa', ぴ: 'pi', ぷ: 'pu', ぺ: 'pe', ぽ: 'po',
  // Digraphs Hiragana
  きゃ: 'kya', きゅ: 'kyu', きょ: 'kyo',
  しゃ: 'sha', しゅ: 'shu', しょ: 'sho',
  ちゃ: 'cha', ちゅ: 'chu', ちょ: 'cho',
  にゃ: 'nya', にゅ: 'nyu', にょ: 'nyo',
  ひゃ: 'hya', ひゅ: 'hyu', ひょ: 'hyo',
  みゃ: 'mya', みゅ: 'myu', みょ: 'myo',
  りゃ: 'rya', りゅ: 'ryu', りょ: 'ryo',
  ぎゃ: 'gya', ぎゅ: 'gyu', ぎょ: 'gyo',
  じゃ: 'ja', じゅ: 'ju', じょ: 'jo',
  びゃ: 'bya', びゅ: 'byu', びょ: 'byo',
  ぴゃ: 'pya', ぴゅ: 'pyu', ぴょ: 'pyo',
  // Small vowels
  ぁ: 'a', ぃ: 'i', ぅ: 'u', ぇ: 'e', ぉ: 'o',
  ゃ: 'ya', ゅ: 'yu', ょ: 'yo',
};

export function katakanaToHiragana(str: string): string {
  return str.replace(/[\u30a1-\u30f6]/g, (ch) =>
    String.fromCharCode(ch.charCodeAt(0) - 0x60)
  );
}

export function toRomaji(input: string): string {
  if (!input) return '';
  const cleaned = katakanaToHiragana(input.trim());
  let out = '';
  let i = 0;

  while (i < cleaned.length) {
    const ch = cleaned[i];

    // Normalize Japanese wave dash
    if (ch === '～' || ch === '〜') {
      out += '~';
      i++;
      continue;
    }

    // Preserve okurigana dot or prefix/suffix hyphen cleanly
    if (ch === '.' || ch === '-' || ch === '・') {
      out += ch === '・' ? ' ' : ch;
      i++;
      continue;
    }

    // Long vowel mark
    if (ch === 'ー' && out.length > 0) {
      const last = out[out.length - 1];
      if ('aeiou'.includes(last)) {
        out += last;
      }
      i++;
      continue;
    }

    // Sokuon (small tsu) — double following consonant, or glottal 't' at end / before separator
    if (ch === 'っ') {
      if (i + 1 < cleaned.length) {
        const nextTwo = cleaned.slice(i + 1, i + 3);
        const nextOne = cleaned[i + 1];
        const nextRomaji = KANA_MAP[nextTwo] || KANA_MAP[nextOne] || '';
        if (nextRomaji && /^[a-z]/.test(nextRomaji)) {
          out += nextRomaji[0] === 'c' ? 't' : nextRomaji[0];
        } else {
          out += 't';
        }
      } else {
        out += 't';
      }
      i++;
      continue;
    }

    // Digraph check
    if (i + 1 < cleaned.length) {
      const pair = cleaned.slice(i, i + 2);
      if (KANA_MAP[pair]) {
        out += KANA_MAP[pair];
        i += 2;
        continue;
      }
    }

    // Single kana
    if (KANA_MAP[ch]) {
      out += KANA_MAP[ch];
      i++;
      continue;
    }

    out += ch;
    i++;
  }

  return out;
}

/** Extracts starting X, Y coordinates from a KanjiVG SVG path 'M x,y ...' */
export function parseStrokeStart(pathD: string): { x: number; y: number } {
  const match = pathD.match(/^[Mm]\s*(-?\d+(?:\.\d+)?)[,\s]+(-?\d+(?:\.\d+)?)/);
  if (!match) return { x: 54, y: 54 };
  return {
    x: parseFloat(match[1]),
    y: parseFloat(match[2]),
  };
}

/** Extracts individual CJK Kanji characters from a string */
export function extractKanjiChars(text: string): string[] {
  const chars = Array.from(text);
  return chars.filter((ch) => /[\u4e00-\u9faf\u3400-\u4dbf]/.test(ch));
}

export function isKanjiChar(ch: string): boolean {
  return /[\u4e00-\u9faf\u3400-\u4dbf]/.test(ch);
}

/**
 * Strips okurigana dots/hyphens/spaces and normalizes Katakana -> Hiragana
 * so Hiragana & Katakana readings compare seamlessly.
 */
export function normalizeKanaCompact(input: string): string {
  return katakanaToHiragana(input || '')
    .toLowerCase()
    .replace(/[.\-・\s'"`]/g, '');
}

/**
 * Converts Kana or Romaji text into compact lowercase Romaji without dots/hyphens.
 */
export function normalizeRomajiCompact(input: string): string {
  if (!input) return '';
  return toRomaji(input)
    .toLowerCase()
    .replace(/ō/g, 'ou')
    .replace(/ū/g, 'uu')
    .replace(/ā/g, 'aa')
    .replace(/ī/g, 'ii')
    .replace(/ē/g, 'ee')
    .replace(/[.\-・\s'"`]/g, '');
}

/**
 * Normalizes alternate Romaji spelling systems (e.g. Kunrei/Nihon-shiki)
 * to a shared phonetic form so si/shi, ti/chi, tu/tsu, hu/fu, zi/ji, etc. match.
 */
function phoneticRomajiKey(compactRomaji: string): string {
  return compactRomaji
    .replace(/shi/g, 'si')
    .replace(/chi/g, 'ti')
    .replace(/tsu/g, 'tu')
    .replace(/fu/g, 'hu')
    .replace(/ji/g, 'zi')
    .replace(/sha/g, 'sya')
    .replace(/shu/g, 'syu')
    .replace(/sho/g, 'syo')
    .replace(/cha/g, 'tya')
    .replace(/chu/g, 'tyu')
    .replace(/cho/g, 'tyo')
    .replace(/ja/g, 'zya')
    .replace(/ju/g, 'zyu')
    .replace(/jo/g, 'zyo')
    .replace(/ou/g, 'oo')
    .replace(/nn/g, 'n');
}

function getReadingForms(reading: string): {
  kanaCompact: string;
  romajiCompact: string;
  phonetic: string;
} {
  const kanaCompact = normalizeKanaCompact(reading);
  const romajiCompact = normalizeRomajiCompact(reading);
  return {
    kanaCompact,
    romajiCompact,
    phonetic: phoneticRomajiKey(romajiCompact),
  };
}

export interface SearchableKanji {
  c: string;
  on: string[];
  kun: string[];
  m: string[];
  ur?: string[];
}

export interface SearchableWord {
  w: string;
  r: string;
  m: string[];
  notes?: string;
}

/**
 * Returns a match rank (0 = no match, higher = better match) for a Kanji entry
 * across Kanji character, Hiragana, Katakana, Romaji, English, and Roman Urdu.
 */
export function scoreKanjiSearchMatch(
  kanji: SearchableKanji,
  rawQuery: string
): number {
  const q = rawQuery.trim();
  if (!q) return 1;

  const qLower = q.toLowerCase();
  const qKana = normalizeKanaCompact(q);
  const qRom = normalizeRomajiCompact(q);
  const qPhonetic = phoneticRomajiKey(qRom);
  const isLatinQuery = /^[a-z0-9\s.\-']+$/i.test(q);

  if (q === kanji.c) return 100;
  if (q.includes(kanji.c)) return 90;

  let best = 0;
  const allReadings = [...kanji.kun, ...kanji.on];

  for (const r of allReadings) {
    const { kanaCompact, romajiCompact, phonetic } = getReadingForms(r);

    // Exact kana or romaji reading match (e.g. "mizu" -> 水, "みず" -> 水, "ミズ" -> 水)
    if (
      (qKana && kanaCompact === qKana) ||
      (qRom && romajiCompact === qRom) ||
      (isLatinQuery && qPhonetic.length >= 2 && phonetic === qPhonetic)
    ) {
      best = Math.max(best, 85);
      continue;
    }

    // Prefix match on reading
    if (
      (qKana && kanaCompact.startsWith(qKana)) ||
      (qRom && romajiCompact.startsWith(qRom)) ||
      (isLatinQuery && qPhonetic.length >= 2 && phonetic.startsWith(qPhonetic))
    ) {
      best = Math.max(best, 65);
      continue;
    }

    // Substring match on reading (avoid 1-char false positives on phonetic)
    if (
      (qKana && kanaCompact.includes(qKana)) ||
      (qRom && romajiCompact.includes(qRom)) ||
      (isLatinQuery && qPhonetic.length >= 2 && phonetic.includes(qPhonetic))
    ) {
      best = Math.max(best, 45);
    }
  }

  for (const m of kanji.m) {
    const ml = m.toLowerCase();
    if (ml === qLower) best = Math.max(best, 80);
    else if (ml.startsWith(qLower)) best = Math.max(best, 60);
    else if (ml.includes(qLower)) best = Math.max(best, 40);
  }

  if (kanji.ur) {
    for (const u of kanji.ur) {
      const ul = u.toLowerCase();
      if (ul === qLower) best = Math.max(best, 78);
      else if (ul.startsWith(qLower)) best = Math.max(best, 58);
      else if (ul.includes(qLower)) best = Math.max(best, 38);
    }
  }

  return best;
}

export function matchesKanjiSearch(
  kanji: SearchableKanji,
  rawQuery: string
): boolean {
  return scoreKanjiSearchMatch(kanji, rawQuery) > 0;
}

export function matchesWordSearch(
  word: SearchableWord,
  rawQuery: string
): boolean {
  const q = rawQuery.trim();
  if (!q) return false;
  const qLower = q.toLowerCase();
  const qKana = normalizeKanaCompact(q);
  const qRom = normalizeRomajiCompact(q);
  const qPhonetic = phoneticRomajiKey(qRom);

  if (word.w.includes(q)) return true;

  const rKana = normalizeKanaCompact(word.r);
  const rRom = normalizeRomajiCompact(word.r);
  const rPhonetic = phoneticRomajiKey(rRom);

  if (qKana && rKana.includes(qKana)) return true;
  if (qRom && rRom.includes(qRom)) return true;
  if (qPhonetic.length >= 2 && rPhonetic.includes(qPhonetic)) return true;
  if (word.m.some((m) => m.toLowerCase().includes(qLower))) return true;
  if (word.notes && word.notes.toLowerCase().includes(qLower)) return true;

  return false;
}

