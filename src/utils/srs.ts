import { KanjiEntry } from '../types/kanji';

export const STORAGE_KEY_SRS = 'kanjikaku_srs_v1';
const LEGACY_STORAGE_KEY_SRS = 'kanjiatlas_srs_v1';

export type AnkiRating = 'again' | 'hard' | 'good' | 'easy';

export interface SrsRecord {
  intervalDays: number;
  ease: number;
  reps: number;
  lapses: number;
  dueAt: number;
  lastSeenAt: number;
}

export function loadSrsMap(): Record<string, SrsRecord> {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY_SRS) ||
      localStorage.getItem(LEGACY_STORAGE_KEY_SRS);
    return raw ? (JSON.parse(raw) as Record<string, SrsRecord>) : {};
  } catch {
    return {};
  }
}

export function saveSrsMap(map: Record<string, SrsRecord>): void {
  try {
    localStorage.setItem(STORAGE_KEY_SRS, JSON.stringify(map));
  } catch {
    // ignore
  }
}

/**
 * Standard Anki study-day rollover (4:00 AM local time).
 * Cards studied today (or late night before 4 AM) become due at 4:00 AM the next study morning.
 */
export function getAnkiDayStart(ts = Date.now()): number {
  const d = new Date(ts);
  if (d.getHours() < 4) {
    d.setDate(d.getDate() - 1);
  }
  d.setHours(4, 0, 0, 0);
  return d.getTime();
}

export function scheduleAnkiDayDueAt(now: number, intervalDays: number): number {
  return getAnkiDayStart(now) + Math.max(1, Math.round(intervalDays)) * 86400_000;
}

/**
 * When a user studies a new Kanji today and ticks (✓) it, schedule its first
 * Anki review for tomorrow morning (next 4:00 AM Anki study day) rather than immediately.
 * If the Kanji already has an SRS record, preserve its existing schedule.
 */
export function scheduleNewlyTickedCard(
  prev: SrsRecord | undefined,
  now = Date.now()
): SrsRecord {
  if (prev) return prev;
  return {
    intervalDays: 1,
    ease: 2.5,
    reps: 1,
    lapses: 0,
    dueAt: scheduleAnkiDayDueAt(now, 1),
    lastSeenAt: now,
  };
}

/**
 * Exact Anki SM-2 algorithm anchored to the 4:00 AM local morning rollover:
 * - Again: 10 minutes (resets reps to 0, -0.2 ease, +1 lapse)
 * - Hard: 1d -> 2d -> 1.2x interval (-0.15 ease)
 * - Good: 1d -> 3d -> round(interval * ease) [e.g. 1d -> 3d -> 8d -> 20d]
 * - Easy: 4d -> 5d -> round(interval * ease * 1.3) (+0.15 ease)
 */
export function rateAnkiCard(
  prev: SrsRecord | undefined,
  rating: AnkiRating,
  now = Date.now()
): SrsRecord {
  const prevEase = prev?.ease || 2.5;
  const prevReps = prev?.reps || 0;
  const prevInterval = prev?.intervalDays || 0;
  const prevLapses = prev?.lapses || 0;

  if (rating === 'again') {
    return {
      intervalDays: 0,
      ease: Math.max(1.3, Number((prevEase - 0.2).toFixed(2))),
      reps: 0,
      lapses: prevLapses + 1,
      dueAt: now + 10 * 60_000, // 10 minutes
      lastSeenAt: now,
    };
  }

  if (rating === 'hard') {
    const intervalDays =
      prevReps === 0
        ? 1
        : prevReps === 1
        ? 2
        : Math.max(prevInterval + 1, Math.round(prevInterval * 1.2));
    return {
      intervalDays,
      ease: Math.max(1.3, Number((prevEase - 0.15).toFixed(2))),
      reps: prevReps + 1,
      lapses: prevLapses,
      dueAt: scheduleAnkiDayDueAt(now, intervalDays),
      lastSeenAt: now,
    };
  }

  if (rating === 'good') {
    const reps = prevReps + 1;
    const intervalDays =
      prevReps === 0
        ? 1
        : prevReps === 1
        ? 3
        : Math.max(
            prevInterval + 2,
            Math.round(Math.max(3, prevInterval) * prevEase)
          );
    return {
      intervalDays,
      ease: prevEase,
      reps,
      lapses: prevLapses,
      dueAt: scheduleAnkiDayDueAt(now, intervalDays),
      lastSeenAt: now,
    };
  }

  // 'easy'
  const reps = prevReps + 1;
  const ease = Math.min(3.0, Number((prevEase + 0.15).toFixed(2)));
  const intervalDays =
    prevReps === 0
      ? 4
      : prevReps === 1
      ? 5
      : Math.max(
          prevInterval + 3,
          Math.round(Math.max(4, prevInterval) * ease * 1.3)
        );
  return {
    intervalDays,
    ease,
    reps,
    lapses: prevLapses,
    dueAt: scheduleAnkiDayDueAt(now, intervalDays),
    lastSeenAt: now,
  };
}

export function previewAnkiIntervals(
  prev: SrsRecord | undefined,
  now = Date.now()
): Record<AnkiRating, string> {
  const ratings: AnkiRating[] = ['again', 'hard', 'good', 'easy'];
  const out = {} as Record<AnkiRating, string>;
  for (const r of ratings) {
    const sim = rateAnkiCard(prev, r, now);
    out[r] = formatShortAnkiInterval(sim, now);
  }
  return out;
}

export function formatShortAnkiInterval(rec: SrsRecord, now = Date.now()): string {
  if (rec.intervalDays >= 1) {
    const days = Math.max(1, Math.round(rec.intervalDays));
    if (days >= 30) {
      return `${Math.round(days / 30)}mo`;
    }
    return `${days}d`;
  }
  const mins = Math.round((rec.dueAt - now) / 60_000);
  if (mins < 60) return `${Math.max(1, mins)}m`;
  const hrs = Math.round(mins / 60);
  return `${hrs}h`;
}

