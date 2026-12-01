export const UI_COPY = {
  heroTitle: '650 JLPT N5–N3 KanjiKaku & Compound Studio',
  heroSubtitle:
    'Explore all 650 N5–N3 Kanji with stroke order animations, Onyomi and Kunyomi readings, N5–N3 vocabulary with conceptual memory stories, and a two-Kanji compound combiner.',
  searchPlaceholder:
    'Combine 2+ Kanji (e.g. 日本, 水道, 学校) or search by single Kanji, reading, or meaning...',
  combineModeLabel: 'Click Grid to Combine',
  combineSlot1: 'Kanji 1',
  combineSlot2: 'Kanji 2',
  clearCombine: 'Clear',
  combinedResultsTitle: 'Combined Word Meanings (N5–N3 & Saved)',
  customWordBadge: 'Your Saved Word',
  dictionaryMatchBadge: 'JLPT Vocab',
  noCompoundTitle: 'No N5–N3 compound found for this combination yet',
  noCompoundDesc:
    'Review each Kanji’s meaning below or save this two-Kanji combination as your own custom word.',
  addThisWordBtn: 'Save as New Word',
  componentBreakdown: 'Component Kanji Breakdown',
  allLevels: 'All',
  strokesLabel: 'Strokes',
  onyomiLabel: "On'yomi (音読み)",
  kunyomiLabel: "Kun'yomi (訓読み)",
  meaningLabel: 'Meanings',
  gradeLabel: 'Grade',
  animateTab: 'Stroke Order',
  practiceTab: 'Draw Practice',
  play: 'Play',
  pause: 'Pause',
  reset: 'Reset',
  prevStroke: 'Prev',
  nextStroke: 'Next',
  numbersOn: 'Numbers On',
  numbersOff: 'Numbers Off',
  clearCanvas: 'Clear',
  undoStroke: 'Undo',
  showGuide: 'Guide On',
  hideGuide: 'Guide Off',
  strokeSequenceTitle: 'Step-by-step Stroke Order',
  combineWithAnother: 'Combine with another Kanji',
  addWordWithKanji: 'Add Word',
  addWordModalTitle: 'Add New Compound Word',
  wordKanjiLabel: 'Kanji Word (2+ Kanji)',
  wordReadingLabel: 'Reading (Hiragana / Katakana)',
  wordMeaningLabel: 'Combined Meaning',
  wordNotesLabel: 'Conceptual Story or Note (Optional)',
  saveWordBtn: 'Save Word',
  cancelBtn: 'Cancel',
  myWordsTitle: 'My Saved Words',
  myWordsEmpty:
    'You have not added any custom words yet. Click "Add Word" or combine any two Kanji to save a new word.',
  deleteWord: 'Delete',
  inspectInSearch: 'Search',
  clickToCombineHint: 'Combine Mode active: click any two Kanji below to combine them',
  clickToInspectHint: 'Click any Kanji to inspect strokes, readings, and N5–N3 vocabulary',
  noReadings: 'None',
  kanjiCountSummary: 'Showing',
  quickExamplesLabel: 'Try combining:',
};

export function formatRomanUrduMeanings(
  kanji?: { ur?: string[] } | null,
  limit?: number
): string {
  if (!kanji?.ur || kanji.ur.length === 0) return '';
  const unique = Array.from(new Set(kanji.ur.map((s) => s.trim()).filter(Boolean)));
  const sliced = typeof limit === 'number' ? unique.slice(0, limit) : unique;
  return sliced.join(', ');
}
