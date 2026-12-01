export type JlptLevel = 'N5' | 'N4' | 'N3';

export interface KanjiEntry {
  /** Kanji character */
  c: string;
  /** JLPT level (N5, N4, or N3) */
  l: JlptLevel;
  /** Total stroke count */
  sc: number;
  /** KanjiVG SVG path data strings in 0..109 coordinate space */
  st: string[];
  /** On'yomi readings (Katakana) */
  on: string[];
  /** Kun'yomi readings (Hiragana) */
  kun: string[];
  /** English meanings */
  m: string[];
  /** Roman Urdu meanings */
  ur?: string[];
  /** Japanese school grade (1-8) */
  g: number | null;
  /** Classical Kangxi radical number (1-214) */
  rn?: number;
  /** Immediate visual component parts from KanjiVG */
  pts?: string[];
}

export interface PartnerKanjiInfo {
  c: string;
  l: string;
  sc: number;
  on: string[];
  kun: string[];
  m: string[];
  ur?: string[];
}

export interface CompoundWord {
  id?: string;
  /** Word in Japanese (Kanji or Kanji + Okurigana) */
  w: string;
  /** Reading in Hiragana or Katakana */
  r: string;
  /** Meanings */
  m: string[];
  /** JLPT level ('N5' | 'N4' | 'N3') */
  j?: string;
  /** Part of speech */
  p?: string;
  /** Whether added by user */
  isCustom?: boolean;
  /** Optional user note */
  notes?: string;
  /** Timestamp when created */
  createdAt?: number;
}