export function updateSrsCard(
  prev: SrsRecord | undefined,
  isCorrect: boolean,
  now = Date.now()
): SrsRecord {
  return rateAnkiCard(prev, isCorrect ? 'good' : 'again', now);
}

export function getDueLearnedCount(
  learnedChars: string[],
  srsMap: Record<string, SrsRecord>,
  now = Date.now()
): number {
  let due = 0;
  for (const ch of learnedChars) {
    const rec = srsMap[ch];
    if (!rec || rec.dueAt <= now) due++;
  }
  return due;
}

export function formatNextReviewInterval(rec: SrsRecord | undefined, now = Date.now()): string {
  if (!rec) return 'New card';
  const diffMs = rec.dueAt - now;
  if (diffMs <= 0) return 'Due now';
  if (rec.intervalDays >= 1) {
    const calDays = Math.max(
      1,
      Math.round((getAnkiDayStart(rec.dueAt) - getAnkiDayStart(now)) / 86400_000)
    );
    return calDays === 1 ? 'Tomorrow morning' : `in ${calDays} days`;
  }
  const mins = Math.round(diffMs / 60_000);
  if (mins < 60) return `in ${Math.max(1, mins)}m`;
  const hours = Math.round(mins / 60);
  return `in ${hours}h`;
}

export function mergeSrsMaps(
  a: Record<string, SrsRecord>,
  b: Record<string, SrsRecord>
): Record<string, SrsRecord> {
  const merged: Record<string, SrsRecord> = {};
  const keys = new Set([...Object.keys(a || {}), ...Object.keys(b || {})]);
  for (const k of keys) {
    const ra = a?.[k];
    const rb = b?.[k];
    if (ra && !rb) merged[k] = ra;
    else if (!ra && rb) merged[k] = rb;
    else if (ra && rb) {
      if ((rb.lastSeenAt || 0) > (ra.lastSeenAt || 0)) merged[k] = rb;
      else if ((ra.lastSeenAt || 0) > (rb.lastSeenAt || 0)) merged[k] = ra;
      else merged[k] = (rb.reps || 0) > (ra.reps || 0) ? rb : ra;
    }
  }
  return merged;
}

export function getDueLearnedKanji(
  kanjiList: KanjiEntry[],
  learnedChars: string[],
  srsMap: Record<string, SrsRecord>,
  now = Date.now()
): KanjiEntry[] {
  const byChar = new Map(kanjiList.map((k) => [k.c, k]));
  const learnedKanji = learnedChars
    .map((ch) => byChar.get(ch))
    .filter((k): k is KanjiEntry => Boolean(k));

  const dueOnly = learnedKanji.filter((k) => {
    const rec = srsMap[k.c];
    return !rec || rec.dueAt <= now;
  });

  dueOnly.sort((a, b) => {
    const ra = srsMap[a.c];
    const rb = srsMap[b.c];
    // Lapsed / overdue first, then unseen
    const score = (r: SrsRecord | undefined) => {
      if (!r) return 500;
      const overdueHrs = Math.max(0, (now - r.dueAt) / 3600_000);
      return 1000 + Math.min(500, overdueHrs) + r.lapses * 100;
    };
    return score(rb) - score(ra);
  });

  return dueOnly;
}

export function getUpcomingLearnedKanji(
  kanjiList: KanjiEntry[],
  learnedChars: string[],
  srsMap: Record<string, SrsRecord>,
  now = Date.now()
): KanjiEntry[] {
  const byChar = new Map(kanjiList.map((k) => [k.c, k]));
  return learnedChars
    .map((ch) => byChar.get(ch))
    .filter((k): k is KanjiEntry => {
      if (!k) return false;
      const rec = srsMap[k.c];
      return Boolean(rec && rec.dueAt > now);
    })
    .sort((a, b) => (srsMap[a.c]?.dueAt || 0) - (srsMap[b.c]?.dueAt || 0));
}

export function pickSimilarDistractors(
  target: KanjiEntry,
  allKanji: KanjiEntry[],
  learnedPool: KanjiEntry[],
  count = 3
): KanjiEntry[] {
  const targetParts = new Set(target.pts || []);
  const learnedSet = new Set(learnedPool.map((k) => k.c));

  const candidates = allKanji
    .filter((k) => k.c !== target.c)
    .map((k) => {
      let sim = 0;
      // Slightly prefer learned cards first when enough learned exist, while mixing visually similar shapes
      if (learnedSet.has(k.c)) sim += 16;
      if (target.rn && k.rn === target.rn) sim += 40;
      if (k.pts) {
        for (const p of k.pts) {
          if (targetParts.has(p)) sim += 25;
        }
      }
      const scDiff = Math.abs(k.sc - target.sc);
      if (scDiff === 0) sim += 20;
      else if (scDiff <= 2) sim += 12;
      else if (scDiff <= 4) sim += 4;
      if (k.l === target.l) sim += 10;
      if (k.m[0] === target.m[0]) sim -= 50;
      return { k, sim: sim + Math.random() * 12 };
    })
    .sort((a, b) => b.sim - a.sim);

  const picked: KanjiEntry[] = [];
  const usedMeanings = new Set<string>([target.m[0]?.toLowerCase() || '']);
  for (const item of candidates) {
    const m = item.k.m[0]?.toLowerCase() || '';
    if (usedMeanings.has(m)) continue;
    usedMeanings.add(m);
    picked.push(item.k);
    if (picked.length >= count) break;
  }
  return picked;
}
