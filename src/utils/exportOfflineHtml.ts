import firebaseConfig from '../../firebase-applet-config.json';
import { CompoundWord, KanjiEntry, PartnerKanjiInfo } from '../types/kanji';
import { CURATED_STORIES } from './mnemonic';
import {
  CURATED_KANJI_VISUALS,
  KANGXI_RADICALS,
  VARIANT_GLOSS,
} from './radicals';
import { SrsRecord } from './srs';

interface OfflinePayload {
  kanjiList: KanjiEntry[];
  vocabList: CompoundWord[];
  partnerMap: Record<string, PartnerKanjiInfo>;
  customWords: CompoundWord[];
  learnedChars: string[];
  srsMap?: Record<string, SrsRecord>;
  isDark: boolean;
}

function escapeJsonForScript(obj: unknown): string {
  return JSON.stringify(obj).replace(/<\//g, '<\\/');
}

function escHtml(s: string): string {
  return String(s || '').replace(
    /[&<>"']/g,
    (m) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[m] || m
  );
}

function triggerFileDownload(
  filename: string,
  content: string,
  mimeType: string
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function collectCompiledCss(): string {
  if (typeof document === 'undefined') return '';
  const chunks: string[] = [];
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      const rules = sheet.cssRules;
      if (!rules) continue;
      for (const rule of Array.from(rules)) {
        chunks.push(rule.cssText);
      }
    } catch {
      // Skip cross-origin stylesheets (e.g., Google Fonts) cleanly
    }
  }
  return chunks.join('\n').replace(/<\/style/gi, '<\\/style');
}

export function downloadPrintableKanjiBook(
  kanjiList: KanjiEntry[],
  options?: { title?: string; filename?: string; subtitle?: string }
): void {
  const title = options?.title || 'KanjiKaku — JLPT N5–N3 Kanji Book';
  const filename = options?.filename || 'kanjikaku-book-650.html';
  const subtitle =
    options?.subtitle ||
    `${kanjiList.length} Kanji with English &amp; Roman Urdu meanings, readings, and radicals`;

  const rows = kanjiList
    .map((k) => {
      const rad = k.rn ? KANGXI_RADICALS[k.rn] : undefined;
      const ur = k.ur && k.ur.length ? k.ur.join(', ') : '';
      return `<article class="card">
        <div class="top"><span class="lvl">${escHtml(k.l)}</span><span class="sc">${k.sc} strokes</span></div>
        <div class="kanji jp">${escHtml(k.c)}</div>
        <div class="eng">${escHtml(k.m.join(', '))}</div>
        ${ur ? `<div class="ur">${escHtml(ur)}</div>` : ''}
        <div class="rd"><strong>On:</strong> ${escHtml(k.on.join(', ') || '—')}</div>
        <div class="rd"><strong>Kun:</strong> ${escHtml(k.kun.join(', ') || '—')}</div>
        ${rad ? `<div class="rad">Radical: ${escHtml(rad.variant || rad.char)} (${escHtml(rad.meaning)})</div>` : ''}
      </article>`;
    })
    .join('\n');

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${escHtml(title)} (${kanjiList.length})</title>
<style>
  * { box-sizing: border-box; }
  html { scroll-behavior: smooth; }
  body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: linear-gradient(180deg, #F8F2E6 0%, #F2E8D8 100%) fixed; color: #181A1F; padding: 24px; }
  .wrap { max-width: 1120px; margin: 0 auto; }
  header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; border-bottom: 1px solid #DDD2C0; padding-bottom: 16px; margin-bottom: 20px; }
  h1 { margin: 0; font-family: Georgia, serif; font-size: 28px; color: #181A1F; }
  p { margin: 4px 0 0; color: #5B6472; font-size: 14px; }
  .print-btn { border: none; background: #181A1F; color: #fff; padding: 10px 16px; border-radius: 10px; font-weight: 700; cursor: pointer; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 12px; }
  .card { background: #FFFDF9; border: 1px solid #DDD2C0; border-radius: 14px; padding: 14px; break-inside: avoid; box-shadow: 0 14px 30px -10px rgba(56,40,20,0.13), 0 6px 12px -4px rgba(56,40,20,0.07), 0 1px 3px rgba(56,40,20,0.05), inset 0 1px 0 rgba(255,255,255,0.98); }
  .top { display: flex; justify-content: space-between; font-size: 11px; font-weight: 700; color: #5B6472; }
  .kanji { font-size: 46px; font-weight: 700; text-align: center; margin: 6px 0; line-height: 1.1; color: #181A1F; }
  .eng { font-size: 14px; font-weight: 700; text-align: center; color: #181A1F; }
  .ur { font-size: 12px; color: #2563EB; text-align: center; margin-top: 2px; font-weight: 600; }
  .rd { font-size: 12px; margin-top: 5px; color: #5B6472; }
  .rad { font-size: 11px; color: #5B6472; margin-top: 6px; padding-top: 6px; border-top: 1px solid #DDD2C0; }
  @media print { body { background: #fff; padding: 8px; } .print-btn { display: none; } .card { box-shadow: none; } }
</style>
</head>
<body>
  <div class="wrap">
    <header>
      <div>
        <h1>${escHtml(title)}</h1>
        <p>${subtitle}</p>
      </div>
      <button class="print-btn" onclick="window.print()">Print / Save PDF</button>
    </header>
    <div class="grid">${rows}</div>
  </div>
</body>
</html>`;
  triggerFileDownload(filename, html, 'text/html;charset=utf-8');
}

export function downloadLearnedSheet(
  kanjiList: KanjiEntry[],
  learnedChars: string[]
): void {
  const set = new Set(learnedChars);
  const picked = kanjiList.filter((k) => set.has(k.c));
  downloadPrintableKanjiBook(picked, {
    title: 'KanjiKaku — Learned Kanji Study Sheet',
    filename: 'kanjikaku-learned-sheet.html',
    subtitle: `${picked.length} Learned Kanji with English &amp; Roman Urdu meanings, readings, and radicals`,
  });
}

export function downloadProgressJson(payload: {
  kanjiList: KanjiEntry[];
  customWords: CompoundWord[];
  learnedChars: string[];
  srsMap: Record<string, SrsRecord>;
}): void {
  const out = {
    app: 'KanjiKaku',
    exportedAt: new Date().toISOString(),
    learnedChars: payload.learnedChars,
    customWords: payload.customWords,
    srsMap: payload.srsMap,
    kanjiCount: payload.kanjiList.length,
  };
  triggerFileDownload(
    'kanjikaku-backup.json',
    JSON.stringify(out, null, 2),
    'application/json;charset=utf-8'
  );
}

export function downloadOfflineHtml(payload: OfflinePayload): void {
  const compiledCss = collectCompiledCss();
  const embeddedData = escapeJsonForScript({
    kanji: payload.kanjiList,
    vocab: payload.vocabList,
    partners: payload.partnerMap,
    radicals: KANGXI_RADICALS,
    variantGloss: VARIANT_GLOSS,
    curatedVisuals: CURATED_KANJI_VISUALS,
    curatedStories: CURATED_STORIES,
    customWords: payload.customWords,
    learned: payload.learnedChars,
    srsMap: payload.srsMap || {},
    dark: payload.isDark,
    firebaseConfig,
    liveUrl:
      typeof window !== 'undefined' &&
      window.location &&
      /^https?:$/i.test(window.location.protocol)
        ? window.location.origin
        : '',
  });

  const html = `<!doctype html>
<html lang="en"${payload.isDark ? ' class="dark"' : ''}>
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>KanjiKaku — Japanese Kanji Stroke Order Dictionary (N5–N3)</title>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link
  href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400..700;1,9..40,400..700&family=IBM+Plex+Mono:wght@400;500;600&family=Lora:ital,wght@0,600;0,700;1,500&family=Noto+Sans+JP:wght@400;500;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap"
  rel="stylesheet"
/>
<style>
  :root {
    --font-serif: "Lora", Georgia, Cambria, serif;
    --font-display: "Plus Jakarta Sans", system-ui, -apple-system, sans-serif;
    --font-body: "DM Sans", system-ui, -apple-system, sans-serif;
    --font-jp: "Noto Sans JP", "Hiragino Sans", "Yu Gothic", sans-serif;
    --font-mono: "IBM Plex Mono", ui-monospace, SFMono-Regular, monospace;
    --bg: #F5EDE0;
    --surface: #FFFDF9;
    --surface-soft: #F7F1E7;
    --tile-bg: #FFFDF9;
    --tile-hover: #FFFFFF;
    --tile-border: #DDD2C0;
    --text: #181A1F;
    --accent: #2563EB;
    --teal: #5B6472;
    --teal-btn: #181A1F;
    --blue-outline: #2563EB;
    --muted: #5B6472;
    --border: #DDD2C0;
    --shadow: 0 22px 44px -14px rgba(56,40,20,0.14), 0 10px 20px -8px rgba(56,40,20,0.08), 0 2px 5px rgba(56,40,20,0.05), inset 0 1px 0 rgba(255,255,255,0.98);
    --tile-shadow: 0 14px 30px -10px rgba(56,40,20,0.13), 0 6px 12px -4px rgba(56,40,20,0.07), 0 1px 3px rgba(56,40,20,0.05), inset 0 1px 0 rgba(255,255,255,0.98);
  }
  html { scroll-behavior: smooth; }
  html.dark {
    --bg: #640D14;
    --surface: #22070A;
    --surface-soft: #2C080C;
    --tile-bg: #25080B;
    --tile-hover: #3A0D13;
    --tile-border: rgba(255, 120, 130, 0.24);
    --text: #FBF7F7;
    --accent: #FB7185;
    --teal: #DFC2C5;
    --teal-btn: #E11D48;
    --blue-outline: #FB7185;
    --muted: #DFC2C5;
    --border: #6E1821;
    --shadow: 0 22px 44px -14px rgba(10,0,2,0.72), 0 10px 20px -8px rgba(10,0,2,0.52), 0 2px 5px rgba(0,0,0,0.42), inset 0 1px 0 rgba(255,175,180,0.12);
    --tile-shadow: 0 14px 30px -10px rgba(10,0,2,0.68), 0 6px 12px -4px rgba(10,0,2,0.48), 0 1px 3px rgba(0,0,0,0.38), inset 0 1px 0 rgba(255,175,180,0.1);
  }
  body {
    margin: 0;
    font-family: var(--font-body);
    background-color: #F5EDE0;
    background-image: linear-gradient(180deg, #F8F2E6 0%, #F2E8D8 100%);
    background-attachment: fixed;
    color: var(--text);
    line-height: 1.5;
  }
  html.dark body {
    background-color: #640D14;
    background-image:
      radial-gradient(circle at 18% 10%, rgba(164, 24, 38, 0.42) 0%, transparent 48%),
      radial-gradient(circle at 85% 85%, rgba(130, 14, 24, 0.35) 0%, transparent 50%),
      linear-gradient(160deg, #640D14 0%, #46080D 52%, #260306 100%);
    background-attachment: fixed;
    color: #FBF7F7;
  }
  ::view-transition-old(root),
  ::view-transition-new(root) {
    animation-duration: 240ms;
    animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
    mix-blend-mode: normal;
  }
  html.theme-switching *,
  html.theme-switching *::before,
  html.theme-switching *::after {
    transition: none !important;
  }
  .hero-stroke-accent {
    background: linear-gradient(135deg, #1D4ED8 0%, #2563EB 52%, #0F172A 100%);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
  }
  html.dark .hero-stroke-accent {
    background: linear-gradient(135deg, #FFFDF9 0%, #FECDD3 55%, #FB7185 100%);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
  }
  .font-serif-editorial, .serif { font-family: var(--font-serif); }
  .font-display { font-family: var(--font-display); }
  .font-jp, .jp { font-family: var(--font-jp); }
  .font-mono-num { font-family: var(--font-mono); font-variant-numeric: tabular-nums; }
  .surface-card {
    background-color: #FFFDF9;
    border: 1px solid #DDD2C0;
    box-shadow: var(--shadow);
    transition: transform 160ms cubic-bezier(0.22, 1, 0.36, 1), border-color 160ms ease;
  }
  html.dark .surface-card {
    background: linear-gradient(160deg, #25080B 0%, #170507 100%);
    border: 1px solid rgba(255, 118, 128, 0.24);
    box-shadow: var(--shadow);
  }
  .kanji-card-idle {
    contain: layout style;
    background-color: #FFFDF9;
    border-color: #DDD2C0;
    box-shadow: var(--tile-shadow);
    transition: transform 160ms cubic-bezier(0.22, 1, 0.36, 1), border-color 160ms ease;
  }
  .kanji-card-idle:hover {
    transform: translateY(-2px);
    background-color: #FFFFFF;
    border-color: #60A5FA;
    box-shadow: 0 20px 36px -10px rgba(37,99,235,0.2), 0 8px 16px -6px rgba(56,40,20,0.1), 0 2px 5px rgba(37,99,235,0.08), inset 0 1px 0 #FFFFFF;
  }
  html.dark .kanji-card-idle {
    background: linear-gradient(160deg, #28090D 0%, #190508 100%);
    border-color: rgba(255, 120, 130, 0.24);
    box-shadow: var(--tile-shadow);
  }
  html.dark .kanji-card-idle:hover {
    transform: translateY(-2px);
    background: linear-gradient(160deg, #3A0D13 0%, #22070A 100%);
    border-color: #F87171;
    box-shadow: 0 20px 36px -10px rgba(239,68,68,0.34), 0 8px 16px -6px rgba(10,0,2,0.56), 0 2px 5px rgba(239,68,68,0.2), inset 0 1px 0 rgba(255,195,200,0.16);
  }
  .kanji-card-glow {
    contain: layout style;
    background: linear-gradient(155deg, #F5F9FF 0%, #E3EEFF 100%);
    border-color: #2563EB;
    box-shadow: 0 18px 36px -8px rgba(37,99,235,0.34), 0 8px 16px -6px rgba(37,99,235,0.2), 0 0 0 1.5px rgba(59,130,246,0.24), inset 0 1px 0 rgba(255,255,255,0.98);
    transition: transform 160ms cubic-bezier(0.22, 1, 0.36, 1), border-color 160ms ease;
  }
  .kanji-card-glow:hover {
    transform: translateY(-2px);
    background: linear-gradient(155deg, #F8FBFF 0%, #D9E8FF 100%);
    border-color: #1D4ED8;
    box-shadow: 0 22px 42px -8px rgba(37,99,235,0.42), 0 10px 18px -6px rgba(37,99,235,0.24), 0 0 0 2px rgba(37,99,235,0.3), inset 0 1px 0 #FFFFFF;
  }
  html.dark .kanji-card-glow {
    background: linear-gradient(155deg, #9E1624 0%, #640D14 55%, #46080E 100%);
    border-color: #FB7185;
    box-shadow: 0 18px 36px -8px rgba(244,63,94,0.44), 0 8px 16px -6px rgba(10,0,2,0.56), 0 0 0 1.5px rgba(251,113,133,0.35), inset 0 1px 0 rgba(255,210,214,0.26);
  }
  html.dark .kanji-card-glow:hover {
    transform: translateY(-2px);
    background: linear-gradient(155deg, #B51B2A 0%, #751018 55%, #510A11 100%);
    border-color: #FDA4AF;
    box-shadow: 0 22px 42px -8px rgba(251,113,133,0.5), 0 10px 18px -6px rgba(10,0,2,0.6), 0 0 0 2px rgba(253,164,175,0.42), inset 0 1px 0 rgba(255,224,226,0.32);
  }
  @media (prefers-reduced-motion: reduce) {
    html { scroll-behavior: auto; }
    ::view-transition-old(root), ::view-transition-new(root) { animation: none; }
    .surface-card, .kanji-card-idle, .kanji-card-glow { transition: none; }
    .kanji-card-idle:hover, .kanji-card-glow:hover { transform: none; }
  }
  .btn {
    border: 1px solid var(--border); background: var(--surface); color: var(--text);
    padding: 8px 14px; border-radius: 12px; font-size: 12px; font-weight: 600;
    cursor: pointer; white-space: nowrap; display: inline-flex; align-items: center; justify-content: center; gap: 6px;
    box-shadow: 0 6px 14px -4px rgba(56,40,20,0.1);
    transition: background-color .2s cubic-bezier(0.22,1,0.36,1), border-color .2s, color .2s, transform .15s;
  }
  html.dark .btn { box-shadow: 0 6px 14px -4px rgba(10,0,2,0.62); }
  .btn:hover:not(:disabled) { background: var(--tile-hover); }
  .btn:active:not(:disabled) { transform: scale(0.98); }
  .btn:disabled { opacity: 0.45; cursor: not-allowed; }
  .btn-primary {
    background: #181A1F; color: #FFFFFF; border-color: #181A1F;
  }
  .btn-primary:hover:not(:disabled) { background: #272A32; border-color: #272A32; }
  html.dark .btn-primary { background: linear-gradient(to right, #E11D48, #B91C1C); border-color: rgba(251,113,133,0.45); color: #FFFFFF; }
  html.dark .btn-primary:hover:not(:disabled) { background: linear-gradient(to right, #F43F5E, #DC2626); border-color: rgba(253,164,175,0.65); color: #FFFFFF; }
  .btn-teal {
    background: #181A1F; color: #FFFFFF; border-color: #181A1F;
  }
  .btn-teal:hover:not(:disabled) { background: #272A32; }
  html.dark .btn-teal { background: linear-gradient(to right, #E11D48, #B91C1C); border-color: rgba(251,113,133,0.45); color: #FFFFFF; }
  html.dark .btn-teal:hover:not(:disabled) { background: linear-gradient(to right, #F43F5E, #DC2626); color: #FFFFFF; }
  .btn-green {
    background: #2563EB; color: #FFFFFF; border-color: #2563EB;
  }
  .btn-green:hover:not(:disabled) { background: #1D4ED8; border-color: #1D4ED8; }
  html.dark .btn-green { background: linear-gradient(to right, #E11D48, #B91C1C); border-color: rgba(251,113,133,0.45); color: #FFFFFF; }
  html.dark .btn-green:hover:not(:disabled) { background: linear-gradient(to right, #F43F5E, #DC2626); color: #FFFFFF; }
  .btn-review {
    background: var(--surface); color: var(--text); border-color: var(--border);
  }
  .hero { text-align: center; max-width: 720px; margin: 0 auto 30px; }
  .hero h1 { font-size: 36px; line-height: 1.15; margin: 0 0 12px; }
  .hero p { color: var(--teal); margin: 0 0 20px; font-size: 16px; }
  .search-card {
    background: var(--surface); border: 1px solid var(--border);
    border-radius: 16px; padding: 16px; box-shadow: var(--shadow); text-align: left;
  }
  .search-wrap { position: relative; }
  .search-input {
    width: 100%; padding: 12px 38px 12px 14px; font-size: 15px; border-radius: 12px;
    border: 1px solid var(--border); background: var(--surface-soft); color: var(--text);
    outline: none; transition: border-color .2s, box-shadow .2s, background-color .2s;
  }
  .search-input:focus { border-color: var(--accent); box-shadow: 0 0 0 3px rgba(37,99,235,0.16); }
  html.dark .search-input:focus { border-color: #FB7185; box-shadow: 0 0 0 3px rgba(251,113,133,0.24); }
  .search-clr {
    position: absolute; right: 10px; top: 50%; transform: translateY(-50%);
    border: none; background: transparent; color: var(--muted); font-size: 15px; cursor: pointer; padding: 4px;
  }
  .tabs {
    display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px;
    background: #EDE3D3; padding: 4px; border-radius: 12px; margin-top: 12px; border: 1px solid var(--border);
  }
  html.dark .tabs { background: #2C080C; border-color: #6E1821; }
  .tab-btn {
    padding: 8px; border: none; border-radius: 8px; font-size: 13px; font-weight: 600;
    background: transparent; color: var(--teal); cursor: pointer; transition: all .2s;
  }
  .tab-btn.active { background: #FFFFFF; color: var(--text); box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
  html.dark .tab-btn.active { background: linear-gradient(to right, #E11D48, #B91C1C); color: #FFFFFF; }
  .toolbar-row {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    gap: 8px; margin-top: 12px;
  }
  .combine-strip {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px;
    margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--border); font-size: 12px;
  }
  .slot-pill {
    padding: 2px 9px; border-radius: 6px; background: var(--surface-soft); border: 1px solid var(--border);
    font-weight: 700; min-width: 28px; text-align: center;
  }
  .progress-wrap {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: center;
    gap: 16px; margin-bottom: 14px;
  }
  .progress-bar { width: 110px; height: 9px; background: var(--border); border-radius: 99px; overflow: hidden; }
  .progress-fill { height: 100%; background: var(--accent); }
  .kanji-grid {
    display: grid; grid-template-columns: repeat(auto-fill, minmax(92px, 1fr)); gap: 12px;
  }
  .kanji-tile {
    contain: layout style;
    position: relative; background: var(--tile-bg); border: 1px solid var(--tile-border);
    border-radius: 16px; padding: 24px 8px 12px; text-align: center; cursor: pointer;
    display: flex; flex-direction: column; align-items: center; gap: 4px;
    box-shadow: var(--tile-shadow);
    transition: transform 160ms cubic-bezier(0.22,1,0.36,1), border-color 160ms ease;
    user-select: none;
  }
  .kanji-tile:hover { transform: translateY(-2px); background: #FFFFFF; border-color: #60A5FA; box-shadow: 0 20px 36px -10px rgba(37,99,235,0.2), 0 8px 16px -6px rgba(56,40,20,0.1), 0 2px 5px rgba(37,99,235,0.08), inset 0 1px 0 #FFFFFF; }
  html.dark .kanji-tile { background: linear-gradient(160deg, #28090D 0%, #190508 100%); border-color: rgba(255,120,130,0.24); }
  html.dark .kanji-tile:hover { background: linear-gradient(160deg, #3A0D13 0%, #22070A 100%); border-color: #F87171; box-shadow: 0 20px 36px -10px rgba(239,68,68,0.34), 0 8px 16px -6px rgba(10,0,2,0.56), 0 2px 5px rgba(239,68,68,0.2), inset 0 1px 0 rgba(255,195,200,0.16); }
  .kanji-tile:active { transform: scale(0.985); }
  .kanji-tile.learned-tile {
    background: linear-gradient(155deg, #F5F9FF 0%, #E3EEFF 100%);
    border-color: #2563EB;
    box-shadow: 0 18px 36px -8px rgba(37,99,235,0.34), 0 8px 16px -6px rgba(37,99,235,0.2), 0 0 0 1.5px rgba(59,130,246,0.24), inset 0 1px 0 rgba(255,255,255,0.98);
  }
  html.dark .kanji-tile.learned-tile {
    background: linear-gradient(155deg, #9E1624 0%, #640D14 55%, #46080E 100%);
    border-color: #FB7185;
    box-shadow: 0 18px 36px -8px rgba(244,63,94,0.44), 0 8px 16px -6px rgba(10,0,2,0.56), 0 0 0 1.5px rgba(251,113,133,0.35), inset 0 1px 0 rgba(255,210,214,0.26);
  }
  .kanji-tile.selected-tile {
    border-color: #2563EB;
    background: linear-gradient(155deg, #F5F9FF 0%, #DCEBFF 100%);
    box-shadow: 0 18px 36px -8px rgba(37,99,235,0.42), 0 8px 16px -6px rgba(37,99,235,0.24), 0 0 0 2px rgba(37,99,235,0.28);
  }
  html.dark .kanji-tile.selected-tile {
    border-color: #FDA4AF;
    background: linear-gradient(155deg, #B51B2A 0%, #751018 55%, #510A11 100%);
    box-shadow: 0 18px 36px -8px rgba(251,113,133,0.5), 0 8px 16px -6px rgba(10,0,2,0.6), 0 0 0 2px rgba(253,164,175,0.42);
  }
  .kanji-char { font-size: 32px; font-weight: 500; line-height: 1.1; }
  .kanji-mean { font-size: 11px; color: var(--teal); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
  .kanji-lvl { font-size: 11px; font-weight: 700; }
  .check-btn {
    position: absolute; top: 6px; right: 6px; width: 22px; height: 22px;
    border-radius: 99px; border: 1px solid var(--border); background: var(--surface-soft);
    color: transparent; font-size: 12px; font-weight: 700; cursor: pointer;
    display: flex; align-items: center; justify-content: center;
  }
  .check-btn.learned { background: #2563EB; border-color: #2563EB; color: #fff; box-shadow: 0 4px 12px rgba(37,99,235,0.4); }
  html.dark .check-btn.learned { background: linear-gradient(135deg, #F43F5E, #B91C1C); border-color: #FB7185; color: #FFFFFF; box-shadow: 0 0 14px rgba(244,63,94,0.6); }
  .detail-wrap { max-width: 620px; margin: 0 auto; display: flex; flex-direction: column; gap: 16px; }
  .detail-hero { text-align: center; display: flex; flex-direction: column; align-items: center; gap: 10px; }
  .detail-big { font-size: 96px; font-weight: 700; line-height: 1; }
  .soft-card {
    background: var(--surface); border-radius: 16px; padding: 22px;
    box-shadow: var(--shadow); text-align: center; border: 1px solid var(--border);
  }
  html.dark .soft-card {
    background: linear-gradient(160deg, #25080B 0%, #170507 100%);
    border-color: rgba(255, 118, 128, 0.24);
  }
  .stroke-box {
    position: relative; width: 100%; max-width: 360px; aspect-ratio: 1; margin: 0 auto;
    background: var(--surface); border-radius: 16px; padding: 18px;
    border: 1px solid var(--border); box-shadow: var(--shadow); overflow: hidden;
  }
  html.dark .stroke-box {
    background: linear-gradient(160deg, #25080B 0%, #170507 100%);
    border-color: rgba(255, 118, 128, 0.24);
  }
  .stroke-pad-inner {
    position: relative; width: 100%; height: 100%; border-radius: 12px;
    background: #FFFDF9; border: 1px solid #DDD2C0; touch-action: none; cursor: crosshair;
  }
  html.dark .stroke-pad-inner { background: #22070A; border-color: #6E1821; }
  .pad-canvas {
    position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 10;
  }
  .radical-btn {
    width: 100%; background: var(--surface); border: 1px solid var(--border); border-radius: 14px;
    padding: 16px 22px; box-shadow: var(--shadow); color: var(--text);
    display: flex; align-items: center; justify-content: space-between; cursor: pointer;
    font-size: 15px; font-weight: 600; text-align: left; transition: transform .2s, background-color .2s;
  }
  html.dark .radical-btn { background: linear-gradient(160deg, #25080B 0%, #170507 100%); border-color: rgba(255,118,128,0.24); }
  .radical-btn:hover { background: var(--tile-hover); transform: translateY(-1px); }
  .view-tabs {
    display: inline-flex; align-items: center; gap: 4px; padding: 4px;
    background: #EDE3D3; border: 1px solid var(--border); border-radius: 10px;
  }
  html.dark .view-tabs { background: #2C080C; border-color: #6E1821; }
  .view-tab {
    padding: 6px 12px; border: none; border-radius: 8px; font-size: 12px; font-weight: 600;
    background: transparent; color: var(--muted); cursor: pointer; transition: all .2s;
  }
  .view-tab.active {
    background: #FFFFFF; color: var(--text); box-shadow: 0 1px 3px rgba(0,0,0,0.08);
  }
  html.dark .view-tab.active { background: linear-gradient(to right, #E11D48, #B91C1C); color: #FFFFFF; }
  .vocab-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 12px; }
  .vocab-card { background: var(--surface-soft); border: 1px solid var(--border); border-radius: 12px; padding: 16px; text-align: left; display: flex; flex-direction: column; justify-content: space-between; gap: 10px; }
  .chip {
    display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px;
    background: var(--surface-soft); border-radius: 6px; font-size: 12px; cursor: pointer;
    border: 1px solid var(--border); color: var(--text); margin: 3px 4px 0 0;
  }
  .modal-bg {
    position: fixed; inset: 0; background: rgba(0,0,0,0.58); backdrop-filter: blur(2px);
    display: flex; align-items: center; justify-content: center; padding: 16px; z-index: 40;
  }
  .modal {
    background: var(--surface); border: 1px solid var(--border); border-radius: 18px; padding: 22px; width: 100%; max-width: 480px;
    display: flex; flex-direction: column; gap: 12px; box-shadow: var(--shadow);
  }
  html.dark .modal { background: linear-gradient(160deg, #25080B 0%, #170507 100%); border-color: rgba(255,118,128,0.28); }
  .menu-btn {
    position: relative; width: 36px; height: 36px; border-radius: 8px;
    border: 1px solid var(--border); background: var(--surface); color: var(--text);
    display: inline-flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px;
    cursor: pointer; padding: 0;
  }
  .menu-line { width: 16px; height: 2px; background: currentColor; border-radius: 2px; display: block; }
  .menu-dot {
    position: absolute; top: -3px; right: -3px; width: 9px; height: 9px;
    border-radius: 99px; background: var(--accent); border: 2px solid var(--bg);
  }
  .drawer-bg {
    position: fixed; inset: 0; z-index: 50; background: rgba(0,0,0,0.55); display: flex;
  }
  .drawer-panel {
    width: 280px; max-width: 82vw; height: 100%; background: var(--bg);
    border-right: 1px solid var(--border); padding: 18px;
    display: flex; flex-direction: column; justify-content: space-between;
    box-shadow: 4px 0 24px rgba(0,0,0,0.22);
  }
  .nav-btn {
    width: 100%; border: 1px solid transparent; background: transparent; color: var(--teal);
    padding: 12px 14px; border-radius: 12px; font-size: 14px; font-weight: 700;
    cursor: pointer; display: flex; align-items: center; justify-content: space-between; text-align: left;
  }
  .nav-btn:hover { background: var(--surface); color: var(--text); }
  .nav-btn.active { background: var(--surface); color: var(--text); border-color: var(--border); box-shadow: 0 1px 4px rgba(0,0,0,0.06); }
  html.dark .nav-btn.active { background: #3D0D13; color: #FBF7F7; border-color: rgba(251,113,133,0.4); }
  .nav-btn.prac-btn { background: #EEF4FF; color: #2563EB; border-color: #BFDBFE; }
  html.dark .nav-btn.prac-btn { background: rgba(100,13,20,0.65); color: #FDA4AF; border-color: rgba(251,113,133,0.35); }
  .nav-btn.prac-btn.active { background: #2563EB; color: #FFFFFF; border-color: #2563EB; }
  html.dark .nav-btn.prac-btn.active { background: linear-gradient(to right, #E11D48, #B91C1C); color: #FFFFFF; border-color: rgba(251,113,133,0.5); }
  .due-badge {
    display: inline-flex; align-items: center; justify-content: center;
    padding: 2px 8px; border-radius: 99px; font-size: 11px; font-weight: 800;
    background: #2563EB; color: #FFFFFF;
  }
  html.dark .due-badge { background: #E11D48; color: #FFFFFF; }
  .btn-practice-blue {
    background: #181A1F; color: #FFFFFF; border-color: #181A1F;
  }
  .btn-practice-blue:hover:not(:disabled) { background: #272A32; border-color: #272A32; }
  html.dark .btn-practice-blue {
    background: linear-gradient(to right, #2563EB, #1D4ED8);
    border-color: #3B82F6;
    color: #FFFFFF;
    box-shadow: 0 6px 16px -4px rgba(37,99,235,0.45);
  }
  html.dark .btn-practice-blue:hover:not(:disabled) {
    background: linear-gradient(to right, #3B82F6, #2563EB);
    border-color: #60A5FA;
  }
  .quiz-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
  .quiz-opt {
    background: var(--tile-bg); border: 1px solid var(--tile-border);
    border-radius: 14px; padding: 18px 12px; text-align: center; cursor: pointer;
    color: var(--text); box-shadow: var(--tile-shadow); transition: transform .16s, border-color .16s;
  }
  .quiz-opt:hover { border-color: var(--accent); background: var(--tile-hover); }
  .quiz-opt.sel { border-color: #2563EB; background: #EEF4FF; box-shadow: 0 0 0 2px rgba(37,99,235,0.2); }
  html.dark .quiz-opt.sel { border-color: #3B82F6; background: rgba(23,37,84,0.78); color: #DBEAFE; box-shadow: 0 0 20px -4px rgba(59,130,246,0.42); }
  .quiz-opt.ok { border-color: #2563EB; background: #EEF4FF; color: #1D4ED8; }
  html.dark .quiz-opt.ok { border-color: #3B82F6; background: rgba(23,37,84,0.92); color: #DBEAFE; box-shadow: 0 0 24px -4px rgba(59,130,246,0.52); }
  .quiz-opt.bad { border-color: #EF4444; background: #FEE2E2; color: #991B1B; }
  html.dark .quiz-opt.bad { border-color: #EF4444; background: rgba(69,10,10,0.88); color: #FECACA; box-shadow: 0 0 20px -4px rgba(239,68,68,0.42); }
  .stat-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
  .stat-box { background: var(--surface-soft); border: 1px solid var(--border); border-radius: 12px; padding: 12px; text-align: center; }
  .mode-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
  @media (max-width: 600px) { .mode-grid { grid-template-columns: 1fr; } }
  .mode-card {
    background: var(--surface); border: 1px solid var(--border); border-radius: 16px;
    padding: 15px; text-align: left; cursor: pointer; color: var(--text);
    display: flex; align-items: flex-start; gap: 12px; box-shadow: var(--shadow);
    transition: transform .2s, border-color .2s, box-shadow .2s;
  }
  html.dark .mode-card { background: linear-gradient(160deg, #25080B 0%, #170507 100%); border-color: rgba(255,118,128,0.24); }
  .mode-card.active { border-color: #2563EB; box-shadow: 0 18px 36px -8px rgba(37,99,235,0.3), 0 0 0 2px rgba(37,99,235,0.18); }
  html.dark .mode-card.active { border-color: #FB7185; box-shadow: 0 18px 36px -8px rgba(244,63,94,0.4), 0 0 0 1px rgba(251,113,133,0.4); }
  .scope-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .scope-btn {
    border: 1px solid var(--border); border-radius: 12px; padding: 10px 8px; font-size: 12px; font-weight: 700;
    cursor: pointer; background: var(--surface-soft); color: var(--teal); text-align: center; transition: all .2s;
  }
  .scope-btn.active { background: #181A1F; color: #FFFFFF; border-color: #181A1F; }
  html.dark .scope-btn.active { background: linear-gradient(to right, #E11D48, #B91C1C); color: #FFFFFF; border-color: rgba(251,113,133,0.45); }
  .pick-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(72px, 1fr)); gap: 8px; max-height: 220px; overflow-y: auto; padding: 2px; }
  .pick-tile {
    position: relative; border-radius: 12px; border: 1px solid var(--tile-border);
    background: var(--tile-bg); color: var(--text); padding: 10px 4px; text-align: center;
    cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 2px;
  }
  .pick-tile.picked { background: #EEF4FF; border-color: #3B82F6; color: #181A1F; box-shadow: 0 4px 12px rgba(37,99,235,0.2); }
  html.dark .pick-tile.picked { background: rgba(100,13,20,0.7); border-color: #FB7185; color: #FBF7F7; }
  .anki-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
  .anki-btn {
    border-radius: 14px; border: 1px solid var(--border); padding: 12px 6px;
    display: flex; flex-direction: column; align-items: center; gap: 2px; cursor: pointer;
    font-weight: 700;
  }
  .anki-again { background: #FEE2E2; border-color: #FCA5A5; color: #991B1B; }
  .anki-hard { background: #FEF3C7; border-color: #FCD34D; color: #92400E; }
  .anki-good { background: #EEF4FF; border-color: #93C5FD; color: #1D4ED8; }
  .anki-easy { background: #ECFDF5; border-color: #6EE7B7; color: #047857; }
  html.dark .anki-again { background: rgba(127,29,29,0.55); border-color: #991B1B; color: #FECACA; }
  html.dark .anki-hard { background: rgba(120,53,15,0.55); border-color: #92400E; color: #FDE68A; }
  html.dark .anki-good { background: rgba(100,13,20,0.65); border-color: #FB7185; color: #FECDD3; }
  html.dark .anki-easy { background: rgba(185,28,28,0.45); border-color: #FDA4AF; color: #FFFFFF; }
  .tile-slot {
    min-width: 52px; min-height: 52px; border-radius: 12px; border: 2px dashed var(--border);
    display: inline-flex; align-items: center; justify-content: center;
    font-size: 28px; font-weight: 700; padding: 4px 10px; background: var(--surface-soft); color: var(--text);
  }
  .tile-slot.filled { border-style: solid; border-color: var(--accent); background: var(--surface); cursor: pointer; }
  .tile-slot.ok { border-style: solid; border-color: #2563EB; background: #EEF4FF; color: #1D4ED8; }
  html.dark .tile-slot.ok { border-style: solid; border-color: #3B82F6; background: rgba(23,37,84,0.88); color: #DBEAFE; box-shadow: 0 0 18px -4px rgba(59,130,246,0.45); }
  .tile-slot.bad { border-style: solid; border-color: #EF4444; background: #FEE2E2; color: #991B1B; }
  html.dark .tile-slot.bad { border-style: solid; border-color: #EF4444; background: rgba(69,10,10,0.88); color: #FECACA; }
  .tile-bank-btn {
    min-width: 52px; height: 52px; border-radius: 12px; border: 1px solid var(--tile-border);
    background: var(--tile-bg); color: var(--text); font-size: 26px; font-weight: 700;
    cursor: pointer; padding: 0 12px; box-shadow: var(--tile-shadow);
  }
  .tile-bank-btn:disabled { opacity: 0.28; cursor: default; }
  .match-cols { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
  .match-btn {
    border-radius: 12px; border: 1px solid var(--tile-border); background: var(--tile-bg);
    color: var(--text); padding: 12px 10px; cursor: pointer; font-weight: 700; text-align: center;
    box-shadow: var(--tile-shadow);
  }
  .match-btn.sel { border-color: #2563EB; background: #EEF4FF; box-shadow: 0 0 0 2px rgba(37,99,235,0.22); }
  html.dark .match-btn.sel { border-color: #3B82F6; background: rgba(23,37,84,0.82); color: #DBEAFE; box-shadow: 0 0 18px -4px rgba(59,130,246,0.42); }
  .match-btn.ok { border-color: #2563EB; background: #EEF4FF; color: #1D4ED8; opacity: 0.78; cursor: default; }
  html.dark .match-btn.ok { border-color: #3B82F6; background: rgba(23,37,84,0.8); color: #93C5FD; opacity: 0.9; cursor: default; }
  .match-btn.bad { border-color: #EF4444; background: #FEE2E2; color: #991B1B; }
  html.dark .match-btn.bad { border-color: #EF4444; background: rgba(69,10,10,0.88); color: #FECACA; }
  .shake { transform: translateX(5px); border-color: #F59E0B !important; }
  .hidden { display: none !important; }
</style>
<style id="compiled-tailwind-css">
${compiledCss}
</style>
</head>
<body class="bg-[#F5EDE0] text-[#181A1F] antialiased selection:bg-[#2563EB]/15 selection:text-[#181A1F]">
<div class="min-h-screen flex flex-col text-[#181A1F] dark:text-[#FBF7F7]">
<header class="sticky top-0 z-30 bg-[#FFFDF9]/90 dark:bg-[#22070A]/90 backdrop-blur-md border-b border-[#DDD2C0] dark:border-[#640D14]/75 shadow-[0_6px_22px_-8px_rgba(56,40,20,0.1)] dark:shadow-[0_6px_22px_-8px_rgba(10,0,2,0.65)]">
  <div class="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
    <div class="flex items-center gap-3 shrink-0">
      <button type="button" id="btn-menu" aria-label="Open navigation menu" class="relative inline-flex items-center justify-center w-9 h-9 rounded-xl text-[#181A1F] dark:text-[#FBF7F7] bg-[#FFFDF9] dark:bg-[#2C090D] border border-[#DDD2C0] dark:border-[#7A1C26]/75 hover:bg-white dark:hover:bg-[#3A0D13] shadow-[0_6px_14px_-4px_rgba(56,40,20,0.12)] dark:shadow-[0_6px_14px_-4px_rgba(10,0,2,0.65)] transition-all duration-200 cursor-pointer">
        <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/></svg>
        <span class="hidden absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#2563EB] dark:bg-[#F43F5E] ring-2 ring-[#FFFDF9] dark:ring-[#22070A]" id="menu-dot"></span>
      </button>
      <button type="button" id="btn-home" class="flex items-center gap-2.5 font-display text-lg font-extrabold tracking-tight text-[#181A1F] dark:text-[#FBF7F7] whitespace-nowrap shrink-0 cursor-pointer">
        <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" class="w-8 h-8 shadow-sm rounded-[9px]" aria-hidden="true">
          <defs>
            <linearGradient id="kk-seal-hdr-dark" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#E11D48"/><stop offset="55%" stop-color="#9F1239"/><stop offset="100%" stop-color="#640D14"/></linearGradient>
            <linearGradient id="kk-seal-hdr-light" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#1F242D"/><stop offset="100%" stop-color="#111318"/></linearGradient>
          </defs>
          <rect x="2" y="2" width="36" height="36" rx="10" class="fill-[url(#kk-seal-hdr-light)] dark:fill-[url(#kk-seal-hdr-dark)]"/>
          <rect x="4.5" y="4.5" width="31" height="31" rx="7.5" class="stroke-white/15 dark:stroke-[#FDA4AF]/30" stroke-width="1"/>
          <path d="M11.5 13.5H28.5" stroke="#FFFDF9" stroke-width="2.8" stroke-linecap="round"/>
          <path d="M20 9.5V29.5" stroke="#FFFDF9" stroke-width="2.8" stroke-linecap="round"/>
          <path d="M13 20.5H27" stroke="#FFFDF9" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M11.5 29.5C14.8 27.6 17.6 25 20 21.8C22.4 25 25.2 27.6 28.5 29.5" stroke="#FFFDF9" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="29.5" cy="10.5" r="2.6" class="fill-[#60A5FA] dark:fill-[#FDA4AF]"/>
        </svg>
        <span>Kanji<span class="text-[#2563EB] dark:text-[#FDA4AF]">Kaku</span></span>
      </button>
    </div>
    <div class="flex items-center shrink-0">
      <button type="button" id="btn-open-export" aria-label="Download Offline HTML" title="Download &amp; Backup Options" class="inline-flex items-center justify-center w-9 h-9 text-white bg-[#181A1F] hover:bg-[#272A32] dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] dark:hover:from-[#F43F5E] dark:hover:to-[#DC2626] rounded-xl shadow-[0_6px_14px_-4px_rgba(24,26,31,0.28)] dark:shadow-[0_6px_14px_-4px_rgba(225,29,72,0.45)] transition-transform duration-150 shrink-0 cursor-pointer">
        <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
      </button>
    </div>
  </div>
</header>
<div class="drawer-bg hidden fixed inset-0 z-50 flex" id="sidebar-drawer" role="dialog" aria-modal="true" aria-label="Sidebar Navigation">
  <div class="fixed inset-0 bg-black/55 backdrop-blur-[2px]" id="drawer-backdrop"></div>
  <aside class="relative z-10 w-72 max-w-[82vw] h-full bg-[#F5EDE0] dark:bg-gradient-to-b dark:from-[#2C080C] dark:to-[#180507] border-r border-[#DDD2C0] dark:border-[#640D14] shadow-2xl flex flex-col justify-between p-5">
    <div class="flex flex-col gap-6">
      <div class="flex items-center justify-between pb-3 border-b border-[#DDD2C0] dark:border-[#640D14]">
        <div class="flex items-center gap-2.5 font-display text-lg font-extrabold tracking-tight text-[#181A1F] dark:text-[#FBF7F7]">
          <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" class="w-7 h-7 rounded-[8px]" aria-hidden="true">
            <defs>
              <linearGradient id="kk-seal-drw-dark" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#E11D48"/><stop offset="55%" stop-color="#9F1239"/><stop offset="100%" stop-color="#640D14"/></linearGradient>
              <linearGradient id="kk-seal-drw-light" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#1F242D"/><stop offset="100%" stop-color="#111318"/></linearGradient>
            </defs>
            <rect x="2" y="2" width="36" height="36" rx="10" class="fill-[url(#kk-seal-drw-light)] dark:fill-[url(#kk-seal-drw-dark)]"/>
            <rect x="4.5" y="4.5" width="31" height="31" rx="7.5" class="stroke-white/15 dark:stroke-[#FDA4AF]/30" stroke-width="1"/>
            <path d="M11.5 13.5H28.5" stroke="#FFFDF9" stroke-width="2.8" stroke-linecap="round"/>
            <path d="M20 9.5V29.5" stroke="#FFFDF9" stroke-width="2.8" stroke-linecap="round"/>
            <path d="M13 20.5H27" stroke="#FFFDF9" stroke-width="2.4" stroke-linecap="round"/>
            <path d="M11.5 29.5C14.8 27.6 17.6 25 20 21.8C22.4 25 25.2 27.6 28.5 29.5" stroke="#FFFDF9" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
            <circle cx="29.5" cy="10.5" r="2.6" class="fill-[#60A5FA] dark:fill-[#FDA4AF]"/>
          </svg>
          <span>Kanji<span class="text-[#2563EB] dark:text-[#FDA4AF]">Kaku</span></span>
        </div>
        <button type="button" id="btn-close-menu" aria-label="Close navigation menu" class="p-1.5 rounded-lg text-[#5B6472] hover:text-[#181A1F] dark:text-[#DFC2C5] dark:hover:text-[#FBF7F7] hover:bg-white dark:hover:bg-[#3A0D13] transition-colors cursor-pointer">
          <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        </button>
      </div>
      <nav class="flex flex-col gap-2" aria-label="Sidebar menu">
        <button type="button" class="nav-btn active w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 cursor-pointer" id="nav-home">
          <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>
          <span>Home</span>
        </button>
        <button type="button" class="nav-btn w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 cursor-pointer" id="nav-kanji">
          <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/></svg>
          <span>Kanji</span>
        </button>
        <button type="button" class="nav-btn prac-btn w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 cursor-pointer" id="nav-practice">
          <span class="flex items-center gap-3"><svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15.707 21.293a1 1 0 0 1-1.414 0l-1.586-1.586a1 1 0 0 1 0-1.414l5.586-5.586a1 1 0 0 1 1.414 0l1.586 1.586a1 1 0 0 1 0 1.414z"/><path d="m18 13-1.375-6.874a1 1 0 0 0-.746-.776L3.235 2.028a1 1 0 0 0-1.207 1.207L5.35 15.879a1 1 0 0 0 .776.746L13 18"/><path d="m2.3 2.3 7.286 7.286"/><circle cx="11" cy="11" r="2"/></svg><span>Practice</span></span>
          <span class="due-badge px-2 py-0.5 text-[11px] font-mono-num font-bold rounded-full leading-none" id="nav-due">0</span>
        </button>
        <button type="button" class="nav-btn w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 cursor-pointer" id="nav-srs">
          <span class="flex items-center gap-3"><svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg><span>Review SRS</span></span>
          <span class="due-badge px-2 py-0.5 text-[11px] font-mono-num font-bold rounded-full leading-none" id="nav-srs-due">0</span>
        </button>
      </nav>
    </div>
    <div class="flex flex-col gap-3">
      <div class="surface-card rounded-2xl p-3.5 flex flex-col gap-2.5" id="side-auth-card"></div>
      <div class="surface-card rounded-2xl p-4 flex flex-col gap-2">
        <div class="flex items-center justify-between text-xs font-semibold text-[#181A1F] dark:text-[#FBF7F7]"><span>JLPT N5–N3 Progress</span><span class="font-mono-num text-[#2563EB] dark:text-[#FDA4AF]" id="side-ppct">0%</span></div>
        <div class="w-full h-2 bg-[#E5DAC8] dark:bg-[#2E090D] rounded-full overflow-hidden"><div class="h-full bg-[#2563EB] dark:bg-gradient-to-r dark:from-[#FB7185] dark:to-[#E11D48] rounded-full transition-all duration-300" id="side-pbar" style="width:0%"></div></div>
        <div class="text-[11px] text-[#5B6472] dark:text-[#DFC2C5] font-mono-num" id="side-ptxt">0 learned</div>
      </div>
    </div>
  </aside>
</div>
<main class="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col gap-6">
  <div class="flex flex-wrap items-center justify-end gap-2.5">
    <span id="top-auth-slot" class="inline-flex items-center"></span>
    <button type="button" id="btn-theme" class="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#181A1F] dark:text-[#FBF7F7] bg-[#FFFDF9] dark:bg-[#25080B] border border-[#DDD2C0] dark:border-[#7A1C26]/75 hover:bg-white dark:hover:bg-[#3A0D13] rounded-xl shadow-[0_8px_18px_-6px_rgba(56,40,20,0.12)] dark:shadow-[0_8px_18px_-6px_rgba(10,0,2,0.65)] transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer">Dark Mode</button>
    <button type="button" id="btn-open-add" class="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#181A1F] hover:bg-[#272A32] dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] dark:hover:from-[#F43F5E] dark:hover:to-[#DC2626] rounded-xl shadow-[0_8px_18px_-6px_rgba(24,26,31,0.28)] dark:shadow-[0_8px_18px_-6px_rgba(225,29,72,0.45)] transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer">+ Add Word</button>
  </div>
  <div id="auth-err-banner" class="hidden rounded-xl border border-red-300 dark:border-[#FB7185]/45 bg-red-50 dark:bg-[#3A0C12] px-4 py-2.5 text-xs text-red-700 dark:text-rose-200 flex items-center justify-between gap-3">
    <span id="auth-err-txt"></span>
    <button type="button" id="auth-err-close" aria-label="Dismiss sign-in error" class="p-1 rounded hover:bg-red-100 dark:hover:bg-[#4A1016] cursor-pointer">✕</button>
  </div>
  <div id="app"></div>
</main>
<footer class="border-t border-[#DDD2C0] dark:border-[#640D14]/75 bg-[#FFFDF9]/85 dark:bg-[#22070A]/90 mt-10">
  <div class="max-w-[1280px] mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-[#5B6472] dark:text-[#DFC2C5]">
    <span>KanjiKaku · 650 JLPT N5–N3 Kanji Dictionary</span>
    <span>Stroke diagrams from KanjiVG · Vocabulary strictly N5–N3</span>
  </div>
</footer>
<div class="modal-bg hidden" id="add-modal">
  <div class="modal">
    <h3 class="font-serif-editorial text-xl font-bold m-0">Add Custom Compound Word</h3>
    <input class="search-input font-jp" id="add-w" placeholder="Kanji word (e.g. 水道, 日本)" />
    <input class="search-input font-jp" id="add-r" placeholder="Reading (e.g. すいどう)" />
    <input class="search-input" id="add-m" placeholder="Meaning (e.g. Water supply)" />
    <input class="search-input" id="add-n" placeholder="Conceptual story / note (optional)" />
    <div class="flex justify-end gap-2">
      <button class="btn" id="btn-cancel-add">Cancel</button>
      <button class="btn btn-primary" id="btn-save-add">Save Word</button>
    </div>
  </div>
</div>
<div class="modal-bg hidden" id="review-modal">
  <div class="modal" id="review-modal-body" style="max-width:460px"></div>
</div>
<div class="modal-bg hidden" id="export-modal">
  <div class="modal" style="max-width:560px">
    <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px">
      <div>
        <div style="font-size:12px;color:var(--teal);font-weight:600">Export &amp; Offline Browser Use</div>
        <h3 class="font-serif-editorial text-xl font-bold" style="margin:2px 0 0">Download Program &amp; Backup</h3>
      </div>
      <button type="button" class="btn" id="exp-close" style="padding:6px 10px">✕</button>
    </div>
    <div style="display:flex;flex-direction:column;gap:10px;margin-top:4px">
      <div class="soft-card" id="exp-pwa-card" style="display:flex;align-items:center;justify-content:space-between;gap:12px;text-align:left;padding:14px">
        <div><strong style="font-size:14px">Install KanjiKaku App (PWA)</strong><div style="font-size:12px;color:var(--teal);margin-top:2px">Install as an offline Phone/PC app that keeps Google Login &amp; cloud SRS sync active.</div></div>
        <a class="btn btn-primary" id="exp-pwa-link" href="#" target="_blank" rel="noopener noreferrer" style="white-space:nowrap;text-decoration:none">Open PWA App</a>
      </div>
      <div class="soft-card" style="display:flex;align-items:center;justify-content:space-between;gap:12px;text-align:left;padding:14px">
        <div><strong style="font-size:14px">Full Offline Interactive App (.html)</strong><div style="font-size:12px;color:var(--teal);margin-top:2px">Save a fresh HTML copy with your current ticked Kanji, SRS &amp; saved words embedded.</div></div>
        <button type="button" class="btn" id="exp-html" style="white-space:nowrap">Download HTML</button>
      </div>
      <div class="soft-card" style="display:flex;align-items:center;justify-content:space-between;gap:12px;text-align:left;padding:14px">
        <div><strong style="font-size:14px">Printable Kanji Book (.html)</strong><div style="font-size:12px;color:var(--teal);margin-top:2px">Printable dictionary of all N5–N3 Kanji with English &amp; Roman Urdu meanings.</div></div>
        <button type="button" class="btn" id="exp-book" style="white-space:nowrap">Save Book</button>
      </div>
      <div class="soft-card" style="display:flex;align-items:center;justify-content:space-between;gap:12px;text-align:left;padding:14px">
        <div><strong style="font-size:14px" id="exp-sheet-title">Learned Kanji Study Sheet (0)</strong><div style="font-size:12px;color:var(--teal);margin-top:2px">Export your ticked/learned Kanji into a focused study sheet.</div></div>
        <button type="button" class="btn" id="exp-sheet" style="white-space:nowrap">Save Sheet</button>
      </div>
      <div class="soft-card" style="display:flex;align-items:center;justify-content:space-between;gap:12px;text-align:left;padding:14px;flex-wrap:wrap">
        <div style="flex:1;min-width:180px"><strong style="font-size:14px">Progress Backup &amp; Restore (.json)</strong><div style="font-size:12px;color:var(--teal);margin-top:2px">Backup or restore your ticked Kanji, custom words &amp; SRS schedule.</div></div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button type="button" class="btn" id="exp-json" style="white-space:nowrap">Export JSON</button>
          <button type="button" class="btn" id="exp-import-btn" style="white-space:nowrap">Restore JSON</button>
          <input type="file" id="exp-import-file" accept=".json,application/json" class="hidden" />
        </div>
      </div>
    </div>
  </div>
</div>
</div>
<script id="__DATA__" type="application/json">${embeddedData}</script>
<script>
(function(){
  const DATA = JSON.parse(document.getElementById('__DATA__').textContent);
  try{ const savedD = localStorage.getItem('ka_off_dark'); if(savedD==='1') document.documentElement.classList.add('dark'); else if(savedD==='0') document.documentElement.classList.remove('dark'); }catch(e){}
  const kMap = new Map(DATA.kanji.map(k => [k.c, k]));
  let learned = new Set(JSON.parse(localStorage.getItem('ka_off_learned') || 'null') || DATA.learned || []);
  let customWords = JSON.parse(localStorage.getItem('ka_off_words') || 'null') || DATA.customWords || [];
  let srsMap = JSON.parse(localStorage.getItem('ka_off_srs') || 'null') || DATA.srsMap || {};
  let authUser = null, authBusy = false, authError = '', fbApi = null, cloudUnsub = null, applyingRemote = false;
  let state = {
    view: 'home', char: '日', wordIdx: 0, q: '', level: 'ALL', unlearnedOnly: false,
    combineMode: false, slot1: '', slot2: '', speed: 1, muted: false,
    detStageMode: 'animate', detShowGuide: true, detDrawn: [], detStep: -1, detPlaying: false, detAnimIdx: 0, detAnimProg: 0, detTotal: 0, wordLvFilter: 'ALL',
    pChar: '', pStage: 1, pStroke: 0, pRounds: 0, pDone: false, pMistakes: 0, pPeek: false,
    pMsg: 'Start at the glowing dot and trace along the highlighted stroke.', pType: 'idle', pLoopTimer: null,
    revIdx: 0, revReveal: false,
    hubScreen: 'lobby', hubMode: 'anki', hubSource: 'due_all', hubRandCnt: 8, hubSelChars: [], hubDir: 'kanji_front', hubWriteGuide: 'faint',
    hubQueue: [], hubIdx: 0, hubFlipped: false, hubSel: null, hubStatus: 'idle', hubOk: 0, hubTot: 0, hubSummary: [],
    hubStroke: 0, hubMistakes: 0, hubPeek: false, hubTrick: false, hubMsg: 'Trace or write the Kanji strokes in order.',
    duoHearts: 5, duoXp: 0, duoStreak: 0, duoPlaced: [], duoMatchLeft: null, duoMatched: [], duoMatchBad: null,
    srsScreen: 'overview', srsQueue: [], srsIdx: 0, srsFlipped: false, srsOk: 0, srsTot: 0, srsSummary: []
  };
  let rafId = null;
  let detPauseTimer = null;
  let detBootTimer = null;
  let actx = null;
  let cachedJpVoice = null;
  let speakTimer = null;
  let speakSeq = 0;

  function pickJpVoice(){
    if(!('speechSynthesis' in window)) return null;
    const vs = window.speechSynthesis.getVoices() || [];
    const jp = vs.filter(v => v.lang && v.lang.toLowerCase().startsWith('ja'));
    if(!jp.length) return null;
    const pref = ['google 日本語','microsoft nanami','nanami','kyoko','otoya','haruka','ayumi','ichiro','sayaka','siri'];
    let best = jp[0], bestS = -1;
    jp.forEach(v => {
      const nm = (v.name||'').toLowerCase();
      let sc = (v.lang||'').toLowerCase()==='ja-jp' ? 5 : 2;
      if(!v.localService) sc += 3;
      const pi = pref.findIndex(p => nm.includes(p));
      if(pi !== -1) sc += 30 - pi;
      if(/natural|neural|online|premium|enhanced/.test(nm)) sc += 10;
      if(sc > bestS){ bestS = sc; best = v; }
    });
    cachedJpVoice = best;
    return best;
  }
  if('speechSynthesis' in window){
    pickJpVoice();
    if(typeof window.speechSynthesis.addEventListener === 'function'){
      window.speechSynthesis.addEventListener('voiceschanged', () => { cachedJpVoice = null; pickJpVoice(); });
    }
  }

  function saveLearned(){ try{ localStorage.setItem('ka_off_learned', JSON.stringify(Array.from(learned))); }catch(e){} pushCloudSync(); }
  function saveWords(){ try{ localStorage.setItem('ka_off_words', JSON.stringify(customWords)); }catch(e){} pushCloudSync(); }
  function saveSrs(){ try{ localStorage.setItem('ka_off_srs', JSON.stringify(srsMap)); }catch(e){} pushCloudSync(); }
  const gIconSvg = '<svg viewBox="0 0 24 24" class="w-3.5 h-3.5 shrink-0" aria-hidden="true"><path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"/><path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"/></svg>';
  function getSyncSnap(){
    return {
      learnedChars: Array.from(learned).slice(0, 700),
      srsMap: srsMap || {},
      customWords: Array.isArray(customWords) ? customWords.slice(0, 200) : [],
      theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light'
    };
  }
  function mergeSrsRemote(loc, rem){
    const out = Object.assign({}, rem || {});
    Object.keys(loc || {}).forEach(k => {
      const a = loc[k], b = out[k];
      if(!b){ out[k] = a; return; }
      if((a.reps||0) > (b.reps||0)) out[k] = a;
      else if((a.reps||0) === (b.reps||0)){
        if((a.lastSeenAt||0) > (b.lastSeenAt||0) || ((a.lastSeenAt||0) === (b.lastSeenAt||0) && (a.dueAt||0) > (b.dueAt||0))) out[k] = a;
      }
    });
    return out;
  }
  function mergePayload(loc, rem){
    const lSet = new Set([...(rem.learnedChars||[]), ...(loc.learnedChars||[])]);
    const wSeen = new Set(), wOut = [];
    [...(loc.customWords||[]), ...(rem.customWords||[])].forEach(w => {
      if(!w || !w.w) return;
      const sig = w.w+'::'+(w.r||w.w);
      if(!wSeen.has(sig)){ wSeen.add(sig); wOut.push(w); }
    });
    return {
      learnedChars: Array.from(lSet).slice(0, 700),
      srsMap: mergeSrsRemote(loc.srsMap||{}, rem.srsMap||{}),
      customWords: wOut.slice(0, 200),
      theme: rem.theme === 'dark' ? 'dark' : 'light'
    };
  }
  function applyRemotePayload(p){
    applyingRemote = true;
    try{
      learned = new Set(p.learnedChars || []);
      srsMap = p.srsMap || {};
      customWords = p.customWords || [];
      try{
        localStorage.setItem('ka_off_learned', JSON.stringify(Array.from(learned)));
        localStorage.setItem('ka_off_srs', JSON.stringify(srsMap));
        localStorage.setItem('ka_off_words', JSON.stringify(customWords));
        localStorage.setItem('ka_off_dark', p.theme==='dark'?'1':'0');
      }catch(e){}
      if(p.theme==='dark') document.documentElement.classList.add('dark');
      else document.documentElement.classList.remove('dark');
      updateThemeBtn();
      render();
    } finally { applyingRemote = false; }
  }
  function pushCloudSync(){
    if(applyingRemote || !fbApi || !authUser) return;
    const snap = getSyncSnap();
    const ref = fbApi.doc(fbApi.db, 'users', authUser.uid, 'sync', 'state');
    fbApi.updateDoc(ref, Object.assign({}, snap, { updatedAt: fbApi.serverTimestamp() })).catch(() => {
      fbApi.setDoc(ref, Object.assign({ uid: authUser.uid }, snap, { createdAt: fbApi.serverTimestamp(), updatedAt: fbApi.serverTimestamp() })).catch(()=>{});
    });
  }
  async function ensureFbSdk(){
    if(fbApi) return fbApi;
    if(!DATA.firebaseConfig || !DATA.firebaseConfig.apiKey) throw new Error('Firebase config missing.');
    if(window.location.protocol === 'file:') throw new Error('Google Sign-In is blocked by browsers on file:// local files. Open via http://localhost'+(DATA.liveUrl?' or '+DATA.liveUrl:'')+' to sign in, or use Backup & Restore JSON in the Download menu.');
    if(navigator.onLine === false) throw new Error('Internet connection is required for Google Sign-In.');
    const [appMod, authMod, fsMod] = await Promise.all([
      import('https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js'),
      import('https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js'),
      import('https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js')
    ]);
    const app = appMod.getApps().length ? appMod.getApp() : appMod.initializeApp(DATA.firebaseConfig);
    const auth = authMod.getAuth(app);
    const provider = new authMod.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const db = fsMod.getFirestore(app, DATA.firebaseConfig.firestoreDatabaseId);
    fbApi = Object.assign({ app, auth, provider, db }, authMod, fsMod);
    fbApi.onAuthStateChanged(auth, async (u) => {
      if(cloudUnsub){ cloudUnsub(); cloudUnsub = null; }
      authUser = u || null;
      updateAuthUi();
      if(!u) return;
      try{
        const uRef = fbApi.doc(db, 'users', u.uid);
        const uSnap = await fbApi.getDoc(uRef);
        const prof = { email:(u.email||'').trim(), displayName:(u.displayName||'').trim(), photoURL:(u.photoURL||'').trim() };
        if(!uSnap.exists()) await fbApi.setDoc(uRef, Object.assign({ uid:u.uid }, prof, { createdAt:fbApi.serverTimestamp(), updatedAt:fbApi.serverTimestamp() }));
        else await fbApi.updateDoc(uRef, Object.assign({}, prof, { updatedAt:fbApi.serverTimestamp() }));
        const sRef = fbApi.doc(db, 'users', u.uid, 'sync', 'state');
        const sSnap = await fbApi.getDoc(sRef);
        if(!sSnap.exists()){
          await fbApi.setDoc(sRef, Object.assign({ uid:u.uid }, getSyncSnap(), { createdAt:fbApi.serverTimestamp(), updatedAt:fbApi.serverTimestamp() }));
        } else {
          const merged = mergePayload(getSyncSnap(), sSnap.data()||{});
          applyRemotePayload(merged);
          await fbApi.updateDoc(sRef, Object.assign({}, merged, { updatedAt:fbApi.serverTimestamp() }));
        }
        let first = true;
        cloudUnsub = fbApi.onSnapshot(sRef, (snap) => {
          if(first){ first=false; return; }
          if(snap.metadata.hasPendingWrites || !snap.exists()) return;
          applyRemotePayload(snap.data()||{});
        });
      }catch(err){ authError = (err && err.message) ? err.message : 'Cloud sync error.'; updateAuthUi(); }
    });
    return fbApi;
  }
  async function handleGoogleSignIn(){
    if(authBusy) return;
    authBusy = true; authError = ''; updateAuthUi();
    try{
      const api = await ensureFbSdk();
      await api.signInWithPopup(api.auth, api.provider);
    }catch(err){
      const msg = (err && err.message) ? err.message : String(err||'');
      if(msg.includes('unauthorized-domain')) authError = 'This domain is not allowlisted for Google Sign-In. Open '+(DATA.liveUrl||'the web app')+' or use Backup & Restore JSON.';
      else if(!msg.includes('popup-closed-by-user') && !msg.includes('cancelled-popup-request')) authError = msg || 'Google Sign-In failed.';
    } finally { authBusy = false; updateAuthUi(); }
  }
  async function handleGoogleSignOut(){
    try{
      if(cloudUnsub){ cloudUnsub(); cloudUnsub = null; }
      if(fbApi) await fbApi.signOut(fbApi.auth);
    }catch(e){}
    authUser = null; updateAuthUi();
  }
  function updateAuthUi(){
    const topSlot = document.getElementById('top-auth-slot');
    const sideCard = document.getElementById('side-auth-card');
    const errB = document.getElementById('auth-err-banner');
    const errT = document.getElementById('auth-err-txt');
    if(errB && errT){
      if(authError){ errT.textContent = authError; errB.classList.remove('hidden'); }
      else errB.classList.add('hidden');
    }
    if(topSlot){
      if(authUser){
        const nm = (authUser.displayName ? authUser.displayName.split(' ')[0] : '') || authUser.email || 'Account';
        const init = nm[0].toUpperCase();
        topSlot.innerHTML =
          '<div class="inline-flex items-center gap-2 pl-1.5 pr-2 py-1 text-xs font-semibold text-[#181A1F] dark:text-[#FBF7F7] bg-[#FFFDF9] dark:bg-[#25080B] border border-[#DDD2C0] dark:border-[#7A1C26]/75 rounded-xl shadow-[0_8px_18px_-6px_rgba(56,40,20,0.12)] dark:shadow-[0_8px_18px_-6px_rgba(10,0,2,0.65)] whitespace-nowrap shrink-0">' +
            (authUser.photoURL ? '<img src="'+esc(authUser.photoURL)+'" alt="" referrerpolicy="no-referrer" class="w-6 h-6 rounded-lg object-cover shrink-0" />' : '<span class="w-6 h-6 rounded-lg bg-[#2563EB] dark:bg-[#E11D48] text-white text-[11px] font-bold flex items-center justify-center shrink-0">'+esc(init)+'</span>') +
            '<span class="max-w-[130px] truncate">'+esc(nm)+'</span>' +
            '<button type="button" id="top-btn-signout" title="Sign out of Google sync" aria-label="Sign out" class="p-1 rounded-lg text-[#5B6472] hover:text-[#181A1F] dark:text-[#DFC2C5] dark:hover:text-[#FBF7F7] hover:bg-[#F5EDE0] dark:hover:bg-[#3A0D13] transition-colors cursor-pointer">⎋</button>' +
          '</div>';
        const so = document.getElementById('top-btn-signout');
        if(so) so.onclick = handleGoogleSignOut;
      } else {
        topSlot.innerHTML = '<button type="button" id="top-btn-signin" '+(authBusy?'disabled':'')+' class="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#181A1F] dark:text-[#FBF7F7] bg-[#FFFDF9] dark:bg-[#25080B] border border-[#DDD2C0] dark:border-[#7A1C26]/75 hover:bg-white dark:hover:bg-[#3A0D13] disabled:opacity-60 rounded-xl shadow-[0_8px_18px_-6px_rgba(56,40,20,0.12)] dark:shadow-[0_8px_18px_-6px_rgba(10,0,2,0.65)] transition-transform duration-150 whitespace-nowrap shrink-0 cursor-pointer">'+gIconSvg+'<span>'+(authBusy?'Signing in...':'Google Sign In')+'</span></button>';
        const si = document.getElementById('top-btn-signin');
        if(si) si.onclick = handleGoogleSignIn;
      }
    }
    if(sideCard){
      if(authUser){
        const nm = authUser.displayName || 'Google Account';
        const init = (nm || authUser.email || 'U')[0].toUpperCase();
        sideCard.innerHTML =
          '<div class="flex items-center gap-2.5 min-w-0">' +
            (authUser.photoURL ? '<img src="'+esc(authUser.photoURL)+'" alt="" referrerpolicy="no-referrer" class="w-8 h-8 rounded-full border border-[#DDD2C0] dark:border-[#FB7185]/45 shrink-0 object-cover" />' : '<div class="w-8 h-8 rounded-full bg-[#2563EB] dark:bg-[#E11D48] text-white text-xs font-bold flex items-center justify-center shrink-0">'+esc(init)+'</div>') +
            '<div class="min-w-0 flex-1"><div class="text-xs font-bold text-[#181A1F] dark:text-[#FBF7F7] truncate">'+esc(nm)+'</div><div class="text-[11px] text-[#5B6472] dark:text-[#DFC2C5] truncate">'+esc(authUser.email||'')+'</div></div>' +
          '</div>' +
          '<button type="button" id="side-btn-signout" class="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-[#F7F1E7] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] text-[#181A1F] dark:text-[#FBF7F7] hover:bg-white dark:hover:bg-[#3A0D13] transition-colors cursor-pointer">Sign Out</button>';
        const sso = document.getElementById('side-btn-signout');
        if(sso) sso.onclick = handleGoogleSignOut;
      } else {
        sideCard.innerHTML =
          '<div class="text-[11px] text-[#5B6472] dark:text-[#DFC2C5] leading-snug">Sign in with Google to sync ticked Kanji &amp; SRS across devices.</div>' +
          '<button type="button" id="side-btn-signin" '+(authBusy?'disabled':'')+' class="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-bold rounded-xl bg-[#FFFDF9] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#7A1C26]/75 text-[#181A1F] dark:text-[#FBF7F7] hover:bg-white dark:hover:bg-[#3A0D13] disabled:opacity-60 transition-colors cursor-pointer">'+gIconSvg+'<span>'+(authBusy?'Signing in...':'Sign in with Google')+'</span></button>';
        const ssi = document.getElementById('side-btn-signin');
        if(ssi) ssi.onclick = handleGoogleSignIn;
      }
    }
  }
  function esc(s){ return String(s||'').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }
  function topZero(){
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    requestAnimationFrame(() => { window.scrollTo(0, 0); document.documentElement.scrollTop = 0; });
  }
  function unlockAudio(){
    try{
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if(Ctx){ if(!actx) actx = new Ctx(); if(actx.state==='suspended') actx.resume().catch(()=>{}); }
      if('speechSynthesis' in window){
        if(!cachedJpVoice) pickJpVoice();
        if(window.speechSynthesis.paused) window.speechSynthesis.resume();
      }
    }catch(e){}
  }
  function tone(freq, dur, off, type, vol){
    if(state.muted) return;
    try{
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if(!Ctx) return;
      if(!actx) actx = new Ctx();
      if(actx.state==='suspended') actx.resume().catch(()=>{});
      const t = actx.currentTime + (off||0);
      const o = actx.createOscillator();
      const g = actx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol||0.09, t+0.014);
      g.gain.exponentialRampToValueAtTime(0.0001, t+dur);
      o.connect(g); g.connect(actx.destination);
      o.start(t); o.stop(t+dur+0.025);
    }catch(e){}
  }
  function sndTap(){ tone(520, 0.045, 0, 'sine', 0.04); }
  function sndOk(){ tone(523.25, 0.12, 0, 'sine', 0.09); tone(659.25, 0.13, 0.07, 'sine', 0.09); tone(783.99, 0.22, 0.14, 'sine', 0.105); }
  function sndBad(){ tone(261.63, 0.13, 0, 'sine', 0.085); tone(220, 0.18, 0.09, 'sine', 0.08); }
  function sndFanfare(){ tone(523.25, 0.14, 0, 'sine', 0.09); tone(659.25, 0.14, 0.08, 'sine', 0.09); tone(783.99, 0.15, 0.16, 'sine', 0.095); tone(1046.5, 0.34, 0.24, 'sine', 0.11); }
  function sayJp(txt, force){
    if((state.muted && !force) || !txt || !('speechSynthesis' in window)) return;
    const clean = String(txt).replace(/\\./g,'').replace(/-/g,'').trim();
    if(!clean) return;
    try{
      const synth = window.speechSynthesis;
      const mySeq = ++speakSeq;
      if(speakTimer){ clearTimeout(speakTimer); speakTimer = null; }
      const fire = () => {
        if(mySeq !== speakSeq) return;
        const u = new SpeechSynthesisUtterance(clean);
        u.lang = 'ja-JP'; u.rate = 0.88; u.pitch = 1.0; u.volume = 1.0;
        const v = cachedJpVoice || pickJpVoice();
        if(v) u.voice = v;
        window._kaUtter = u;
        u.onend = () => { if(window._kaUtter === u) window._kaUtter = null; };
        u.onerror = () => { if(window._kaUtter === u) window._kaUtter = null; };
        if(synth.paused) synth.resume();
        synth.speak(u);
      };
      if(synth.speaking || synth.pending){
        synth.cancel();
        speakTimer = setTimeout(fire, 40);
      } else {
        fire();
      }
    }catch(e){}
  }
  function spokenReading(k){
    if(!k) return '';
    if(k.kun && k.kun[0]){ const r=k.kun[0].replace(/\\./g,'').replace(/-/g,'').trim(); if(r) return r; }
    if(k.on && k.on[0]){ const r=toHira(k.on[0].replace(/-/g,'').trim()); if(r) return r; }
    return k.c;
  }
  function formatUr(k, lim){
    if(!k || !k.ur || !k.ur.length) return '';
    const u = [];
    k.ur.forEach(x => { const s=String(x||'').trim(); if(s && u.indexOf(s)===-1) u.push(s); });
    return (lim ? u.slice(0, lim) : u).join(', ');
  }

  const km = {
    'あ':'a','い':'i','う':'u','え':'e','お':'o','か':'ka','き':'ki','く':'ku','け':'ke','こ':'ko',
    'さ':'sa','し':'shi','す':'su','せ':'se','そ':'so','た':'ta','ち':'chi','つ':'tsu','て':'te','と':'to',
    'な':'na','に':'ni','ぬ':'nu','ね':'ne','の':'no','は':'ha','ひ':'hi','ふ':'fu','へ':'he','ほ':'ho',
    'ま':'ma','み':'mi','む':'mu','め':'me','も':'mo','や':'ya','ゆ':'yu','よ':'yo',
    'ら':'ra','り':'ri','る':'ru','れ':'re','ろ':'ro','わ':'wa','ゐ':'wi','ゑ':'we','を':'wo','ん':'n',
    'が':'ga','ぎ':'gi','ぐ':'gu','げ':'ge','ご':'go','ざ':'za','じ':'ji','ず':'zu','ぜ':'ze','ぞ':'zo',
    'だ':'da','ぢ':'ji','づ':'zu','で':'de','ど':'do','ば':'ba','び':'bi','ぶ':'bu','べ':'be','ぼ':'bo',
    'ぱ':'pa','ぴ':'pi','ぷ':'pu','ぺ':'pe','ぽ':'po',
    'きゃ':'kya','きゅ':'kyu','きょ':'kyo','しゃ':'sha','しゅ':'shu','しょ':'sho','ちゃ':'cha','ちゅ':'chu','ちょ':'cho',
    'にゃ':'nya','にゅ':'nyu','にょ':'nyo','ひゃ':'hya','ひゅ':'hyu','ひょ':'hyo','みゃ':'mya','みゅ':'myu','みょ':'myo',
    'りゃ':'rya','りゅ':'ryu','りょ':'ryo','ぎゃ':'gya','ぎゅ':'gyu','ぎょ':'gyo','じゃ':'ja','じゅ':'ju','じょ':'jo',
    'びゃ':'bya','びゅ':'byu','びょ':'byo','ぴゃ':'pya','ぴゅ':'pyu','ぴょ':'pyo',
    'ぁ':'a','ぃ':'i','ぅ':'u','ぇ':'e','ぉ':'o','ゃ':'ya','ゅ':'yu','ょ':'yo'
  };
  function toHira(s){ return String(s||'').replace(/[\\u30a1-\\u30f6]/g, c => String.fromCharCode(c.charCodeAt(0)-0x60)); }
  function romaji(s){
    const h = toHira(String(s||'').trim().replace(/[～〜]/g,'~')); let out='';
    for(let i=0;i<h.length;i++){
      const ch = h[i];
      if(ch==='.'||ch==='-'||ch==='・'){ out += (ch==='・'?' ':ch); continue; }
      if(ch==='っ'){
        const nx = h[i+1];
        if(nx){ const n=km[h.slice(i+1,i+3)]||km[nx]||''; if(n && /^[a-z]/.test(n)){ out += (n[0]==='c'?'t':n[0]); continue; } }
        out += 't'; continue;
      }
      if(ch==='ー' && out.length){ const last=out.slice(-1); if('aeiou'.includes(last)) out+=last; continue; }
      const p=km[h.slice(i,i+2)]; if(p){ out+=p; i++; continue; }
      out += km[ch] || ch;
    }
    return out;
  }
  function normKana(s){ return toHira(s||'').toLowerCase().replace(/[.\\-・\\s'"\`]/g,''); }
  function normRom(s){
    return romaji(s||'').toLowerCase()
      .replace(/ō/g,'ou').replace(/ū/g,'uu').replace(/ā/g,'aa').replace(/ī/g,'ii').replace(/ē/g,'ee')
      .replace(/[.\\-・\\s'"\`]/g,'');
  }
  function phoneRom(s){
    return s.replace(/shi/g,'si').replace(/chi/g,'ti').replace(/tsu/g,'tu').replace(/fu/g,'hu').replace(/ji/g,'zi')
      .replace(/sha/g,'sya').replace(/shu/g,'syu').replace(/sho/g,'syo')
      .replace(/cha/g,'tya').replace(/chu/g,'tyu').replace(/cho/g,'tyo')
      .replace(/ja/g,'zya').replace(/ju/g,'zyu').replace(/jo/g,'zyo')
      .replace(/ou/g,'oo').replace(/nn/g,'n');
  }
  function scoreKanjiSearch(k, rawQ){
    const q = (rawQ||'').trim();
    if(!q) return 1;
    const qL = q.toLowerCase();
    const qK = normKana(q), qR = normRom(q), qP = phoneRom(qR);
    const isLat = /^[a-z0-9\\s.\\-']+$/i.test(q);
    if(q === k.c) return 100;
    if(q.includes(k.c)) return 90;
    let best = 0;
    const allR = (k.kun||[]).concat(k.on||[]);
    for(const r of allR){
      const rk = normKana(r), rr = normRom(r), rp = phoneRom(rr);
      if((qK && rk===qK) || (qR && rr===qR) || (isLat && qP.length>=2 && rp===qP)){ best=Math.max(best,85); continue; }
      if((qK && rk.startsWith(qK)) || (qR && rr.startsWith(qR)) || (isLat && qP.length>=2 && rp.startsWith(qP))){ best=Math.max(best,65); continue; }
      if((qK && rk.includes(qK)) || (qR && rr.includes(qR)) || (isLat && qP.length>=2 && rp.includes(qP))){ best=Math.max(best,45); }
    }
    for(const m of (k.m||[])){
      const ml = m.toLowerCase();
      if(ml===qL) best=Math.max(best,80); else if(ml.startsWith(qL)) best=Math.max(best,60); else if(ml.includes(qL)) best=Math.max(best,40);
    }
    if(k.ur){
      for(const u of k.ur){
        const ul = u.toLowerCase();
        if(ul===qL) best=Math.max(best,78); else if(ul.startsWith(qL)) best=Math.max(best,58); else if(ul.includes(qL)) best=Math.max(best,38);
      }
    }
    return best;
  }
  function matchesWordSearch(w, rawQ){
    const q = (rawQ||'').trim();
    if(!q) return false;
    if(w.w.includes(q)) return true;
    const qL = q.toLowerCase(), qK = normKana(q), qR = normRom(q), qP = phoneRom(qR);
    const rk = normKana(w.r), rr = normRom(w.r), rp = phoneRom(rr);
    if(qK && rk.includes(qK)) return true;
    if(qR && rr.includes(qR)) return true;
    if(qP.length>=2 && rp.includes(qP)) return true;
    if(w.m && w.m.some(m => m.toLowerCase().includes(qL))) return true;
    if(w.notes && w.notes.toLowerCase().includes(qL)) return true;
    return false;
  }

  function getK(c){ return kMap.get(c) || DATA.partners[c] || null; }
  function kanjiChars(w){ return Array.from(String(w||'')).filter(c => /[\\u4e00-\\u9faf\\u3400-\\u4dbf]/.test(c)); }
  function cueFor(k){
    if(!k) return '';
    const k0 = k.kun&&k.kun[0] ? romaji(k.kun[0]).replace(/\\./g,'').replace(/-/g,'') : '';
    const o0 = k.on&&k.on[0] ? romaji(k.on[0]) : '';
    return [k0, o0].filter(Boolean).slice(0,2).join('/');
  }
  function storyFor(word){
    if(DATA.curatedStories && DATA.curatedStories[word.w]) return DATA.curatedStories[word.w];
    const ks = kanjiChars(word.w);
    const tgt = (word.m[0]||'').replace(/\\s*\\([^)]*\\)/g,'').trim();
    const wr = romaji(word.r||'');
    if(ks.length===1){
      const ch = ks[0], k = getK(ch); const bm = k?k.m[0]:tgt; const c = cueFor(k);
      const lbl = c ? ch+' ('+c+')' : ch;
      if(word.w.length>1){
        const tail = word.w.replace(ch,'');
        return 'Is lafz mein '+lbl+' ka asal matlab "'+bm+'" hai, aur saath laga kana ('+tail+') isey "'+(word.m[0]||tgt)+'" ('+wr+') ki shakl deta hai.';
      }
      return lbl+' jab akela aaye toh isey "'+wr+'" padhte hain aur iska seedha matlab "'+(word.m[0]||tgt)+'" hota hai.';
    }
    if(ks.length===2){
      const c1=ks[0], c2=ks[1], k1=getK(c1), k2=getK(c2);
      const m1=k1?k1.m[0]:'khayal', m2=k2?k2.m[0]:'khayal';
      const r1=cueFor(k1), r2=cueFor(k2);
      const l1=r1?c1+' ('+r1+')':c1, l2=r2?c2+' ('+r2+')':c2;
      return l1+' ka matlab "'+m1+'" aur '+l2+' ka matlab "'+m2+'" hai. Jab dono khayalon ("'+m1+'" + "'+m2+'") ko milayein toh "'+tgt+'" ('+wr+') banta hai — is tarah dono Kanji saath yaad rakhna aasaan hai.';
    }
    if(ks.length>=3){
      const parts = ks.map(c => { const k=getK(c); const r=cueFor(k); return c+(r?' ('+r+': '+(k?k.m[0]:'khayal')+')':' ('+(k?k.m[0]:'khayal')+')'); });
      return 'In Kanji ko tarteeb se jodein: '+parts.join(' + ')+' — sab mil kar "'+tgt+'" ('+wr+') ka poora matlab banate hain.';
    }
    return 'Is lafz ('+wr+') ke hisson ko milane se "'+tgt+'" ka matlab banta hai.';
  }
  function visualMnemonicFor(k){
    const rad = DATA.radicals[k.rn];
    const meaning = (k.m && k.m[0]) || 'concept';
    const romHint = [k.kun&&k.kun[0]?romaji(k.kun[0]).replace(/\\./g,''):null, k.on&&k.on[0]?romaji(k.on[0]):null].filter(Boolean).join(' / ');
    const parts = (k.pts||[]).map(sym => {
      if(DATA.variantGloss && DATA.variantGloss[sym]) return { symbol: sym, gloss: DATA.variantGloss[sym] };
      const f = getK(sym);
      if(f && f.m && f.m.length) return { symbol: sym, gloss: f.m[0] };
      if(rad && (rad.char===sym || rad.variant===sym)) return { symbol: sym, gloss: rad.meaning };
      return { symbol: sym, gloss: 'shape component' };
    });
    const cur = DATA.curatedVisuals && DATA.curatedVisuals[k.c];
    if(cur) return { visual: cur.visual, trick: cur.trick, parts };
    if(parts.length>=2){
      return {
        visual: 'Yeh Kanji '+parts.map(p=>p.symbol+' ('+p.gloss+')').join(' aur ')+' ko mila kar bani hai.'+(rad?' Is mein '+(rad.variant||rad.char)+' ('+rad.meaning+') ka radical buniyadi hissa hai.':''),
        trick: 'Zehan mein '+parts.map(p=>'"'+p.gloss+'"').join(' + ')+' ki tasveer jodein toh "'+meaning+'" matlab foran yaad aayega'+(romHint?' — reading: "'+romHint+'"':'')+'.',
        parts
      };
    }
    if(rad){
      return {
        visual: 'Yeh '+rad.char+(rad.variant?' ('+rad.variant+')':'')+' radical par bani hai jiska matlab "'+rad.meaning+'" ('+rad.name+') hai.',
        trick: '"'+rad.meaning+'" wale radical ki shakl ko seedha "'+meaning+'" se jodein'+(romHint?' aur "'+romHint+'" bol kar yaad karein':'')+'.',
        parts
      };
    }
    return {
      visual: 'Yeh ek akeli buniyadi Kanji shakl hai jiska matlab "'+meaning+'" hai.',
      trick: 'Iski strokes ko aahista likh kar '+k.c+' ki shakl ko "'+meaning+'" se jodein'+(romHint?' (reading: '+romHint+')':'')+'.',
      parts
    };
  }

  // Smooth 60fps Canvas Stroke Evaluator (Shared by Per-Kanji Practice & Hub Writing)
  function attachSmoothPad(padEl, canvasEl, targetPathEl, kanjiObj, strokeIdx, onAccept, onReject, onFirstStroke){
    if(!padEl || !canvasEl || !targetPathEl) return;
    const tLen = Math.max(8, targetPathEl.getTotalLength());
    const cnt = Math.max(16, Math.ceil(tLen/2.5));
    const tPts = [];
    for(let i=0;i<=cnt;i++){ const pt=targetPathEl.getPointAtLength((i/cnt)*tLen); tPts.push({x:pt.x,y:pt.y}); }

    const syncCanvas = () => {
      const r = padEl.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const tw = Math.max(1, Math.round(r.width * dpr)), th = Math.max(1, Math.round(r.height * dpr));
      if(canvasEl.width !== tw || canvasEl.height !== th){ canvasEl.width = tw; canvasEl.height = th; }
    };
    syncCanvas();

    const drawInk = (pts, isRetry) => {
      const ctx = canvasEl.getContext('2d');
      if(!ctx) return;
      const r = padEl.getBoundingClientRect();
      const w = Math.max(1, r.width), h = Math.max(1, r.height);
      const dpr = canvasEl.width / w;
      const sx = w / 109, sy = h / 109;
      ctx.setTransform(dpr,0,0,dpr,0,0);
      ctx.clearRect(0,0,w,h);
      if(!pts.length) return;
      const dark = document.documentElement.classList.contains('dark');
      const col = isRetry ? '#EF4444' : (dark ? '#FB7185' : '#2563EB');
      const bw = Math.max(10, Math.min(18, 5.4 * sx));
      ctx.save();
      ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = col;
      ctx.shadowColor = isRetry ? 'rgba(239,68,68,0.28)' : (dark ? 'rgba(244,63,94,0.34)' : 'rgba(37,99,235,0.22)');
      ctx.shadowBlur = 7;
      if(pts.length === 1){
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(pts[0].x*sx, pts[0].y*sy, bw*0.5, 0, Math.PI*2); ctx.fill();
        ctx.restore(); return;
      }
      ctx.globalAlpha = isRetry ? 0.22 : 0.18;
      ctx.lineWidth = bw * 1.45;
      ctx.beginPath(); ctx.moveTo(pts[0].x*sx, pts[0].y*sy);
      for(let i=1;i<pts.length-1;i++){
        ctx.quadraticCurveTo(pts[i].x*sx, pts[i].y*sy, ((pts[i].x+pts[i+1].x)/2)*sx, ((pts[i].y+pts[i+1].y)/2)*sy);
      }
      ctx.lineTo(pts[pts.length-1].x*sx, pts[pts.length-1].y*sy);
      ctx.stroke();

      ctx.globalAlpha = isRetry ? 0.78 : 0.94; ctx.shadowBlur = 0; ctx.lineWidth = bw;
      ctx.beginPath(); ctx.moveTo(pts[0].x*sx, pts[0].y*sy);
      for(let i=1;i<pts.length-1;i++){
        ctx.quadraticCurveTo(pts[i].x*sx, pts[i].y*sy, ((pts[i].x+pts[i+1].x)/2)*sx, ((pts[i].y+pts[i+1].y)/2)*sy);
      }
      ctx.lineTo(pts[pts.length-1].x*sx, pts[pts.length-1].y*sy);
      ctx.stroke();

      if(!isRetry){
        ctx.fillStyle = dark ? '#FFE4E6' : '#EFF6FF';
        ctx.beginPath(); ctx.arc(pts[pts.length-1].x*sx, pts[pts.length-1].y*sy, Math.max(2.5, bw*0.24), 0, Math.PI*2); ctx.fill();
      }
      ctx.restore();
    };

    const dist2 = (a,b) => Math.hypot(a.x-b.x, a.y-b.y);
    const toSvg = (ev) => {
      const r = padEl.getBoundingClientRect();
      return {
        x: Math.max(0, Math.min(109, ((ev.clientX - r.left)/Math.max(1,r.width))*109)),
        y: Math.max(0, Math.min(109, ((ev.clientY - r.top)/Math.max(1,r.height))*109))
      };
    };

    let drawing = false, pts = [], drawRaf = null;
    const schedDraw = () => {
      if(drawRaf) return;
      drawRaf = requestAnimationFrame(() => { drawRaf = null; if(drawing) drawInk(pts, false); });
    };

    padEl.onpointerdown = (e) => {
      e.preventDefault();
      syncCanvas();
      if(!state.muted) unlockAudio();
      try{ padEl.setPointerCapture(e.pointerId); }catch(err){}
      if(onFirstStroke) onFirstStroke();
      drawing = true; pts = [toSvg(e)];
      drawInk(pts, false);
    };
    padEl.onpointermove = (e) => {
      if(!drawing) return;
      const evs = typeof e.getCoalescedEvents === 'function' && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e];
      let chg = false;
      for(const ev of evs){
        const p = toSvg(ev);
        if(!pts.length || dist2(pts[pts.length-1], p) >= 0.75){ pts.push(p); chg = true; }
      }
      if(chg) schedDraw();
    };
    const finish = () => {
      if(!drawing) return;
      drawing = false;
      if(drawRaf){ cancelAnimationFrame(drawRaf); drawRaf = null; }
      if(pts.length < 2){ drawInk([], false); return; }
      const isShort = tLen < 16;
      const sDist = Math.min(...pts.slice(0,4).map(p=>dist2(p,tPts[0])));
      const eDist = Math.min(...pts.slice(-4).map(p=>dist2(p,tPts[tPts.length-1])));
      let onTrack = 0, furth = 0;
      for(const p of pts){
        let bi=0, bd=Infinity;
        for(let j=0;j<tPts.length;j++){ const d=dist2(p,tPts[j]); if(d<bd){bd=d;bi=j;} }
        if(bd<=24){ onTrack++; if(bi<=furth+Math.ceil(tPts.length*0.45)) furth=Math.max(furth,bi); }
      }
      const ok = sDist <= (isShort?24:21) && (onTrack/pts.length)>=0.52 && (isShort || eDist<=25 || (furth/(tPts.length-1))>=0.72);
      if(ok){
        drawInk([], false);
        onAccept();
      } else {
        drawInk(pts, true);
        setTimeout(() => onReject(), 210);
      }
    };
    padEl.onpointerup = finish;
    padEl.onpointercancel = finish;
  }

  function getAnkiDayStart(ts){
    const d = new Date(ts);
    if(d.getHours() < 4) d.setDate(d.getDate() - 1);
    d.setHours(4,0,0,0);
    return d.getTime();
  }
  function schedDueAt(now, ivDays){
    return getAnkiDayStart(now) + Math.max(1, Math.round(ivDays)) * 86400000;
  }
  function scheduleNewTick(c){
    if(srsMap[c]) return;
    const now = Date.now();
    srsMap[c] = { reps:1, intervalDays:1, ease:2.5, dueAt:schedDueAt(now, 1), lapses:0, lastSeenAt:now };
    saveSrs();
  }
  function toggleLearnedChar(c){
    if(learned.has(c)){
      learned.delete(c);
    } else {
      learned.add(c);
      scheduleNewTick(c);
    }
    saveLearned();
  }
  function rateAnki(prev, rating){
    const now = Date.now();
    const cur = prev || { reps:0, intervalDays:0, ease:2.5, dueAt:now, lapses:0, lastSeenAt:now };
    if(rating === 'again'){
      return { reps:0, intervalDays:0, ease:Math.max(1.3, Number(((cur.ease||2.5)-0.2).toFixed(2))), dueAt:now+10*60*1000, lapses:(cur.lapses||0)+1, lastSeenAt:now };
    }
    if(rating === 'hard'){
      const iv = cur.reps===0 ? 1 : cur.reps===1 ? 2 : Math.max((cur.intervalDays||1)+1, Math.round((cur.intervalDays||1)*1.2));
      return { reps:(cur.reps||0)+1, intervalDays:iv, ease:Math.max(1.3, Number(((cur.ease||2.5)-0.15).toFixed(2))), dueAt:schedDueAt(now,iv), lapses:cur.lapses||0, lastSeenAt:now };
    }
    if(rating === 'good'){
      const reps = (cur.reps||0)+1;
      const iv = cur.reps===0 ? 1 : cur.reps===1 ? 3 : Math.max((cur.intervalDays||1)+2, Math.round(Math.max(3,cur.intervalDays||1)*(cur.ease||2.5)));
      return { reps, intervalDays:iv, ease:cur.ease||2.5, dueAt:schedDueAt(now,iv), lapses:cur.lapses||0, lastSeenAt:now };
    }
    const reps = (cur.reps||0)+1;
    const ease = Math.min(3.0, Number(((cur.ease||2.5)+0.15).toFixed(2)));
    const iv = cur.reps===0 ? 4 : cur.reps===1 ? 5 : Math.max((cur.intervalDays||1)+3, Math.round(Math.max(4,cur.intervalDays||1)*ease*1.3));
    return { reps, intervalDays:iv, ease, dueAt:schedDueAt(now,iv), lapses:cur.lapses||0, lastSeenAt:now };
  }
  function shortInt(rec){
    if(!rec) return 'New';
    if((rec.intervalDays||0) >= 1){
      const d = Math.max(1, Math.round(rec.intervalDays));
      return d < 30 ? d+'d' : Math.round(d/30)+'mo';
    }
    const ms = Math.max(0, (rec.dueAt||0)-Date.now());
    const mins = Math.round(ms/60000);
    if(mins < 60) return Math.max(1,mins)+'m';
    return Math.round(ms/3600000)+'h';
  }
  function previewAnki(c){
    const prev = srsMap[c];
    return {
      again: shortInt(rateAnki(prev,'again')),
      hard: shortInt(rateAnki(prev,'hard')),
      good: shortInt(rateAnki(prev,'good')),
      easy: shortInt(rateAnki(prev,'easy'))
    };
  }
  function fmtInterval(rec){
    if(!rec) return 'New';
    const now = Date.now();
    if((rec.dueAt||0) <= now) return 'Due';
    if((rec.intervalDays||0) >= 1){
      const d = Math.max(1, Math.round((getAnkiDayStart(rec.dueAt) - getAnkiDayStart(now))/86400000));
      return d===1 ? 'Tomorrow morning' : 'in '+d+' days';
    }
    const mins = Math.round(((rec.dueAt||0)-now)/60000);
    if(mins < 60) return 'in '+Math.max(1,mins)+'m';
    return 'in '+Math.round(mins/60)+'h';
  }
  function learnedList(){ return DATA.kanji.filter(k => learned.has(k.c)); }
  function dueLearnedList(){
    const arr = learnedList();
    if(!arr.length) return [];
    const now = Date.now();
    return arr.filter(k => !srsMap[k.c] || (srsMap[k.c].dueAt||0) <= now).sort((a,b)=>{
      const sa = srsMap[a.c], sb = srsMap[b.c];
      if(!sa && sb) return -1; if(sa && !sb) return 1;
      return (sa?sa.dueAt:0) - (sb?sb.dueAt:0);
    });
  }
  function upcomingLearnedList(){
    const arr = learnedList();
    if(!arr.length) return [];
    const now = Date.now();
    return arr.filter(k => srsMap[k.c] && (srsMap[k.c].dueAt||0) > now).sort((a,b)=>(srsMap[a.c].dueAt||0)-(srsMap[b.c].dueAt||0));
  }
  function dueCount(){ return dueLearnedList().length; }
  function shuffleArr(a){ const r=a.slice(); for(let i=r.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [r[i],r[j]]=[r[j],r[i]]; } return r; }
  function similarOpts(target, count){
    const ptsSet = new Set(target.pts||[]);
    const pool = DATA.kanji.filter(x => x.c !== target.c).map(cand => {
      let sc = 0;
      if(cand.rn === target.rn) sc += 5;
      if(cand.pts) cand.pts.forEach(p => { if(ptsSet.has(p)) sc += 3; });
      if(Math.abs((cand.sc||0) - (target.sc||0)) <= 2) sc += 2;
      if(cand.l === target.l) sc += 1;
      return { cand, sc: sc + Math.random()*1.5 };
    }).sort((a,b)=>b.sc-a.sc);
    return shuffleArr([target].concat(pool.slice(0, count||3).map(x=>x.cand)));
  }
  function activePoolFor(){
    const lList = learnedList();
    if(!lList.length) return [];
    if(state.hubSource === 'selected'){
      const sel = new Set(state.hubSelChars);
      return lList.filter(k => sel.has(k.c));
    }
    if(state.hubSource === 'random'){
      return shuffleArr(lList).slice(0, Math.min(state.hubRandCnt, lList.length));
    }
    const due = dueLearnedList();
    if(state.hubMode === 'anki') return due.length > 0 ? due : lList;
    return due.length > 0 ? due.slice(0,10) : shuffleArr(lList).slice(0,10);
  }
  function matchingWordsFor(pool){
    const pSet = new Set(pool.map(k => k.c));
    if(!pSet.size) return [];
    const allW = [...customWords, ...DATA.vocab];
    const strict = [], partial = [];
    for(const w of allW){
      if(/[～・]/.test(w.w)) continue;
      const ks = kanjiChars(w.w);
      if(!ks.length || !ks.some(c => pSet.has(c))) continue;
      if(ks.every(c => learned.has(c))) strict.push(w);
      else partial.push(w);
    }
    const seen = new Set();
    return [...strict, ...partial].filter(w => {
      const k = w.w+'-'+w.r;
      if(seen.has(k)) return false;
      seen.add(k); return true;
    });
  }
  function startHubSession(){
    const lList = learnedList();
    const pool = activePoolFor();
    if(!lList.length || !pool.length) return;
    const qs = [];
    const allW = [...customWords, ...DATA.vocab];
    if(state.hubMode === 'anki'){
      pool.forEach(t => {
        const ws = allW.filter(w => w.w.includes(t.c) && !/[～・]/.test(w.w)).slice(0,4);
        qs.push({ type:'anki_card', t, ws });
      });
    } else if(state.hubMode === 'duolingo'){
      const pSlice = shuffleArr(pool).slice(0, Math.min(8, pool.length));
      const mw = matchingWordsFor(pool);
      const usedW = new Set();
      const pickTileW = (k) => {
        const cand = mw.find(w => w.w.includes(k.c) && w.w.length>=2 && w.w.length<=4 && !usedW.has(w.w));
        if(!cand) return null;
        usedW.add(cand.w); return cand;
      };
      if(pSlice[0]) qs.push({ type:'choose_kanji', t:pSlice[0], opts:similarOpts(pSlice[0],3) });
      const wc = pSlice.find(k => mw.some(w => w.w.includes(k.c) && w.w.length>=2 && w.w.length<=4 && !usedW.has(w.w)));
      if(wc){
        const w = pickTileW(wc);
        if(w){
          const target = Array.from(w.w);
          const dis = similarOpts(wc, 4).map(d=>d.c).filter(c=>!target.includes(c)).slice(0,3);
          qs.push({ type:'duo_tile_word', t:wc, w, target, bank: shuffleArr(target.concat(dis)).map((ch,idx)=>({id:'tb-'+idx+'-'+ch, ch})) });
        }
      }
      if(pSlice.length >= 2){
        const pk = pSlice.slice(0, Math.min(4, pSlice.length));
        const pairs = pk.map(x => ({ c:x.c, k:x, lbl: x.m[0]+' ('+(cueFor(x)||x.c)+')' }));
        qs.push({ type:'duo_match_pairs', t:pk[0], pairs, rights: shuffleArr(pairs.map(p=>({c:p.c, lbl:p.lbl}))) });
      }
      pSlice.forEach((k, idx) => {
        if(qs.length >= 8) return;
        const opts = similarOpts(k, 3);
        if(idx%3===0) qs.push({ type:'listen_pick', t:k, opts });
        else if(idx%3===1){
          const w = pickTileW(k);
          if(w){
            const target = Array.from(w.w);
            const dis = similarOpts(k, 4).map(d=>d.c).filter(c=>!target.includes(c)).slice(0,3);
            qs.push({ type:'duo_tile_word', t:k, w, target, bank: shuffleArr(target.concat(dis)).map((ch,ti)=>({id:'tb2-'+idx+'-'+ti+'-'+ch, ch})) });
          } else {
            qs.push({ type:'choose_reading', t:k, opts });
          }
        } else {
          qs.push({ type:'write_kanji', t:k });
        }
      });
    } else if(state.hubMode === 'words'){
      const pSet = new Set(pool.map(k => k.c));
      const rel = shuffleArr(matchingWordsFor(pool)).slice(0,10);
      rel.forEach((w, idx) => {
        const ks = kanjiChars(w.w);
        const anchorChar = ks.find(c => pSet.has(c)) || ks[0];
        const t = getK(anchorChar) || pool[0];
        if(idx%2===1 && w.w.length>=2){
          qs.push({ type:'word_fill', t, w, masked:w.w.replace(t.c,'＿'), opts:similarOpts(t,3) });
        } else {
          const otherW = shuffleArr(allW.filter(ow => ow.w!==w.w && (ow.m[0]||'').toLowerCase()!==(w.m[0]||'').toLowerCase() && !/[～・]/.test(ow.w))).slice(0,3);
          qs.push({ type:'word_meaning', t, w, optW:shuffleArr([w].concat(otherW)) });
        }
      });
    } else if(state.hubMode === 'writing'){
      pool.slice(0,10).forEach(t => qs.push({ type:'write_kanji', t }));
    } else {
      pool.slice(0,8).forEach((t, idx) => {
        const opts = similarOpts(t, 3);
        const cyc = idx%3;
        qs.push({ type: cyc===0?'choose_kanji':cyc===1?'choose_reading':'listen_pick', t, opts });
      });
    }
    if(!qs.length) return;
    state.hubQueue = qs; state.hubIdx = 0; state.hubFlipped = false; state.hubSel = null; state.hubStatus = 'idle';
    state.hubOk = 0; state.hubTot = 0; state.hubSummary = []; state.hubStroke = 0; state.hubMistakes = 0;
    state.hubPeek = false; state.hubTrick = false; state.hubMsg = 'Trace or write the Kanji strokes in order.';
    state.duoHearts = 5; state.duoXp = 0; state.duoStreak = 0; state.duoPlaced = []; state.duoMatchLeft = null; state.duoMatched = []; state.duoMatchBad = null;
    state.hubScreen = 'session';
    render(); topZero();
  }

  function reviewListForHome(){
    const base = state.level==='ALL' ? DATA.kanji : DATA.kanji.filter(k=>k.l===state.level);
    const un = base.filter(k=>!learned.has(k.c));
    return un.length ? un : base;
  }
  function openReviewModal(){
    state.revIdx = 0; state.revReveal = false;
    document.getElementById('review-modal').classList.remove('hidden');
    renderReviewModal();
  }
  function closeReviewModal(){
    document.getElementById('review-modal').classList.add('hidden');
  }
  function renderReviewModal(){
    const box = document.getElementById('review-modal-body');
    const list = reviewListForHome();
    if(!box || !list.length) return;
    const k = list[state.revIdx % list.length];
    const isL = learned.has(k.c);
    const ur = formatUr(k);
    box.innerHTML =
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px">' +
        '<span style="font-size:12px;font-weight:700;color:var(--teal)">Quick Review · '+((state.revIdx%list.length)+1)+' / '+list.length+' (JLPT '+esc(k.l)+')</span>' +
        '<button class="btn" id="rev-close" style="padding:5px 10px">✕</button>' +
      '</div>' +
      '<div style="text-align:center;padding:12px 0">' +
        '<div class="jp" style="font-size:84px;font-weight:700;line-height:1">'+esc(k.c)+'</div>' +
        '<div style="font-size:12px;color:var(--teal);margin-top:6px">'+k.sc+' strokes</div>' +
      '</div>' +
      (!state.revReveal ? (
        '<button class="btn btn-primary" id="rev-show" style="width:100%;padding:13px;font-size:14px">Show Meaning &amp; Readings</button>'
      ) : (
        '<div style="background:var(--tile-bg);border-radius:14px;padding:16px;text-align:center;display:flex;flex-direction:column;gap:8px">' +
          '<div style="font-size:20px;font-weight:700">'+esc(k.m.join(', '))+'</div>' +
          (ur?'<div style="font-size:14px;font-weight:600;color:var(--teal)">'+esc(ur)+'</div>':'') +
          '<div style="font-size:13px;color:var(--teal)">' +
            (k.on.length?'<strong>On:</strong> '+esc(k.on.map(r=>toHira(r)+' ('+romaji(r)+')').join(', ')):'') +
            (k.on.length&&k.kun.length?'<br/>':'') +
            (k.kun.length?'<strong>Kun:</strong> '+esc(k.kun.map(r=>r+' ('+romaji(r)+')').join(', ')):'') +
          '</div>' +
          '<button class="btn" id="rev-say" style="align-self:center;margin-top:2px">🔊 Listen</button>' +
        '</div>'
      )) +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:space-between;margin-top:4px">' +
        '<button class="btn '+(isL?'btn-green':'')+'" id="rev-learn">'+(isL?'✓ Learned':'Mark Learned')+'</button>' +
        '<button class="btn" id="rev-open">Inspect '+esc(k.c)+' →</button>' +
        '<button class="btn btn-teal" id="rev-next">Next Card →</button>' +
      '</div>';

    document.getElementById('rev-close').onclick = closeReviewModal;
    const sw = document.getElementById('rev-show');
    if(sw) sw.onclick = () => { state.revReveal=true; sayJp(spokenReading(k), true); renderReviewModal(); };
    const sy = document.getElementById('rev-say');
    if(sy) sy.onclick = () => sayJp(spokenReading(k), true);
    document.getElementById('rev-learn').onclick = () => {
      toggleLearnedChar(k.c);
      renderReviewModal(); render();
    };
    document.getElementById('rev-open').onclick = () => { closeReviewModal(); state.char=k.c; state.view='detail'; state.detStageMode='animate'; state.detStep=-1; render(); topZero(); };
    document.getElementById('rev-next').onclick = () => { state.revIdx=(state.revIdx+1)%list.length; state.revReveal=false; renderReviewModal(); };
  }

  function updateThemeBtn(){
    const isD = document.documentElement.classList.contains('dark');
    document.getElementById('btn-theme').innerHTML = isD
      ? '<svg xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5 text-[#FDA4AF]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg><span>Light Mode</span>'
      : '<svg xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg><span>Dark Mode</span>';
  }
  updateThemeBtn();
  updateAuthUi();
  if(window.location.protocol !== 'file:' && navigator.onLine !== false){ ensureFbSdk().catch(()=>{}); }
  const errCloseBtn = document.getElementById('auth-err-close');
  if(errCloseBtn) errCloseBtn.onclick = () => { authError=''; updateAuthUi(); };
  document.getElementById('btn-theme').onclick = function(){
    const apply = () => {
      document.documentElement.classList.toggle('dark');
      try{ localStorage.setItem('ka_off_dark', document.documentElement.classList.contains('dark')?'1':'0'); }catch(e){}
      updateThemeBtn();
      pushCloudSync();
      render();
    };
    if(typeof document.startViewTransition === 'function'){
      document.startViewTransition(() => { apply(); });
    } else {
      document.documentElement.classList.add('theme-switching');
      apply();
      requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.remove('theme-switching')));
    }
  };
  const expModal = document.getElementById('export-modal');
  const openExportModal = () => {
    const st = document.getElementById('exp-sheet-title');
    const sb = document.getElementById('exp-sheet');
    const pwaCard = document.getElementById('exp-pwa-card');
    const pwaLink = document.getElementById('exp-pwa-link');
    if(pwaLink && DATA.liveUrl) pwaLink.href = DATA.liveUrl;
    if(pwaCard && !DATA.liveUrl) pwaCard.classList.add('hidden');
    if(st) st.textContent = 'Learned Kanji Study Sheet ('+learned.size+')';
    if(sb) sb.disabled = learned.size === 0;
    if(expModal) expModal.classList.remove('hidden');
  };
  const closeExportModal = () => { if(expModal) expModal.classList.add('hidden'); };
  const btnOpenExp = document.getElementById('btn-open-export');
  if(btnOpenExp) btnOpenExp.onclick = openExportModal;
  const btnCloseExp = document.getElementById('exp-close');
  if(btnCloseExp) btnCloseExp.onclick = closeExportModal;
  if(expModal) expModal.onclick = (e) => { if(e.target === expModal) closeExportModal(); };
  const dlBlob = (name, txt, mime) => {
    const b = new Blob([txt], { type: mime });
    const u = URL.createObjectURL(b);
    const a = document.createElement('a'); a.href = u; a.download = name;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(u), 1000);
  };
  const buildBookHtml = (list, title, sub) => {
    const rows = list.map(k => {
      const r = k.rn ? DATA.radicals[k.rn] : null;
      const ur = (k.ur||[]).join(', ');
      return '<article class="card"><div class="top"><span>'+esc(k.l)+'</span><span>'+k.sc+' strokes</span></div><div class="kanji jp">'+esc(k.c)+'</div><div class="eng">'+esc(k.m.join(', '))+'</div>'+(ur?'<div class="ur">'+esc(ur)+'</div>':'')+'<div class="rd"><strong>On:</strong> '+esc((k.on||[]).join(', ')||'—')+'</div><div class="rd"><strong>Kun:</strong> '+esc((k.kun||[]).join(', ')||'—')+'</div>'+(r?'<div class="rad">Radical: '+esc(r.variant||r.char)+' ('+esc(r.meaning)+')</div>':'')+'</article>';
    }).join('');
    return '<!doctype html><html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>'+esc(title)+'</title><style>*{box-sizing:border-box}body{margin:0;font-family:system-ui,sans-serif;background:#F5EDE0;color:#181A1F;padding:24px}.wrap{max-width:1120px;margin:0 auto}header{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;border-bottom:1px solid #DDD2C0;padding-bottom:16px;margin-bottom:20px}h1{margin:0;font-family:Georgia,serif;font-size:28px}p{margin:4px 0 0;color:#5B6472;font-size:14px}.print-btn{border:none;background:#181A1F;color:#fff;padding:10px 16px;border-radius:10px;font-weight:700;cursor:pointer}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px}.card{background:#FFFDF9;border:1px solid #DDD2C0;border-radius:14px;padding:14px;break-inside:avoid}.top{display:flex;justify-content:space-between;font-size:11px;font-weight:700;color:#5B6472}.kanji{font-size:46px;font-weight:700;text-align:center;margin:6px 0;line-height:1.1}.eng{font-size:14px;font-weight:700;text-align:center}.ur{font-size:12px;color:#2563EB;text-align:center;margin-top:2px;font-weight:600}.rd{font-size:12px;margin-top:5px;color:#5B6472}.rad{font-size:11px;color:#5B6472;margin-top:6px;padding-top:6px;border-top:1px solid #DDD2C0}@media print{body{background:#fff;padding:8px}.print-btn{display:none}}</style></head><body><div class="wrap"><header><div><h1>'+esc(title)+'</h1><p>'+esc(sub)+'</p></div><button class="print-btn" onclick="window.print()">Print / Save PDF</button></header><div class="grid">'+rows+'</div></div></body></html>';
  };
  const expHtmlBtn = document.getElementById('exp-html');
  if(expHtmlBtn) expHtmlBtn.onclick = () => {
    const clone = document.documentElement.cloneNode(true);
    const dEl = clone.querySelector('#__DATA__');
    if(dEl){
      const nextData = Object.assign({}, DATA, { learned: Array.from(learned), customWords, srsMap, dark: document.documentElement.classList.contains('dark') });
      dEl.textContent = JSON.stringify(nextData).replace(/<\//g, '<\\/');
    }
    const appEl = clone.querySelector('#app'); if(appEl) appEl.innerHTML = '';
    ['#sidebar-drawer','#add-modal','#review-modal','#export-modal'].forEach(sel => { const m=clone.querySelector(sel); if(m) m.classList.add('hidden'); });
    dlBlob('kanjikaku-offline.html', '<!doctype html>\\n' + clone.outerHTML, 'text/html;charset=utf-8');
  };
  const expBookBtn = document.getElementById('exp-book');
  if(expBookBtn) expBookBtn.onclick = () => dlBlob('kanjikaku-book-650.html', buildBookHtml(DATA.kanji, 'KanjiKaku — JLPT N5–N3 Kanji Book', DATA.kanji.length+' Kanji with English & Roman Urdu meanings'), 'text/html;charset=utf-8');
  const expSheetBtn = document.getElementById('exp-sheet');
  if(expSheetBtn) expSheetBtn.onclick = () => { const picked = DATA.kanji.filter(k => learned.has(k.c)); if(picked.length) dlBlob('kanjikaku-learned-sheet.html', buildBookHtml(picked, 'KanjiKaku — Learned Kanji Study Sheet', picked.length+' Learned Kanji'), 'text/html;charset=utf-8'); };
  const expJsonBtn = document.getElementById('exp-json');
  if(expJsonBtn) expJsonBtn.onclick = () => dlBlob('kanjikaku-backup.json', JSON.stringify({ app:'KanjiKaku', exportedAt:new Date().toISOString(), learnedChars:Array.from(learned), customWords, srsMap, kanjiCount:DATA.kanji.length }, null, 2), 'application/json;charset=utf-8');
  const impBtn = document.getElementById('exp-import-btn'), impFile = document.getElementById('exp-import-file');
  if(impBtn && impFile){
    impBtn.onclick = () => impFile.click();
    impFile.onchange = (e) => {
      const f = e.target.files && e.target.files[0]; if(!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        try{
          const parsed = JSON.parse(String(rd.result||'{}'));
          const merged = mergePayload(getSyncSnap(), { learnedChars:parsed.learnedChars||[], srsMap:parsed.srsMap||{}, customWords:parsed.customWords||[], theme: document.documentElement.classList.contains('dark')?'dark':'light' });
          applyRemotePayload(merged);
          pushCloudSync();
          closeExportModal();
        }catch(err){ authError = 'Invalid JSON backup file.'; updateAuthUi(); }
      };
      rd.readAsText(f);
      impFile.value = '';
    };
  }
  const drawerEl = document.getElementById('sidebar-drawer');
  const drawerBackdrop = document.getElementById('drawer-backdrop');
  function closeMenu(){ if(drawerEl) drawerEl.classList.add('hidden'); }
  document.getElementById('btn-menu').onclick = function(){ if(drawerEl) drawerEl.classList.remove('hidden'); };
  document.getElementById('btn-close-menu').onclick = closeMenu;
  if(drawerEl) drawerEl.onclick = function(e){ if(e.target===drawerEl || e.target===drawerBackdrop) closeMenu(); };
  const revModalEl = document.getElementById('review-modal');
  if(revModalEl) revModalEl.onclick = function(e){ if(e.target===revModalEl) closeReviewModal(); };
  document.getElementById('btn-home').onclick = function(){ clearPLoop(); state.view='home'; render(); topZero(); };
  document.getElementById('nav-home').onclick = function(){ closeMenu(); clearPLoop(); state.view='home'; render(); topZero(); };
  document.getElementById('nav-kanji').onclick = function(){
    closeMenu(); clearPLoop();
    if(state.view!=='home'){ state.view='home'; render(); setTimeout(()=>{ const el=document.getElementById('kanji-grid-sec'); if(el) el.scrollIntoView({behavior:'smooth'}); },60); }
    else { const el=document.getElementById('kanji-grid-sec'); if(el) el.scrollIntoView({behavior:'smooth'}); }
  };
  document.getElementById('nav-practice').onclick = function(){ closeMenu(); clearPLoop(); state.view='hub_practice'; state.hubScreen='lobby'; state.hubSelChars = state.hubSelChars.filter(c => learned.has(c)); render(); topZero(); };
  document.getElementById('nav-srs').onclick = function(){ closeMenu(); clearPLoop(); state.view='srs_review'; state.srsScreen='overview'; render(); topZero(); };
  function openAddModal(prefill){
    document.getElementById('add-w').value = prefill !== undefined ? prefill : state.q;
    document.getElementById('add-r').value = '';
    document.getElementById('add-m').value = '';
    document.getElementById('add-n').value = '';
    document.getElementById('add-modal').classList.remove('hidden');
  }
  document.getElementById('btn-open-add').onclick = () => openAddModal(state.q);
  document.getElementById('btn-cancel-add').onclick = function(){ document.getElementById('add-modal').classList.add('hidden'); };
  document.getElementById('btn-save-add').onclick = function(){
    const w = document.getElementById('add-w').value.trim();
    const r = document.getElementById('add-r').value.trim() || w;
    const m = document.getElementById('add-m').value.trim();
    const n = document.getElementById('add-n').value.trim();
    if(!w || !m) return;
    customWords.unshift({ id:'c-'+Date.now(), w, r, m: m.split(',').map(s=>s.trim()).filter(Boolean), notes: n||undefined, isCustom:true });
    saveWords();
    document.getElementById('add-modal').classList.add('hidden');
    state.view='home'; state.q=w; render();
  };

  function clearPLoop(){
    if(state.pLoopTimer){ clearTimeout(state.pLoopTimer); state.pLoopTimer = null; }
  }

  function stopStrokeAnim(){
    if(rafId){ cancelAnimationFrame(rafId); rafId = null; }
    if(detPauseTimer){ clearTimeout(detPauseTimer); detPauseTimer = null; }
    if(detBootTimer){ clearTimeout(detBootTimer); detBootTimer = null; }
    state.detPlaying = false;
  }

  function updatePlayUi(total){
    const pb = document.getElementById('btn-play-st');
    const sc = document.getElementById('st-counter');
    const sp = document.getElementById('st-pbar');
    const tot = Math.max(1, total || state.detTotal || 1);
    if(pb){
      pb.innerHTML = state.detPlaying
        ? '<svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="14" y="4" width="4" height="16" rx="1"/><rect x="6" y="4" width="4" height="16" rx="1"/></svg><span>Pause</span>'
        : '<svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="6 3 20 12 6 21 6 3"/></svg><span>Play</span>';
    }
    if(sc){
      if(state.detPlaying && state.detAnimIdx >= 0 && state.detAnimIdx < tot){
        sc.textContent = 'Stroke ' + (state.detAnimIdx + 1) + ' / ' + tot;
      } else if(state.detAnimIdx >= 0 && state.detAnimIdx < tot && state.detAnimProg > 0){
        sc.textContent = 'Stroke ' + (state.detAnimIdx + 1) + ' / ' + tot + ' (Paused)';
      } else {
        sc.textContent = 'Stroke ' + Math.max(0, Math.min(tot, state.detStep < 0 ? 0 : state.detStep)) + ' / ' + tot;
      }
    }
    if(sp){
      const done = (state.detPlaying || state.detAnimProg > 0) && state.detAnimIdx >= 0 && state.detAnimIdx < tot
        ? state.detAnimIdx + state.detAnimProg
        : Math.max(0, Math.min(tot, state.detStep < 0 ? 0 : state.detStep));
      sp.style.width = Math.min(100, Math.round((done / tot) * 100)) + '%';
    }
  }

  function animateStrokes(strokes, startIdx, startProg){
    stopStrokeAnim();
    const svg = document.getElementById('stroke-svg');
    if(!svg) return;
    const paths = Array.from(svg.querySelectorAll('path.live-stroke'));
    const nums = Array.from(svg.querySelectorAll('text.stroke-num'));
    const tip = document.getElementById('pen-tip');
    const dark = document.documentElement.classList.contains('dark');
    const baseCol = dark ? '#FBF7F7' : '#181A1F';
    const activeCol = dark ? '#FB7185' : '#2563EB';
    const numActiveCol = dark ? '#FDA4AF' : '#2563EB';
    const numIdleCol = dark ? 'rgba(199,164,168,0.7)' : '#8E96A4';

    let idx = typeof startIdx === 'number' ? startIdx : 0;
    let initP = typeof startProg === 'number' ? Math.min(0.98, Math.max(0, startProg)) : 0;
    state.detTotal = paths.length;
    state.detStep = idx;
    state.detAnimIdx = idx;
    state.detAnimProg = initP;
    state.detPlaying = true;
    updatePlayUi(paths.length);

    paths.forEach((p, i) => {
      if(i < idx){
        p.style.strokeDasharray = ''; p.style.strokeDashoffset = '';
        p.setAttribute('stroke', baseCol); p.setAttribute('opacity', '1');
        if(nums[i]) nums[i].setAttribute('fill', numActiveCol);
      } else {
        p.style.strokeDasharray = ''; p.style.strokeDashoffset = '';
        p.setAttribute('stroke', baseCol); p.setAttribute('opacity', '0');
        if(nums[i]) nums[i].setAttribute('fill', numIdleCol);
      }
    });

    function runStroke(){
      if(!state.detPlaying || idx >= paths.length){
        state.detPlaying = false; state.detAnimIdx = -1; state.detAnimProg = 0;
        if(tip) tip.setAttribute('opacity','0');
        updatePlayUi(paths.length);
        return;
      }
      state.detAnimIdx = idx;
      const p = paths[idx];
      const len = Math.max(12, p.getTotalLength());
      const dur = Math.max(850, Math.min(1850, len*11+520)) / state.speed;
      const initialFrac = initP;
      initP = 0;
      p.setAttribute('stroke', activeCol);
      p.style.strokeDasharray = len;
      p.style.strokeDashoffset = len * (1 - initialFrac);
      p.setAttribute('opacity','1');
      if(nums[idx]) nums[idx].setAttribute('fill', numActiveCol);
      updatePlayUi(paths.length);

      let start = null;
      function frame(now){
        if(!state.detPlaying) return;
        if(start === null) start = now - initialFrac * dur;
        const rawT = Math.min(1, (now-start)/dur);
        const e = rawT<0.5 ? 2*rawT*rawT : 1-Math.pow(-2*rawT+2,2)/2;
        state.detAnimProg = e;
        p.style.strokeDashoffset = len*(1-e);
        if(tip){
          const pt = p.getPointAtLength(e*len);
          tip.setAttribute('transform','translate('+pt.x+','+pt.y+')');
          tip.setAttribute('opacity','1');
        }
        updatePlayUi(paths.length);
        if(rawT<1){ rafId = requestAnimationFrame(frame); }
        else {
          p.setAttribute('stroke', baseCol);
          p.style.strokeDasharray = ''; p.style.strokeDashoffset = '';
          state.detStep = idx + 1;
          state.detAnimProg = 0;
          if(tip) tip.setAttribute('opacity','0');
          if(idx + 1 >= paths.length){
            state.detPlaying = false; state.detAnimIdx = -1;
            updatePlayUi(paths.length);
          } else {
            idx++;
            state.detAnimIdx = idx;
            detPauseTimer = setTimeout(runStroke, 260/state.speed);
          }
        }
      }
      rafId = requestAnimationFrame(frame);
    }
    detBootTimer = setTimeout(runStroke, startProg ? 20 : 120);
  }

  function updateNavUi(){
    const nh=document.getElementById('nav-home'), nk=document.getElementById('nav-kanji'), np=document.getElementById('nav-practice'), ns=document.getElementById('nav-srs'), nd=document.getElementById('nav-due'), nsd=document.getElementById('nav-srs-due'), md=document.getElementById('menu-dot');
    const spb=document.getElementById('side-pbar'), spt=document.getElementById('side-ptxt'), spp=document.getElementById('side-ppct');
    if(nh) nh.classList.toggle('active', state.view==='home');
    if(nk) nk.classList.toggle('active', state.view==='detail'||state.view==='radical'||state.view==='word'||state.view==='practice');
    if(np) np.classList.toggle('active', state.view==='hub_practice');
    if(ns) ns.classList.toggle('active', state.view==='srs_review');
    const dc=dueCount();
    if(nd){ nd.textContent=dc+' due'; nd.style.display=dc>0?'inline-flex':'none'; }
    if(nsd){ nsd.textContent=dc+' due'; nsd.style.display=learned.size>0?'inline-flex':'none'; }
    if(md) md.classList.toggle('hidden', dc===0);
    const pctVal = Math.round((learned.size/DATA.kanji.length)*100);
    if(spb) spb.style.width = pctVal+'%';
    if(spp) spp.textContent = pctVal+'%';
    if(spt) spt.textContent = learned.size+' / '+DATA.kanji.length+' Kanji learned';
  }

  function render(){
    stopStrokeAnim();
    updateNavUi();
    const app = document.getElementById('app');

    // RADICALS VIEW
    if(state.view === 'radical'){
      const k = kMap.get(state.char) || DATA.kanji[0];
      const rad = DATA.radicals[k.rn];
      const sameRad = DATA.kanji.filter(x => x.rn === k.rn);
      const mn = visualMnemonicFor(k);
      const romSum = [romaji(k.kun[0]||'').replace(/\\./g,''), romaji(k.on[0]||'')].filter(Boolean).join(' / ');

      app.innerHTML =
        '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;margin-bottom:20px">' +
          '<button class="btn" id="back-detail">← Back to '+esc(k.c)+'</button>' +
          '<div class="view-tabs">' +
            '<button class="view-tab" id="tab-strokes">Strokes &amp; Readings</button>' +
            '<button class="view-tab active">Radicals</button>' +
            '<button class="view-tab" id="tab-practice">Practice</button>' +
          '</div>' +
        '</div>' +
        '<div class="detail-wrap" style="max-width:720px">' +
          '<div class="detail-hero">' +
            '<div class="detail-big jp">'+esc(k.c)+'</div>' +
            '<h1 class="serif" style="margin:0;font-size:28px">“'+esc(k.m[0])+'” — Radicals &amp; Visual Memory</h1>' +
            '<div style="color:var(--teal);font-weight:600;font-size:14px">JLPT '+esc(k.l)+(romSum?' · '+esc(romSum):'')+' · '+k.sc+' strokes</div>' +
          '</div>' +
          '<div class="soft-card" style="text-align:left">' +
            '<div style="font-size:12px;font-weight:700;color:var(--teal);margin-bottom:10px">Radical</div>' +
            (rad ? '<div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap"><div style="width:60px;height:60px;border-radius:14px;background:var(--tile-bg);display:flex;align-items:center;justify-content:center;font-size:34px;font-weight:700" class="jp">'+esc(rad.variant||rad.char)+'</div><div><div style="font-size:18px;font-weight:700;text-transform:capitalize">'+esc(rad.meaning)+' <span style="color:var(--teal);font-size:14px;font-weight:500">('+esc(rad.name)+')</span></div><div style="font-size:12px;color:var(--muted);margin-top:3px">Radical #'+rad.num+' · Base: <strong class="jp">'+esc(rad.char)+'</strong>'+(rad.variant?' · Side/top: <strong class="jp">'+esc(rad.variant)+'</strong>':'')+'</div></div></div>' : '<div>Unavailable</div>') +
            (mn.parts.length ? '<div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--border)"><div style="font-size:12px;font-weight:600;color:var(--teal);margin-bottom:6px">Visual Parts Inside「'+esc(k.c)+'」</div><div>'+mn.parts.map(p=>'<span class="chip" style="cursor:default"><strong class="jp" style="font-size:16px">'+esc(p.symbol)+'</strong><span>'+esc(p.gloss)+'</span></span>').join('')+'</div></div>' : '') +
          '</div>' +
          '<div class="soft-card" style="text-align:left">' +
            '<div style="font-size:12px;font-weight:700;color:var(--teal);margin-bottom:6px">✨ Visual Concept (Roman Urdu)</div>' +
            '<div style="font-size:15px;line-height:1.6">'+esc(mn.visual)+'</div>' +
            '<div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--border)">' +
              '<div style="font-size:12px;font-weight:700;color:#D97706;margin-bottom:6px">💡 Memory Trick (Roman Urdu &amp; Romaji)</div>' +
              '<div style="font-size:15px;font-weight:600;line-height:1.6">'+esc(mn.trick)+'</div>' +
            '</div>' +
          '</div>' +
          '<div class="soft-card" style="text-align:left">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><h3 class="serif" style="margin:0">Related Kanji in JLPT N5–N3</h3><span style="font-size:12px;color:var(--teal);font-weight:600">'+sameRad.length+' Kanji</span></div>' +
            '<div class="kanji-grid">' +
              sameRad.map(rk => '<div class="kanji-tile '+(rk.c===k.c?'learned-tile':'')+'" data-rad-open="'+esc(rk.c)+'"><span class="kanji-char jp">'+esc(rk.c)+'</span><span class="kanji-mean">'+esc(rk.m[0])+'</span><span class="kanji-lvl">'+esc(rk.l)+'</span></div>').join('') +
            '</div>' +
          '</div>' +
        '</div>';

      document.getElementById('back-detail').onclick = () => { state.view='detail'; render(); topZero(); };
      document.getElementById('tab-strokes').onclick = () => { state.view='detail'; render(); topZero(); };
      document.getElementById('tab-practice').onclick = () => { state.view='practice'; render(); topZero(); };
      app.querySelectorAll('[data-rad-open]').forEach(el => {
        el.onclick = () => { const ch=el.getAttribute('data-rad-open'); if(kMap.has(ch)){ state.char=ch; render(); topZero(); } };
      });
      return;
    }

    // WORD DETAIL VIEW
    if(state.view === 'word'){
      const k = kMap.get(state.char) || DATA.kanji[0];
      const words = [...customWords.filter(w=>w.w.includes(k.c)), ...DATA.vocab.filter(w=>w.w.includes(k.c))];
      const w = words[state.wordIdx] || words[0];
      if(!w){ state.view='detail'; render(); topZero(); return; }
      const ks = Array.from(new Set(kanjiChars(w.w)));

      app.innerHTML =
        '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;margin-bottom:20px">' +
          '<button class="btn" id="back-detail">← Back to '+esc(k.c)+'</button>' +
          '<div class="view-tabs">' +
            '<button class="view-tab" id="tab-strokes">Strokes &amp; Readings</button>' +
            '<button class="view-tab" id="tab-radicals">Radicals</button>' +
            '<button class="view-tab active jp">'+esc(w.w)+'</button>' +
          '</div>' +
        '</div>' +
        '<div class="detail-wrap" style="max-width:720px">' +
          '<div class="detail-hero">' +
            '<div class="detail-big jp" style="font-size:78px">'+esc(w.w)+'</div>' +
            '<div style="font-size:18px;font-weight:600"><span class="jp">'+esc(w.r)+'</span> <span style="color:var(--teal)">('+esc(romaji(w.r))+')</span></div>' +
            '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">' +
              '<span class="btn btn-teal">'+(w.isCustom?'Saved Word':'JLPT '+esc(w.j))+(w.p?' · '+esc(w.p):'')+'</span>' +
              '<button class="btn" id="word-speak">🔊 Listen</button>' +
              '<button class="btn" id="word-combiner">🔍 Search in Combiner</button>' +
            '</div>' +
          '</div>' +
          '<div class="soft-card"><div style="color:var(--teal);font-size:13px">Meaning</div><div style="font-size:22px;font-weight:600;margin-top:6px">'+esc(w.m.join('; '))+'</div></div>' +
          (ks.length ? '<div class="soft-card" style="text-align:left"><div style="font-size:12px;font-weight:700;color:var(--teal);margin-bottom:10px">Kanji Combined in「'+esc(w.w)+'」 (tap any Kanji to open)</div><div class="kanji-grid">'+ks.map(c=>{const km2=getK(c);return '<div class="kanji-tile" data-jump="'+esc(c)+'" style="padding:14px 8px"><span class="kanji-char jp">'+esc(c)+'</span><span class="kanji-mean">'+esc(km2?km2.m[0]:'')+'</span></div>';}).join('')+'</div></div>' : '') +
          '<div class="soft-card" style="text-align:left"><div style="font-size:12px;font-weight:700;color:#D97706;margin-bottom:6px">💡 Concept &amp; Memory Tip (Roman Urdu &amp; Romaji)</div><div style="font-size:15px;line-height:1.6">'+esc(w.notes||storyFor(w))+'</div></div>' +
          (words.length > 1 ? '<div class="soft-card" style="text-align:left"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><h3 class="serif" style="margin:0">More Words With「<span class="jp">'+esc(k.c)+'</span>」</h3><span style="font-size:12px;color:var(--teal);font-weight:600">'+words.length+' Words</span></div><div class="kanji-grid">'+words.map((item, idx)=>'<div class="kanji-tile '+(idx===state.wordIdx?'learned-tile':'')+'" data-word-idx="'+idx+'" style="padding:12px 8px"><span class="kanji-char jp" style="font-size:22px;word-break:break-all">'+esc(item.w)+'</span><span class="kanji-mean" style="color:var(--text)">'+esc(item.m[0])+'</span><span class="kanji-lvl">'+(item.isCustom?'Saved':esc(item.j))+'</span></div>').join('')+'</div></div>' : '') +
        '</div>';

      document.getElementById('back-detail').onclick = () => { state.view='detail'; render(); topZero(); };
      document.getElementById('tab-strokes').onclick = () => { state.view='detail'; render(); topZero(); };
      document.getElementById('tab-radicals').onclick = () => { state.view='radical'; render(); topZero(); };
      document.getElementById('word-speak').onclick = () => sayJp(w.r, true);
      document.getElementById('word-combiner').onclick = () => { state.view='home'; state.q=w.w; render(); topZero(); };
      app.querySelectorAll('[data-jump]').forEach(jb => {
        jb.onclick = () => { const ch=jb.getAttribute('data-jump'); if(kMap.has(ch)){ state.char=ch; state.view='detail'; state.detStageMode='animate'; state.detStep=-1; render(); topZero(); } };
      });
      app.querySelectorAll('[data-word-idx]').forEach(el => {
        el.onclick = () => { state.wordIdx=+el.getAttribute('data-word-idx'); render(); topZero(); };
      });
      return;
    }

    // PER-KANJI PRACTICE VIEW (CONTINUOUS REPEATING LOOP UNTIL END PRACTICE)
    if(state.view === 'practice'){
      const k = kMap.get(state.char) || DATA.kanji[0];
      const isL = learned.has(k.c);
      if(!state.pChar || state.pChar !== k.c){
        clearPLoop();
        state.pChar = k.c; state.pStage = 1; state.pStroke = 0; state.pRounds = 0; state.pDone = false;
        state.pMistakes = 0; state.pPeek = false; state.pType = 'idle';
        state.pMsg = 'Start at the glowing dot and trace along the highlighted stroke.';
      }
      const totalSteps = Math.max(1, k.st.length * 3);
      const doneSteps = state.pDone ? totalSteps : ((state.pStage - 1) * k.st.length + state.pStroke);
      const pPct = Math.round((doneSteps / totalSteps) * 100);
      const dark = document.documentElement.classList.contains('dark');
      const strokeCol = dark ? '#FBF7F7' : '#181A1F';
      const urSum = formatUr(k, 2);
      const stageTips = {
        1: 'Pehla step: Har stroke ko glowing dot se shuru karke teer ke saath trace karein.',
        2: 'Doosra step: Halka saaya reh gaya hai, ab khud sahi tarteeb se strokes likhein.',
        3: 'Teesra step: Ab bina dekhe zehan se poori Kanji likh kar yaad pakki karein!'
      };
      const stageNames = { 1: 'Step 1 · Guided Trace', 2: 'Step 2 · Faded Memory', 3: 'Step 3 · Write From Memory' };
      const kIdx = DATA.kanji.findIndex(x=>x.c===k.c);
      const nextK = kIdx>=0 && kIdx+1<DATA.kanji.length ? DATA.kanji[kIdx+1] : DATA.kanji[0];

      app.innerHTML =
        '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;margin-bottom:20px">' +
          '<button class="btn" id="back-detail">← Back to '+esc(k.c)+'</button>' +
          '<div class="view-tabs">' +
            '<button class="view-tab" id="tab-strokes">Strokes &amp; Readings</button>' +
            '<button class="view-tab" id="tab-radicals">Radicals</button>' +
            '<button class="view-tab active">Practice</button>' +
          '</div>' +
        '</div>' +
        '<div class="detail-wrap" style="max-width:620px">' +
          '<div style="display:flex;align-items:center;gap:10px">' +
            '<div style="flex:1;height:14px;background:var(--border);border-radius:999px;overflow:hidden;padding:2px"><div style="height:100%;width:'+Math.max(4,pPct)+'%;background:var(--accent);border-radius:999px;transition:width .25s"></div></div>' +
            '<strong style="font-size:12px;color:var(--teal)">'+pPct+'%</strong>' +
            '<span class="btn" style="padding:3px 10px;border-radius:99px;background:var(--surface);color:var(--accent);cursor:default">↻ Round '+(state.pRounds+(state.pDone?0:1))+'</span>' +
          '</div>' +
          '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">' +
            [1,2,3].map(s => '<button class="btn '+(state.pStage===s&&!state.pDone?'btn-primary':'')+'" data-pstage="'+s+'" style="justify-content:center;'+(state.pDone||state.pStage>s?(dark?'background:rgba(100,13,20,0.65);color:#FDA4AF;border-color:rgba(251,113,133,0.4)':'background:#EEF4FF;color:#2563EB;border-color:#BFDBFE'):'')+'">'+(s===1?'1. Trace':s===2?'2. Faint':'3. Memory')+'</button>').join('') +
          '</div>' +
          '<div class="soft-card" style="display:flex;flex-direction:column;gap:10px;text-align:left">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">' +
              '<div style="display:flex;align-items:center;gap:14px">' +
                '<div style="width:54px;height:54px;border-radius:14px;background:var(--surface-soft);border:1px solid var(--border);display:flex;align-items:center;justify-content:center;font-size:30px;font-weight:700" class="jp">'+(state.pStage===3&&!state.pDone&&!state.pPeek?'?':esc(k.c))+'</div>' +
                '<div><div style="font-size:12px;font-weight:700;color:var(--accent)">'+stageNames[state.pStage]+' · JLPT '+esc(k.l)+'</div><div style="font-size:20px;font-weight:700" class="serif">Write “'+esc(k.m[0])+'”</div>'+(urSum?'<div style="font-size:12px;color:var(--teal)">'+esc(urSum)+'</div>':'')+'</div>' +
              '</div>' +
              '<div style="font-size:12px;font-weight:700;color:var(--teal)">Stroke '+Math.min(state.pStroke+1,k.st.length)+'/'+k.st.length+'</div>' +
            '</div>' +
            ((k.on.length || k.kun.length) ? (
              '<div style="display:flex;flex-wrap:wrap;gap:6px;padding-top:8px;border-top:1px solid var(--border)">' +
                k.on.map(r => { const h=toHira(r), rm=romaji(r); return '<button type="button" class="btn" data-sayr="'+esc(h)+'" style="padding:4px 9px;font-size:12px;border-radius:9px" title="Listen Onyomi">🔊 <strong style="font-size:10px;color:var(--accent);text-transform:uppercase">On</strong> <span class="jp" style="font-weight:700">'+esc(h)+'</span> <span style="color:var(--teal)">'+esc(rm)+'</span></button>'; }).join('') +
                k.kun.map(r => { const rm=romaji(r).replace(/\\./g,''); return '<button type="button" class="btn" data-sayr="'+esc(r)+'" style="padding:4px 9px;font-size:12px;border-radius:9px" title="Listen Kunyomi">🔊 <strong style="font-size:10px;color:var(--teal);text-transform:uppercase">Kun</strong> <span class="jp" style="font-weight:700">'+esc(r)+'</span> <span style="color:var(--teal)">'+esc(rm)+'</span></button>'; }).join('') +
              '</div>'
            ) : '') +
          '</div>' +
          (state.pDone ? (
            '<div class="soft-card" style="padding:28px">' +
              '<div style="font-size:70px;font-weight:700;line-height:1" class="jp">'+esc(k.c)+'</div>' +
              '<h2 class="serif" style="margin:12px 0 6px">Practice Session Ended</h2>' +
              '<p style="color:var(--teal);font-size:14px">Shabash! Aapne “'+esc(k.m[0])+'” ('+esc(k.c)+') ke <strong>'+state.pRounds+'</strong> '+(state.pRounds===1?'round':'rounds')+' practice kiye.</p>' +
              '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:14px">' +
                '<button class="btn '+(isL?'btn-green':'btn-primary')+'" id="p-learn">'+(isL?'✓ Learned':'Mark as Learned')+'</button>' +
                '<button class="btn" id="p-restart">↻ Practice Again</button>' +
                (nextK&&nextK.c!==k.c ? '<button class="btn btn-teal" id="p-nextk">Next Kanji: '+esc(nextK.c)+' →</button>' : '') +
              '</div>' +
            '</div>'
          ) : (
            '<div class="stroke-box" id="p-pad-wrap">' +
              '<div class="stroke-pad-inner" id="p-pad">' +
                '<svg id="p-svg" viewBox="0 0 109 109" width="100%" height="100%" style="pointer-events:none">' +
                  '<rect x="1.5" y="1.5" width="106" height="106" rx="4" fill="none" stroke="'+(dark?'#6E1821':'#D6CAB6')+'" stroke-width="0.6" opacity="0.7"/>' +
                  '<line x1="54.5" y1="2" x2="54.5" y2="107" stroke="'+(dark?'#6E1821':'#D6CAB6')+'" stroke-width="0.6" stroke-dasharray="2.5 2.5" opacity="0.7"/>' +
                  '<line x1="2" y1="54.5" x2="107" y2="54.5" stroke="'+(dark?'#6E1821':'#D6CAB6')+'" stroke-width="0.6" stroke-dasharray="2.5 2.5" opacity="0.7"/>' +
                  k.st.map((d,i) => {
                    if(i < state.pStroke) return '<path class="p-sample" data-idx="'+i+'" d="'+esc(d)+'" fill="none" stroke="'+strokeCol+'" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"/>';
                    const showG = state.pStage===1 || state.pStage===2 || state.pPeek;
                    const isC = i===state.pStroke && (state.pStage===1 || state.pPeek);
                    const gCol = isC ? (dark ? '#FB7185' : '#3B82F6') : (dark ? '#5C1B22' : '#D5D0C5');
                    return '<path class="p-sample" data-idx="'+i+'" d="'+esc(d)+'" fill="none" stroke="'+(showG?gCol:'transparent')+'" stroke-width="'+(isC?'5.4':'4.2')+'" stroke-linecap="round" stroke-linejoin="round" '+(isC?'stroke-dasharray="3 3"':'')+'/>';
                  }).join('') +
                  (() => {
                    if(!(state.pStage===1 || state.pPeek) || state.pStroke>=k.st.length) return '';
                    const d = k.st[state.pStroke];
                    const m = d.match(/^[Mm]\\s*(-?\\d+(?:\\.\\d+)?)[,\\s]+(-?\\d+(?:\\.\\d+)?)/);
                    if(!m) return '';
                    return '<circle cx="'+m[1]+'" cy="'+m[2]+'" r="5.2" fill="#10B981" opacity="0.28"/><circle cx="'+m[1]+'" cy="'+m[2]+'" r="3.0" fill="#10B981"/>';
                  })() +
                '</svg>' +
                '<canvas class="pad-canvas" id="p-canvas"></canvas>' +
              '</div>' +
            '</div>' +
            '<div class="soft-card" style="padding:12px 16px;text-align:left;'+(state.pType==='good'?(dark?'background:rgba(100,13,20,0.65);color:#FECDD3;border-color:rgba(251,113,133,0.45)':'background:#EEF4FF;color:#1D4ED8;border-color:#BFDBFE'):state.pType==='retry'?(dark?'background:rgba(120,53,15,0.45);color:#FDE68A;border-color:#92400E':'background:#FEF3C7;color:#92400E;border-color:#FCD34D'):'background:var(--surface);color:var(--teal)')+'">'+esc(state.pMsg)+'</div>' +
            '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">' +
              '<button class="btn" id="p-speak">🔊 Speak</button>' +
              '<button class="btn" id="p-mute">'+(state.muted?'🔇 Sound Off':'🔔 Sound On')+'</button>' +
              (state.pStage>1 ? '<button class="btn" id="p-peek">'+(state.pPeek?'Hide Guide':'👁 Peek Next Stroke')+'</button>' : '') +
              '<button class="btn" id="p-restart">↻ Restart</button>' +
              '<button class="btn btn-primary" id="p-end">✓ End Practice</button>' +
            '</div>'
          )) +
          '<div class="soft-card" style="text-align:left"><div style="font-size:12px;font-weight:700;color:#D97706;margin-bottom:4px">💡 Practice Tip (Roman Urdu)</div><div style="font-size:14px">'+esc(stageTips[state.pStage])+'</div></div>' +
        '</div>';

      document.getElementById('back-detail').onclick = () => { clearPLoop(); state.view='detail'; render(); topZero(); };
      document.getElementById('tab-strokes').onclick = () => { clearPLoop(); state.view='detail'; render(); topZero(); };
      document.getElementById('tab-radicals').onclick = () => { clearPLoop(); state.view='radical'; render(); topZero(); };
      const spBtn = document.getElementById('p-speak');
      if(spBtn) spBtn.onclick = () => sayJp(spokenReading(k), true);
      app.querySelectorAll('[data-sayr]').forEach(b => b.onclick = () => sayJp(b.getAttribute('data-sayr'), true));
      const mtBtn = document.getElementById('p-mute');
      if(mtBtn) mtBtn.onclick = () => { state.muted = !state.muted; render(); };
      app.querySelectorAll('[data-pstage]').forEach(b => {
        b.onclick = () => { clearPLoop(); state.pStage=+b.getAttribute('data-pstage'); state.pStroke=0; state.pDone=false; state.pPeek=false; state.pType='idle'; state.pMsg='Trace each stroke in order.'; render(); };
      });
      const rBtn = document.getElementById('p-restart');
      if(rBtn) rBtn.onclick = () => { clearPLoop(); state.pStage=1; state.pStroke=0; state.pRounds=0; state.pDone=false; state.pMistakes=0; state.pPeek=false; state.pType='idle'; state.pMsg='Start at the glowing dot.'; render(); };
      const endBtn = document.getElementById('p-end');
      if(endBtn) endBtn.onclick = () => { clearPLoop(); sndFanfare(); state.pDone=true; state.pType='good'; render(); };
      const lBtn = document.getElementById('p-learn');
      if(lBtn) lBtn.onclick = () => { toggleLearnedChar(k.c); render(); };
      const nkBtn = document.getElementById('p-nextk');
      if(nkBtn) nkBtn.onclick = () => { clearPLoop(); state.char=nextK.c; state.pChar=''; render(); topZero(); };
      const pkBtn = document.getElementById('p-peek');
      if(pkBtn) pkBtn.onclick = () => { state.pPeek=!state.pPeek; render(); };

      const pPad = document.getElementById('p-pad'), pCanv = document.getElementById('p-canvas');
      const targetEl = app.querySelector('.p-sample[data-idx="'+state.pStroke+'"]');
      if(pPad && pCanv && targetEl && !state.pDone){
        attachSmoothPad(pPad, pCanv, targetEl, k, state.pStroke,
          () => {
            clearPLoop();
            state.pPeek = false; state.pStroke++;
            if(state.pStroke >= k.st.length){
              if(state.pStage < 3){
                sndOk(); sayJp(spokenReading(k));
                const ns = state.pStage + 1;
                state.pType='good'; state.pMsg='Great! Moving to '+stageNames[ns]+'!';
                render();
                state.pLoopTimer = setTimeout(() => { state.pStage=ns; state.pStroke=0; render(); }, 650);
              } else {
                state.pRounds++;
                sndFanfare(); sayJp(spokenReading(k));
                state.pType='good'; state.pMsg='Shabash! Round '+state.pRounds+' mukammal! Repeating Step 1 — click "End Practice" when ready.';
                render();
                state.pLoopTimer = setTimeout(() => { state.pStage=1; state.pStroke=0; render(); }, 850);
              }
            } else {
              state.pType='good'; state.pMsg='Nice! Stroke '+state.pStroke+'/'+k.st.length+' locked in.';
              render();
            }
          },
          () => {
            state.pMistakes++;
            const wrap = document.getElementById('p-pad-wrap');
            if(wrap) wrap.classList.add('shake');
            state.pType='retry';
            state.pMsg='Start at the glowing dot and trace along stroke '+(state.pStroke+1)+'.';
            render();
          }
        );
      }
      return;
    }

    // HUB PRACTICE STUDIO VIEW (ANKI + DUOLINGO + WORDS + QUIZ + WRITING)
    if(state.view === 'hub_practice'){
      const lList = learnedList();
      state.hubSelChars = state.hubSelChars.filter(c => learned.has(c));
      const dueList = dueLearnedList();
      const masteredCnt = lList.filter(k => srsMap[k.c] && srsMap[k.c].intervalDays >= 3).length;
      const pool = activePoolFor();
      const readyWords = matchingWordsFor(pool);
      const kanaLbl = k => k.kun&&k.kun[0] ? k.kun[0].replace(/\\./g,'') : (k.on&&k.on[0] ? toHira(k.on[0]) : '');
      const romLbl = k => [k.kun&&k.kun[0]?romaji(k.kun[0]).replace(/\\./g,''):'', k.on&&k.on[0]?romaji(k.on[0]):''].filter(Boolean).slice(0,2).join(' / ');

      if(lList.length === 0){
        app.innerHTML =
          '<div class="detail-wrap" style="max-width:520px">' +
            '<button class="btn" id="hub-back" style="align-self:flex-start">← Back to Home</button>' +
            '<div class="soft-card" style="padding:30px">' +
              '<div style="font-size:38px;margin-bottom:8px">✓</div>' +
              '<h1 class="serif" style="margin:0 0 8px;font-size:26px">Your Practice Deck Is Empty</h1>' +
              '<p style="color:var(--teal);font-size:14px;margin:0 0 18px">Practice aur Anki Review mein sirf wahi Kanji aati hain jinhein aap padh kar list mein tick (✓) karte hain. Pehle Kanji list se jo Kanji padh chuke hain unhein tick karein.</p>' +
              '<button class="btn btn-primary" id="hub-go-kanji">Browse &amp; Tick Kanji</button>' +
            '</div>' +
          '</div>';
        document.getElementById('hub-back').onclick = () => { state.view='home'; render(); topZero(); };
        document.getElementById('hub-go-kanji').onclick = () => { state.view='home'; render(); setTimeout(()=>{ const el=document.getElementById('kanji-grid-sec'); if(el) el.scrollIntoView({behavior:'smooth'}); },60); };
        return;
      }

      if(state.hubScreen === 'lobby'){
        const canStart = state.hubMode==='words' ? readyWords.length > 0 : pool.length > 0;
        const startLabel = !canStart
          ? (state.hubSource==='selected' ? 'Select at least 1 Kanji above to start' : 'No matching words found for these Kanji')
          : (state.hubMode==='anki' ? '▶ Start Anki Review ('+pool.length+' cards)' : state.hubMode==='duolingo' ? '▶ Start Duolingo Lesson' : state.hubMode==='words' ? '▶ Practice Words ('+Math.min(10,readyWords.length)+' words)' : state.hubMode==='writing' ? '▶ Start Writing ('+Math.min(10,pool.length)+' Kanji)' : '▶ Start Quiz ('+Math.min(8,pool.length)+' Kanji)');
        const modes = [
          { id:'anki', title:'Anki Review (SRS)', desc:'Flip cards & rate Again / Hard / Good / Easy like Anki', badge: dueList.length+' due' },
          { id:'duolingo', title:'Duolingo Lesson', desc:'Hearts, XP streaks, Word-Tile Builder, Match Pairs & Audio', badge: 'Hearts · XP' },
          { id:'words', title:'Words Practice', desc:'Compound words formed from your Kanji + meanings', badge: readyWords.length+' words' },
          { id:'quiz', title:'Quiz & Listening', desc:'Choose similar Kanji, readings & Japanese audio drills', badge: 'MCQs + Audio' },
          { id:'writing', title:'Writing Drill', desc:'Guided stroke-order & memory writing with smooth ink', badge: 'Strokes' }
        ];
        const randOpts = [5,8,12,lList.length].filter((v,i,a)=>v>0&&a.indexOf(v)===i);

        const dark = document.documentElement.classList.contains('dark');
        app.innerHTML =
          '<div class="detail-wrap" style="max-width:680px">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px">' +
              '<button class="btn" id="hub-back">← Back to Home</button>' +
              '<button class="btn" id="hub-mute">'+(state.muted?'🔇 Audio Off':'🔊 Audio On')+'</button>' +
            '</div>' +
            '<div class="soft-card" style="text-align:left">' +
              '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:14px">' +
                '<div><h1 class="serif" style="margin:0;font-size:26px">Practice Studio</h1><div style="font-size:12px;color:var(--teal);margin-top:2px">Only your ticked / learned Kanji appear here.</div></div>' +
                '<div style="display:flex;gap:6px"><span class="btn" style="'+(dark?'background:rgba(100,13,20,0.65);color:#FDA4AF;border-color:rgba(251,113,133,0.4)':'background:#EEF4FF;color:#2563EB;border-color:#BFDBFE')+';cursor:default">'+dueList.length+' Due</span><span class="btn" style="cursor:default">'+lList.length+' Learned</span></div>' +
              '</div>' +
              '<div class="stat-grid">' +
                '<div class="stat-box"><div style="font-size:20px;font-weight:800;color:var(--accent)">'+dueList.length+'</div><div style="font-size:11px;color:var(--teal)">Anki Due Now</div></div>' +
                '<div class="stat-box"><div style="font-size:20px;font-weight:800">'+masteredCnt+'</div><div style="font-size:11px;color:var(--teal)">Mastered (3d+)</div></div>' +
                '<div class="stat-box"><div style="font-size:20px;font-weight:800;color:var(--teal)">'+readyWords.length+'</div><div style="font-size:11px;color:var(--teal)">Words Ready</div></div>' +
              '</div>' +
            '</div>' +
            '<div style="font-size:11px;font-weight:800;letter-spacing:0.06em;color:var(--teal);text-transform:uppercase;padding:0 4px">1. Choose Practice Type</div>' +
            '<div class="mode-grid">' +
              modes.map(m => '<button class="mode-card '+(state.hubMode===m.id?'active':'')+'" data-hmode="'+m.id+'"><div style="flex:1"><div style="display:flex;align-items:center;justify-content:space-between;gap:6px"><strong>'+m.title+'</strong><span style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:99px;background:var(--surface-soft);border:1px solid var(--border);color:var(--teal)">'+m.badge+'</span></div><div style="font-size:12px;color:var(--teal);margin-top:4px">'+m.desc+'</div></div></button>').join('') +
            '</div>' +
            '<div class="soft-card" style="text-align:left;display:flex;flex-direction:column;gap:12px">' +
              '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px">' +
                '<span style="font-size:11px;font-weight:800;letter-spacing:0.06em;color:var(--teal);text-transform:uppercase">2. Select Kanji Scope</span>' +
                (state.hubMode==='anki' ? '<div class="view-tabs"><button class="view-tab '+(state.hubDir==='kanji_front'?'active':'')+'" data-hdir="kanji_front">Front: Kanji</button><button class="view-tab '+(state.hubDir==='meaning_front'?'active':'')+'" data-hdir="meaning_front">Front: Meaning + Audio</button></div>' : '') +
              '</div>' +
              '<div class="scope-grid">' +
                '<button class="scope-btn '+(state.hubSource==='due_all'?'active':'')+'" data-hsrc="due_all">'+(state.hubMode==='anki'?(dueList.length>0?'Due ('+dueList.length+')':'All ('+lList.length+')'):'Due / Smart')+'</button>' +
                '<button class="scope-btn '+(state.hubSource==='random'?'active':'')+'" data-hsrc="random">Random</button>' +
                '<button class="scope-btn '+(state.hubSource==='selected'?'active':'')+'" data-hsrc="selected">'+(state.hubSelChars.length>0?'Selected ('+state.hubSelChars.length+')':'Selected Kanji')+'</button>' +
              '</div>' +
              (state.hubSource==='random' ? '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:12px"><span style="color:var(--teal)">Random Kanji from your '+lList.length+' learned cards:</span><div style="display:flex;gap:6px">'+randOpts.map(c=>'<button class="btn '+(state.hubRandCnt===c?'btn-primary':'')+'" style="padding:4px 10px" data-hrand="'+c+'">'+(c===lList.length?'All':c)+'</button>').join('')+'</div></div>' : '') +
              (state.hubSource==='selected' ? (
                '<div style="display:flex;flex-direction:column;gap:8px">' +
                  '<div style="display:flex;align-items:center;justify-content:space-between;font-size:12px"><span style="color:var(--teal)">Tap Kanji to practice ('+state.hubSelChars.length+' selected):</span><div style="display:flex;gap:10px"><button class="btn" style="padding:3px 9px" id="h-sel-all">Select All</button>'+(state.hubSelChars.length>0?'<button class="btn" style="padding:3px 9px" id="h-sel-clr">Clear</button>':'')+'</div></div>' +
                  '<div class="pick-grid">' +
                    lList.map(k => { const pk=state.hubSelChars.includes(k.c); return '<button class="pick-tile '+(pk?'picked':'')+'" data-hpick="'+esc(k.c)+'"><span class="jp" style="font-size:22px;font-weight:700;line-height:1.1">'+esc(k.c)+'</span><span style="font-size:10px;color:var(--teal);max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+esc(k.m[0])+'</span></button>'; }).join('') +
                  '</div>' +
                '</div>'
              ) : '') +
            '</div>' +
            '<button class="btn '+(canStart?'btn-primary':'')+'" id="hub-start" '+(canStart?'':'disabled')+' style="width:100%;padding:15px;font-size:15px;font-weight:800;border-radius:14px;'+(canStart?'':'opacity:0.5')+'">'+startLabel+'</button>' +
          '</div>';

        document.getElementById('hub-back').onclick = () => { state.view='home'; render(); topZero(); };
        document.getElementById('hub-mute').onclick = () => { state.muted=!state.muted; render(); };
        app.querySelectorAll('[data-hmode]').forEach(b => b.onclick = () => { sndTap(); state.hubMode=b.getAttribute('data-hmode'); render(); });
        app.querySelectorAll('[data-hsrc]').forEach(b => b.onclick = () => { sndTap(); state.hubSource=b.getAttribute('data-hsrc'); render(); });
        app.querySelectorAll('[data-hdir]').forEach(b => b.onclick = () => { state.hubDir=b.getAttribute('data-hdir'); render(); });
        app.querySelectorAll('[data-hrand]').forEach(b => b.onclick = () => { state.hubRandCnt=Number(b.getAttribute('data-hrand')); render(); });
        app.querySelectorAll('[data-hpick]').forEach(b => b.onclick = () => {
          sndTap(); const ch=b.getAttribute('data-hpick');
          state.hubSelChars = state.hubSelChars.includes(ch) ? state.hubSelChars.filter(x=>x!==ch) : state.hubSelChars.concat([ch]);
          render();
        });
        const saBtn = document.getElementById('h-sel-all');
        if(saBtn) saBtn.onclick = () => { state.hubSelChars = lList.map(k=>k.c); render(); };
        const scBtn = document.getElementById('h-sel-clr');
        if(scBtn) scBtn.onclick = () => { state.hubSelChars = []; render(); };
        const stBtn = document.getElementById('hub-start');
        if(stBtn && canStart) stBtn.onclick = startHubSession;
        return;
      }

      if(state.hubScreen === 'summary'){
        const acc = state.hubTot > 0 ? Math.round((state.hubOk/state.hubTot)*100) : 100;
        const darkSum = document.documentElement.classList.contains('dark');
        app.innerHTML =
          '<div class="detail-wrap" style="max-width:560px">' +
            '<div class="soft-card" style="padding:30px">' +
              '<div style="font-size:44px">🏆</div>' +
              '<h1 class="serif" style="margin:8px 0 6px;font-size:28px">Session Complete!</h1>' +
              '<p style="color:var(--teal);font-size:14px;margin:0 0 18px">Shabash! Aapke Anki spaced repetition intervals update ho gaye hain.</p>' +
              '<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin-bottom:18px">' +
                '<div class="stat-box"><div style="font-size:11px;color:var(--teal)">Items Practiced</div><div style="font-size:24px;font-weight:800">'+state.hubTot+'</div></div>' +
                '<div class="stat-box" style="'+(darkSum?'background:rgba(100,13,20,0.65);color:#FECDD3;border-color:rgba(251,113,133,0.45)':'background:#EEF4FF;color:#1D4ED8;border-color:#BFDBFE')+'"><div style="font-size:11px">Accuracy</div><div style="font-size:24px;font-weight:800">'+acc+'%</div></div>' +
              '</div>' +
              (state.hubSummary.length ? (
                '<div style="text-align:left;margin-bottom:18px"><div style="font-size:11px;font-weight:800;color:var(--teal);text-transform:uppercase;margin-bottom:8px">Next Review Schedule</div><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(145px,1fr));gap:8px">' +
                  state.hubSummary.map(s => '<button class="btn" data-hsum="'+esc(s.c)+'" style="display:flex;align-items:center;gap:8px;text-align:left;padding:8px 10px;'+(s.good?(darkSum?'background:rgba(100,13,20,0.6);color:#FECDD3;border-color:rgba(251,113,133,0.4)':'background:#EEF4FF;color:#1D4ED8;border-color:#BFDBFE'):(darkSum?'background:rgba(120,53,15,0.45);color:#FDE68A;border-color:#92400E':'background:#FEF3C7;color:#92400E;border-color:#FCD34D'))+'"><span class="jp" style="font-size:24px;font-weight:700">'+esc(s.c)+'</span><span><div style="font-size:11px;font-weight:700">'+esc(s.m)+'</div><div style="font-size:10px;opacity:0.75">⏱ '+esc(s.lbl)+'</div></span></button>').join('') +
                '</div></div>'
              ) : '') +
              '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">' +
                '<button class="btn btn-primary" id="hub-again">↻ Practice Again</button>' +
                '<button class="btn" id="hub-menu">Practice Menu</button>' +
              '</div>' +
            '</div>' +
          '</div>';
        app.querySelectorAll('[data-hsum]').forEach(b => b.onclick = () => { state.view='detail'; state.char=b.getAttribute('data-hsum'); render(); topZero(); });
        document.getElementById('hub-again').onclick = startHubSession;
        document.getElementById('hub-menu').onclick = () => { state.hubScreen='lobby'; render(); topZero(); };
        return;
      }

      // FOCUSED SESSION SCREEN
      const qs = state.hubQueue || [];
      const cur = qs[state.hubIdx] || null;
      if(!cur){ state.hubScreen='lobby'; render(); return; }
      const pct = qs.length ? Math.round((state.hubIdx/qs.length)*100) : 0;
      const dark = document.documentElement.classList.contains('dark');
      const strokeCol = dark ? '#FBF7F7' : '#181A1F';
      const curTip = (cur.type==='word_meaning' || cur.type==='word_fill' || cur.type==='duo_tile_word') ? storyFor(cur.w) : visualMnemonicFor(cur.t).trick;

      const finishItem = (kChar, rating, nextRec) => {
        srsMap[kChar] = nextRec; saveSrs();
        const kObj = getK(kChar) || cur.t;
        state.hubSummary = state.hubSummary.filter(x=>x.c!==kChar).concat([{ c:kChar, m:kObj.m[0], lbl:fmtInterval(nextRec), good:rating!=='again' }]);
      };

      let bodyHtml = '';
      if(cur.type === 'anki_card'){
        const k = cur.t;
        const ivs = previewAnki(k.c);
        const mn = visualMnemonicFor(k);
        const ur = formatUr(k);
        bodyHtml =
          '<div class="soft-card" style="padding:26px">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px">' +
              '<span style="font-size:11px;font-weight:800;color:var(--teal);text-transform:uppercase">Anki Card · JLPT '+esc(k.l)+'</span>' +
              '<button class="btn" id="hub-say">🔊 Listen</button>' +
            '</div>' +
            ((state.hubDir==='kanji_front' || state.hubFlipped)
              ? '<div class="jp" style="font-size:84px;font-weight:700;line-height:1.05;padding:8px 0">'+esc(k.c)+'</div>'
              : '<div style="padding:14px 0"><div class="serif" style="font-size:28px;font-weight:700">“'+esc(k.m.slice(0,2).join(', '))+'”</div>'+(ur?'<div style="font-size:14px;color:var(--teal);margin-top:4px">'+esc(formatUr(k,2))+'</div>':'')+'<div style="font-size:15px;color:var(--teal);margin-top:6px">'+esc(kanaLbl(k))+' ('+esc(romLbl(k))+')</div></div>') +
            (state.hubFlipped ? (
              '<div style="border-top:1px solid var(--border);margin-top:16px;padding-top:16px;text-align:left;display:flex;flex-direction:column;gap:12px">' +
                '<div style="text-align:center"><div style="font-size:20px;font-weight:700">'+esc(k.m.join(', '))+'</div>'+(ur?'<div style="font-size:14px;color:var(--teal);margin-top:4px">'+esc(ur)+'</div>':'')+'<div style="font-size:13px;color:var(--teal);margin-top:3px">'+(k.kun[0]?'Kun: '+esc(k.kun[0])+' ('+esc(romaji(k.kun[0]).replace(/\\./g,''))+')':'')+(k.kun[0]&&k.on[0]?' · ':'')+(k.on[0]?'On: '+esc(toHira(k.on[0]))+' ('+esc(romaji(k.on[0]))+')':'')+'</div></div>' +
                '<div style="padding:10px 12px;border-radius:10px;background:#FEF3C7;color:#92400E;font-size:12px">💡 '+esc(mn.trick)+'</div>' +
                (cur.ws.length ? '<div><div style="font-size:11px;font-weight:800;color:var(--teal);text-transform:uppercase;margin-bottom:6px">Words With '+esc(k.c)+'</div><div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px">'+cur.ws.map(w=>'<button class="btn" data-hsayw="'+esc(w.r)+'" style="text-align:left;padding:8px 10px;flex-direction:column;align-items:flex-start"><div class="jp" style="font-weight:700;font-size:15px">'+esc(w.w)+' 🔊</div><div style="font-size:11px;color:var(--teal)">'+esc(w.r)+' · '+esc(w.m[0])+'</div></button>').join('')+'</div></div>' : '') +
              '</div>'
            ) : '') +
          '</div>' +
          (!state.hubFlipped
            ? '<button class="btn btn-primary" id="hub-flip" style="width:100%;padding:15px;font-size:14px;border-radius:14px">Show Answer</button>'
            : '<div class="anki-grid"><button class="anki-btn anki-again" data-harate="again"><span>Again</span><span style="font-size:11px;opacity:0.8">'+ivs.again+'</span></button><button class="anki-btn anki-hard" data-harate="hard"><span>Hard</span><span style="font-size:11px;opacity:0.8">'+ivs.hard+'</span></button><button class="anki-btn anki-good" data-harate="good"><span>Good</span><span style="font-size:11px;opacity:0.8">'+ivs.good+'</span></button><button class="anki-btn anki-easy" data-harate="easy"><span>Easy</span><span style="font-size:11px;opacity:0.8">'+ivs.easy+'</span></button></div>');
      } else if(cur.type === 'duo_tile_word'){
        const placedObjs = state.duoPlaced.map(id => cur.bank.find(b=>b.id===id)).filter(Boolean);
        bodyHtml =
          '<div class="soft-card" style="padding:22px">' +
            '<span style="font-size:11px;font-weight:800;color:var(--teal);text-transform:uppercase">Build the Japanese Word</span>' +
            '<div style="display:flex;align-items:center;justify-content:center;gap:8px;margin-top:8px"><h2 class="serif" style="margin:0;font-size:24px">“'+esc(cur.w.m[0])+'”</h2><button class="btn" id="hub-say" style="padding:5px 9px">🔊</button></div>' +
            '<div style="font-size:13px;color:var(--teal);margin-top:4px"><span class="jp">'+esc(cur.w.r)+'</span> ('+esc(romaji(cur.w.r))+')</div>' +
            '<div style="display:flex;justify-content:center;gap:8px;margin-top:18px;flex-wrap:wrap">' +
              cur.target.map((_, idx) => {
                const it = placedObjs[idx];
                const slotCls = it
                  ? (state.hubStatus==='correct' ? 'ok' : state.hubStatus==='wrong' ? 'bad' : 'filled')
                  : '';
                return it
                  ? '<button class="tile-slot '+slotCls+' jp" data-unplace="'+esc(it.id)+'">'+esc(it.ch)+'</button>'
                  : '<span class="tile-slot"></span>';
              }).join('') +
            '</div>' +
            '<div style="display:flex;justify-content:center;gap:8px;margin-top:16px;flex-wrap:wrap">' +
              cur.bank.map(b => '<button class="tile-bank-btn jp" data-place="'+esc(b.id)+'" '+(state.duoPlaced.includes(b.id)||state.hubStatus!=='idle'?'disabled':'')+'>'+esc(b.ch)+'</button>').join('') +
            '</div>' +
          '</div>' +
          (state.hubStatus==='idle'
            ? '<button class="btn btn-primary" id="hub-check" '+(state.duoPlaced.length===cur.target.length?'':'disabled')+' style="width:100%;padding:14px;font-size:14px;font-weight:800;border-radius:14px">Check Answer</button>'
            : '<div style="padding:14px;border-radius:14px;border:1px solid '+(state.hubStatus==='correct'?(dark?'#3B82F6;background:rgba(23,37,84,0.85);color:#DBEAFE;box-shadow:0 0 22px -4px rgba(59,130,246,0.42)':'#BFDBFE;background:#EEF4FF;color:#1D4ED8'):(dark?'#EF4444;background:rgba(69,10,10,0.88);color:#FECACA':'#FCA5A5;background:#FEE2E2;color:#991B1B'))+'"><div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap"><strong>'+(state.hubStatus==='correct'?'Shabash! '+esc(cur.w.w)+' sahi hai!':'Correct word: '+esc(cur.w.w)+' ('+esc(cur.w.r)+')')+'</strong><button class="btn '+(state.hubStatus==='correct'?'btn-practice-blue':'')+'" style="'+(state.hubStatus==='correct'?'':'background:#DC2626;color:#fff;border:none')+'" id="hub-next">Continue →</button></div>'+(curTip?'<div style="margin-top:8px;padding-top:8px;border-top:1px solid rgba(128,128,128,0.18);font-size:12px">💡 '+esc(curTip)+'</div>':'')+'</div>');
      } else if(cur.type === 'duo_match_pairs'){
        bodyHtml =
          '<div class="soft-card" style="padding:22px">' +
            '<span style="font-size:11px;font-weight:800;color:var(--teal);text-transform:uppercase">Match the Kanji Pairs</span>' +
            '<div style="font-size:13px;color:var(--teal);margin:6px 0 14px">Tap a Kanji on the left, then its matching meaning on the right.</div>' +
            '<div class="match-cols">' +
              '<div style="display:flex;flex-direction:column;gap:8px">' +
                cur.pairs.map(p => {
                  const ok = state.duoMatched.includes(p.c);
                  const sel = state.duoMatchLeft===p.c;
                  const bad = state.duoMatchBad && state.duoMatchBad.left===p.c;
                  return '<button class="match-btn jp '+(ok?'ok':bad?'bad':sel?'sel':'')+'" style="font-size:26px" data-mleft="'+esc(p.c)+'" '+(ok?'disabled':'')+'>'+esc(p.c)+'</button>';
                }).join('') +
              '</div>' +
              '<div style="display:flex;flex-direction:column;gap:8px">' +
                cur.rights.map(r => {
                  const ok = state.duoMatched.includes(r.c);
                  const bad = state.duoMatchBad && state.duoMatchBad.right===r.c;
                  return '<button class="match-btn '+(ok?'ok':bad?'bad':'')+'" style="font-size:12px;display:flex;align-items:center;justify-content:center;min-height:58px" data-mright="'+esc(r.c)+'" '+(ok?'disabled':'')+'>'+esc(r.lbl)+'</button>';
                }).join('') +
              '</div>' +
            '</div>' +
          '</div>' +
          (state.hubStatus==='correct' ? '<div style="padding:14px;border-radius:14px;border:1px solid '+(dark?'#3B82F6;background:rgba(23,37,84,0.85);color:#DBEAFE;box-shadow:0 0 22px -4px rgba(59,130,246,0.42)':'#BFDBFE;background:#EEF4FF;color:#1D4ED8')+';display:flex;align-items:center;justify-content:space-between;gap:10px"><strong>✨ All pairs matched! +20 XP</strong><button class="btn btn-practice-blue" id="hub-next">Continue →</button></div>' : '');
      } else if(cur.type === 'write_kanji'){
        const ur = formatUr(cur.t, 2);
        bodyHtml =
          '<div class="soft-card" style="padding:20px">' +
            '<div style="display:flex;align-items:center;justify-content:center;gap:8px;margin-bottom:6px"><span style="font-size:11px;font-weight:800;color:var(--accent);text-transform:uppercase">Write Kanji · '+cur.t.sc+' strokes</span><button class="btn" id="h-wguide" style="padding:3px 10px;font-size:11px">'+(state.hubWriteGuide==='faint'?'Faint Guide':'Blank Memory')+'</button></div>' +
            '<div style="display:flex;align-items:center;justify-content:center;gap:8px"><h2 class="serif" style="margin:0;font-size:24px">Write “'+esc(cur.t.m[0])+'”</h2><button class="btn" id="hub-say" style="padding:5px 9px">🔊</button></div>' +
            (ur?'<div style="font-size:12px;color:var(--teal);margin-top:2px">'+esc(ur)+'</div>':'') +
            '<div style="font-size:12px;color:var(--teal);margin-top:4px">'+esc(kanaLbl(cur.t))+' ('+esc(romLbl(cur.t))+') · Stroke '+Math.min(state.hubStroke+1,cur.t.st.length)+'/'+cur.t.st.length+'</div>' +
          '</div>' +
          '<div class="stroke-box" id="h-pad-wrap">' +
            '<div class="stroke-pad-inner" id="h-pad">' +
              '<svg viewBox="0 0 109 109" width="100%" height="100%" style="pointer-events:none">' +
                '<rect x="1.5" y="1.5" width="106" height="106" rx="4" fill="none" stroke="'+(dark?'#6E1821':'#D6CAB6')+'" stroke-width="0.6" opacity="0.7"/>' +
                '<line x1="54.5" y1="2" x2="54.5" y2="107" stroke="'+(dark?'#6E1821':'#D6CAB6')+'" stroke-width="0.6" stroke-dasharray="2.5 2.5" opacity="0.7"/>' +
                '<line x1="2" y1="54.5" x2="107" y2="54.5" stroke="'+(dark?'#6E1821':'#D6CAB6')+'" stroke-width="0.6" stroke-dasharray="2.5 2.5" opacity="0.7"/>' +
                cur.t.st.map((d,i)=>{
                  if(i < state.hubStroke) return '<path class="h-sample" data-idx="'+i+'" d="'+esc(d)+'" fill="none" stroke="'+strokeCol+'" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"/>';
                  const isC = i===state.hubStroke && state.hubPeek;
                  const op = isC ? '1' : (state.hubWriteGuide==='faint' ? '0.28' : '0');
                  const gCol = isC ? (dark ? '#FB7185' : '#3B82F6') : (dark ? '#5C1B22' : '#D5D0C5');
                  return '<path class="h-sample" data-idx="'+i+'" d="'+esc(d)+'" fill="none" stroke="'+gCol+'" opacity="'+op+'" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round" '+(isC?'stroke-dasharray="3 3"':'')+'/>';
                }).join('') +
              '</svg>' +
              '<canvas class="pad-canvas" id="h-canvas"></canvas>' +
            '</div>' +
          '</div>' +
          (state.hubStatus==='idle' ? (
            '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">' +
              '<button class="btn" id="h-peek">'+(state.hubPeek?'Hide Stroke':'👁 Peek Stroke')+'</button>' +
              '<button class="btn" id="h-trick">'+(state.hubTrick?'Hide Trick':'💡 Memory Trick')+'</button>' +
              '<button class="btn" id="h-reset">↻ Reset</button>' +
            '</div>' +
            (state.hubTrick ? '<div style="padding:10px 12px;border-radius:10px;background:#FEF3C7;color:#92400E;font-size:12px">💡 '+esc(curTip)+'</div>' : '') +
            '<div style="text-align:center;font-size:12px;color:var(--teal);font-weight:600">'+esc(state.hubMsg)+'</div>'
          ) : (
            '<div style="padding:14px;border-radius:14px;border:1px solid '+(dark?'#3B82F6;background:rgba(23,37,84,0.85);color:#DBEAFE;box-shadow:0 0 22px -4px rgba(59,130,246,0.42)':'#BFDBFE;background:#EEF4FF;color:#1D4ED8')+';display:flex;align-items:center;justify-content:space-between;gap:10px"><strong>✨ Shabash! '+esc(cur.t.c)+' completed!</strong><button class="btn btn-practice-blue" id="hub-next">Continue →</button></div>'
          ));
      } else {
        const promptHtml =
          cur.type==='choose_kanji' ? ('<span style="font-size:11px;font-weight:800;color:var(--teal);text-transform:uppercase">Choose the matching Kanji</span><div style="display:flex;align-items:center;justify-content:center;gap:8px;margin-top:6px"><span class="jp" style="font-size:28px;font-weight:700">'+esc(kanaLbl(cur.t))+'</span><span style="color:var(--teal);font-weight:600">('+esc(romLbl(cur.t))+')</span><button class="btn" id="hub-say" style="padding:5px 9px">🔊</button></div><div style="margin-top:4px;font-size:15px">Meaning: “'+esc(cur.t.m.slice(0,2).join(', '))+'”</div>'+(formatUr(cur.t,2)?'<div style="font-size:12px;color:var(--teal);margin-top:2px">'+esc(formatUr(cur.t,2))+'</div>':''))
          : cur.type==='choose_reading' ? ('<span style="font-size:11px;font-weight:800;color:var(--teal);text-transform:uppercase">Select the reading &amp; meaning</span><div style="display:flex;align-items:center;justify-content:center;gap:10px;margin-top:8px"><span class="jp" style="font-size:66px;font-weight:700;line-height:1">'+esc(cur.t.c)+'</span><button class="btn" id="hub-say">🔊</button></div>')
          : cur.type==='listen_pick' ? ('<span style="font-size:11px;font-weight:800;color:var(--teal);text-transform:uppercase">Listen &amp; pick the Kanji</span><div style="margin-top:10px"><button class="btn" id="hub-say" style="padding:12px 20px;font-size:15px;background:var(--surface-soft)">🎧 Tap to Play Audio</button></div><div style="font-size:13px;color:var(--teal);margin-top:8px">Meaning clue: “'+esc(cur.t.m[0])+'”'+(formatUr(cur.t,1)?' ('+esc(formatUr(cur.t,1))+')':'')+'</div>')
          : cur.type==='word_meaning' ? ('<span style="font-size:11px;font-weight:800;color:var(--teal);text-transform:uppercase">Word Formed From Your Kanji</span><div style="display:flex;align-items:center;justify-content:center;gap:8px;margin-top:8px"><span class="jp" style="font-size:44px;font-weight:700">'+esc(cur.w.w)+'</span><button class="btn" id="hub-say">🔊</button></div><div style="font-size:13px;color:var(--teal);margin-top:4px">'+esc(cur.w.r)+' ('+esc(romaji(cur.w.r))+')</div>')
          : ('<span style="font-size:11px;font-weight:800;color:var(--teal);text-transform:uppercase">Complete the word</span><div style="display:flex;align-items:center;justify-content:center;gap:8px;margin-top:8px"><span class="jp" style="font-size:44px;font-weight:700;letter-spacing:2px">'+(state.hubStatus==='idle'?esc(cur.masked):esc(cur.w.w))+'</span><button class="btn" id="hub-say">🔊</button></div><div style="font-size:13px;color:var(--teal);margin-top:4px">'+esc(cur.w.r)+' ('+esc(romaji(cur.w.r))+') · “'+esc(cur.w.m[0])+'”</div>');

        const optsHtml = cur.type==='word_meaning'
          ? cur.optW.map(ow => '<button class="quiz-opt '+(state.hubStatus!=='idle'?(ow.w===cur.w.w?'ok':(ow.w===state.hubSel?'bad':'')):(ow.w===state.hubSel?'sel':''))+'" data-hopt="'+esc(ow.w)+'"><div style="font-size:14px;font-weight:700">'+esc(ow.m[0])+'</div>'+(state.hubStatus!=='idle'?'<div style="font-size:11px;color:var(--teal);margin-top:4px">'+esc(ow.w)+' ('+esc(ow.r)+')</div>':'')+'</button>').join('')
          : cur.opts.map(o => '<button class="quiz-opt '+(state.hubStatus!=='idle'?(o.c===cur.t.c?'ok':(o.c===state.hubSel?'bad':'')):(o.c===state.hubSel?'sel':''))+'" data-hopt="'+esc(o.c)+'">'+(cur.type==='choose_reading'?'<div style="font-size:16px;font-weight:700">'+esc(romLbl(o)||o.c)+'</div><div class="jp" style="font-size:13px;color:var(--teal)">'+esc(kanaLbl(o))+'</div><div style="font-size:12px;margin-top:3px">'+esc(o.m[0])+'</div>':'<div class="jp" style="font-size:44px;font-weight:700;line-height:1.1">'+esc(o.c)+'</div>'+(state.hubStatus!=='idle'?'<div style="font-size:11px;color:var(--teal);margin-top:4px">'+esc(o.m[0])+' · '+esc(romLbl(o))+'</div>':''))+'</button>').join('');

        bodyHtml =
          '<div class="soft-card" style="padding:22px">'+promptHtml+'</div>' +
          '<div class="quiz-grid">'+optsHtml+'</div>' +
          (state.hubStatus==='idle'
            ? '<button class="btn btn-primary" id="hub-check" '+(state.hubSel?'':'disabled')+' style="width:100%;padding:14px;font-size:14px;font-weight:800;border-radius:14px">Check Answer</button>'
            : '<div style="padding:14px;border-radius:14px;border:1px solid '+(state.hubStatus==='correct'?(dark?'#3B82F6;background:rgba(23,37,84,0.85);color:#DBEAFE;box-shadow:0 0 22px -4px rgba(59,130,246,0.42)':'#BFDBFE;background:#EEF4FF;color:#1D4ED8'):(dark?'#EF4444;background:rgba(69,10,10,0.88);color:#FECACA':'#FCA5A5;background:#FEE2E2;color:#991B1B'))+'"><div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap"><strong>'+(state.hubStatus==='correct'?'Shabash! Sahi jawab!':(cur.type==='word_meaning'?'Correct: '+esc(cur.w.w)+' ('+esc(cur.w.r)+') = '+esc(cur.w.m[0]):'Correct: '+esc(cur.t.c)+' ('+esc(romLbl(cur.t))+' · '+esc(cur.t.m[0])+')'))+'</strong><button class="btn '+(state.hubStatus==='correct'?'btn-practice-blue':'')+'" style="'+(state.hubStatus==='correct'?'':'background:#DC2626;color:#fff;border:none')+'" id="hub-next">Continue →</button></div>'+(curTip?'<div style="margin-top:8px;padding-top:8px;border-top:1px solid rgba(128,128,128,0.18);font-size:12px">💡 '+esc(curTip)+'</div>':'')+'</div>');
      }

      app.innerHTML =
        '<div class="detail-wrap" style="max-width:600px">' +
          '<div style="display:flex;align-items:center;gap:10px">' +
            '<button class="btn" id="hub-exit" style="padding:7px 11px">✕</button>' +
            '<div style="flex:1;height:12px;background:var(--border);border-radius:999px;overflow:hidden;padding:2px"><div style="height:100%;width:'+Math.max(5,pct)+'%;background:var(--accent);border-radius:999px;transition:width .25s"></div></div>' +
            (state.hubMode==='duolingo' ? '<span style="font-size:12px;font-weight:800;color:#DC2626">❤️ '+state.duoHearts+'</span><span style="font-size:12px;font-weight:800;color:#D97706">⚡ '+state.duoXp+'</span>' : '') +
            '<span style="font-size:12px;font-weight:700;color:var(--teal)">'+(state.hubIdx+1)+'/'+qs.length+'</span>' +
            '<button class="btn" id="hub-mute" style="padding:7px 11px">'+(state.muted?'🔇':'🔊')+'</button>' +
          '</div>' +
          bodyHtml +
        '</div>';

      document.getElementById('hub-exit').onclick = () => { state.hubScreen='lobby'; render(); topZero(); };
      document.getElementById('hub-mute').onclick = () => { state.muted=!state.muted; render(); };
      const sayBtn = document.getElementById('hub-say');
      if(sayBtn) sayBtn.onclick = () => sayJp((cur.type==='word_meaning'||cur.type==='word_fill'||cur.type==='duo_tile_word') ? cur.w.r : spokenReading(cur.t), true);
      app.querySelectorAll('[data-hsayw]').forEach(b => b.onclick = () => sayJp(b.getAttribute('data-hsayw'), true));

      const flipBtn = document.getElementById('hub-flip');
      if(flipBtn) flipBtn.onclick = () => { state.hubFlipped=true; sayJp(spokenReading(cur.t)); render(); };
      app.querySelectorAll('[data-harate]').forEach(b => b.onclick = () => {
        const rating = b.getAttribute('data-harate');
        const nextRec = rateAnki(srsMap[cur.t.c], rating);
        finishItem(cur.t.c, rating, nextRec);
        state.hubTot++;
        if(rating!=='again'){ state.hubOk++; sndOk(); } else { sndBad(); qs.push(Object.assign({}, cur)); }
        if(state.hubIdx+1 >= qs.length){ state.hubScreen='summary'; sndFanfare(); }
        else { state.hubIdx++; state.hubFlipped=false; }
        render(); topZero();
      });

      app.querySelectorAll('[data-place]').forEach(b => b.onclick = () => {
        if(state.hubStatus!=='idle' || state.duoPlaced.length>=cur.target.length) return;
        sndTap();
        state.duoPlaced.push(b.getAttribute('data-place'));
        render();
      });
      app.querySelectorAll('[data-unplace]').forEach(b => b.onclick = () => {
        if(state.hubStatus!=='idle') return;
        sndTap();
        const id = b.getAttribute('data-unplace');
        state.duoPlaced = state.duoPlaced.filter(x=>x!==id);
        render();
      });
      app.querySelectorAll('[data-mleft]').forEach(b => b.onclick = () => {
        const ch = b.getAttribute('data-mleft');
        const p = cur.pairs.find(x=>x.c===ch);
        if(p) sayJp(spokenReading(p.k));
        state.duoMatchBad = null;
        state.duoMatchLeft = (state.duoMatchLeft === ch) ? null : ch;
        render();
      });
      app.querySelectorAll('[data-mright]').forEach(b => b.onclick = () => {
        if(!state.duoMatchLeft) return;
        const rc = b.getAttribute('data-mright');
        if(rc === state.duoMatchLeft){
          sndTap();
          state.duoMatched.push(rc);
          state.duoMatchLeft = null;
          if(state.duoMatched.length === cur.pairs.length){
            state.hubTot++; state.hubOk++; state.duoStreak++; state.duoXp += 20;
            state.hubStatus = 'correct'; sndOk();
            cur.pairs.forEach(p => { finishItem(p.c, 'good', rateAnki(srsMap[p.c], 'good')); });
          }
          render();
        } else {
          sndBad(); state.duoStreak=0; state.duoHearts=Math.max(0,state.duoHearts-1);
          state.duoMatchBad = { left: state.duoMatchLeft, right: rc };
          state.duoMatchLeft = null;
          render();
          setTimeout(() => { state.duoMatchBad = null; render(); }, 450);
        }
      });

      const wgBtn = document.getElementById('h-wguide');
      if(wgBtn) wgBtn.onclick = () => { state.hubWriteGuide = state.hubWriteGuide==='faint'?'blank':'faint'; render(); };
      const pkH = document.getElementById('h-peek');
      if(pkH) pkH.onclick = () => { state.hubPeek=!state.hubPeek; render(); };
      const trH = document.getElementById('h-trick');
      if(trH) trH.onclick = () => { state.hubTrick=!state.hubTrick; render(); };
      const rsH = document.getElementById('h-reset');
      if(rsH) rsH.onclick = () => { state.hubStroke=0; state.hubPeek=false; state.hubMsg='Trace or write the Kanji strokes in order.'; render(); };

      app.querySelectorAll('[data-hopt]').forEach(b => b.onclick = () => {
        if(state.hubStatus!=='idle') return;
        state.hubSel = b.getAttribute('data-hopt');
        if(cur.type==='choose_reading'){ const o=cur.opts.find(x=>x.c===state.hubSel); if(o) sayJp(spokenReading(o)); }
        render();
      });
      const chkBtn = document.getElementById('hub-check');
      if(chkBtn) chkBtn.onclick = () => {
        if(state.hubStatus!=='idle') return;
        let ok = false;
        if(cur.type==='duo_tile_word'){
          if(state.duoPlaced.length !== cur.target.length) return;
          ok = state.duoPlaced.map(id => (cur.bank.find(b=>b.id===id)||{}).ch || '').join('') === cur.w.w;
        } else {
          if(!state.hubSel) return;
          ok = state.hubSel === (cur.type==='word_meaning' ? cur.w.w : cur.t.c);
        }
        state.hubTot++;
        finishItem(cur.t.c, ok ? 'good' : 'again', rateAnki(srsMap[cur.t.c], ok ? 'good' : 'again'));
        if(ok){
          state.hubOk++; state.duoStreak++; state.duoXp += 15; state.hubStatus='correct'; sndOk();
          sayJp((cur.type==='word_meaning'||cur.type==='word_fill'||cur.type==='duo_tile_word') ? cur.w.r : spokenReading(cur.t));
        } else {
          state.duoStreak=0; state.duoHearts=Math.max(0,state.duoHearts-1); state.hubStatus='wrong'; sndBad(); qs.push(Object.assign({}, cur));
        }
        render();
      };
      const nxtBtn = document.getElementById('hub-next');
      if(nxtBtn) nxtBtn.onclick = () => {
        if(state.hubIdx+1 >= qs.length){ state.hubScreen='summary'; sndFanfare(); }
        else { state.hubIdx++; state.hubSel=null; state.hubStatus='idle'; state.hubStroke=0; state.hubMistakes=0; state.hubPeek=false; state.hubTrick=false; state.duoPlaced=[]; state.duoMatchLeft=null; state.duoMatched=[]; state.hubMsg='Trace or write the Kanji strokes in order.'; }
        render(); topZero();
      };

      const hPad = document.getElementById('h-pad'), hCanv = document.getElementById('h-canvas');
      const hTarget = app.querySelector('.h-sample[data-idx="'+state.hubStroke+'"]');
      if(hPad && hCanv && hTarget && cur.type==='write_kanji' && state.hubStatus==='idle'){
        attachSmoothPad(hPad, hCanv, hTarget, cur.t, state.hubStroke,
          () => {
            state.hubPeek=false; state.hubStroke++;
            if(state.hubStroke>=cur.t.st.length){
              sndOk(); sayJp(spokenReading(cur.t));
              const clean = state.hubMistakes <= 2;
              state.hubTot++; if(clean){ state.hubOk++; state.duoStreak++; state.duoXp+=15; } else state.duoXp+=10;
              finishItem(cur.t.c, clean ? 'good' : 'hard', rateAnki(srsMap[cur.t.c], clean ? 'good' : 'hard'));
              state.hubStatus='correct'; state.hubMsg='Shabash! '+cur.t.c+' completed!';
            } else {
              state.hubMsg='Stroke '+state.hubStroke+'/'+cur.t.st.length+' locked in!';
            }
            render();
          },
          () => {
            state.hubMistakes++;
            const wrap = document.getElementById('h-pad-wrap');
            if(wrap) wrap.classList.add('shake');
            state.hubMsg='Follow stroke '+(state.hubStroke+1)+' order (tap Peek Stroke if needed).';
            render();
          }
        );
      }
      return;
    }

    // REVIEW SRS VIEW (SPACED REPETITION FOR TICKED KANJI)
    if(state.view === 'srs_review'){
      const lList = learnedList();
      const dueList = dueLearnedList();
      const upList = upcomingLearnedList();
      const dark = document.documentElement.classList.contains('dark');

      const startSrs = (cards) => {
        if(!cards || !cards.length) return;
        unlockAudio();
        state.srsQueue = cards.slice();
        state.srsIdx = 0; state.srsFlipped = false; state.srsOk = 0; state.srsTot = 0; state.srsSummary = [];
        state.srsScreen = 'session';
        render(); topZero();
      };

      if(lList.length === 0){
        app.innerHTML =
          '<div class="detail-wrap" style="max-width:520px">' +
            '<button class="btn" id="srs-back" style="align-self:flex-start">← Back to Home</button>' +
            '<div class="soft-card" style="padding:30px">' +
              '<div style="font-size:38px;margin-bottom:8px">✓</div>' +
              '<h1 class="serif" style="margin:0 0 8px;font-size:26px">No Ticked Kanji for SRS Yet</h1>' +
              '<p style="color:var(--teal);font-size:14px;margin:0 0 18px">Your ticked (✓) Kanji appear here automatically using Spaced Repetition (SRS) so you always know which cards to review today.</p>' +
              '<button class="btn btn-primary" id="srs-go-kanji">Browse &amp; Tick Kanji</button>' +
            '</div>' +
          '</div>';
        document.getElementById('srs-back').onclick = () => { state.view='home'; render(); topZero(); };
        document.getElementById('srs-go-kanji').onclick = () => { state.view='home'; render(); setTimeout(()=>{ const el=document.getElementById('kanji-grid-sec'); if(el) el.scrollIntoView({behavior:'smooth'}); },60); };
        return;
      }

      if(state.srsScreen === 'session' && state.srsQueue[state.srsIdx]){
        const k = state.srsQueue[state.srsIdx];
        const ivs = previewAnki(k.c);
        const mn = visualMnemonicFor(k);
        const ur = formatUr(k);
        const ws = [...customWords, ...DATA.vocab].filter(w => !/[～・]/.test(w.w) && w.w.includes(k.c)).slice(0,4);
        const pct = Math.round((state.srsIdx / Math.max(1, state.srsQueue.length)) * 100);
        const rec = srsMap[k.c];

        app.innerHTML =
          '<div class="detail-wrap" style="max-width:600px">' +
            '<div style="display:flex;align-items:center;gap:10px">' +
              '<button class="btn" id="srs-exit" style="padding:7px 11px">✕</button>' +
              '<div style="flex:1;height:12px;background:var(--border);border-radius:999px;overflow:hidden;padding:2px"><div style="height:100%;width:'+Math.max(6,pct)+'%;background:var(--accent);border-radius:999px;transition:width .25s"></div></div>' +
              '<span style="font-size:12px;font-weight:700;color:var(--teal)">'+(state.srsIdx+1)+'/'+state.srsQueue.length+'</span>' +
              '<button class="btn" id="srs-mute" style="padding:7px 11px">'+(state.muted?'🔇':'🔊')+'</button>' +
            '</div>' +
            '<div class="soft-card" style="padding:26px">' +
              '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px">' +
                '<span style="font-size:11px;font-weight:800;color:var(--teal);text-transform:uppercase">SRS Review · JLPT '+esc(k.l)+(rec&&rec.reps?' · Rep '+rec.reps:' · New')+'</span>' +
                '<button class="btn" id="srs-say">🔊 Listen</button>' +
              '</div>' +
              '<div class="jp" style="font-size:84px;font-weight:700;line-height:1.05;padding:8px 0">'+esc(k.c)+'</div>' +
              (state.srsFlipped ? (
                '<div style="border-top:1px solid var(--border);margin-top:16px;padding-top:16px;text-align:left;display:flex;flex-direction:column;gap:12px">' +
                  '<div style="text-align:center"><div style="font-size:20px;font-weight:700">'+esc(k.m.join(', '))+'</div>'+(ur?'<div style="font-size:14px;color:var(--teal);margin-top:4px">'+esc(ur)+'</div>':'')+'<div style="font-size:13px;color:var(--teal);margin-top:3px">'+(k.kun[0]?'Kun: '+esc(k.kun[0])+' ('+esc(romaji(k.kun[0]).replace(/\\./g,''))+')':'')+(k.kun[0]&&k.on[0]?' · ':'')+(k.on[0]?'On: '+esc(toHira(k.on[0]))+' ('+esc(romaji(k.on[0]))+')':'')+'</div></div>' +
                  '<div style="padding:10px 12px;border-radius:10px;background:#FEF3C7;color:#92400E;font-size:12px">💡 '+esc(mn.trick)+'</div>' +
                  (ws.length ? '<div><div style="font-size:11px;font-weight:800;color:var(--teal);text-transform:uppercase;margin-bottom:6px">Words With '+esc(k.c)+'</div><div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px">'+ws.map(w=>'<button class="btn" data-ssayw="'+esc(w.r)+'" style="text-align:left;padding:8px 10px;flex-direction:column;align-items:flex-start"><div class="jp" style="font-weight:700;font-size:15px">'+esc(w.w)+' 🔊</div><div style="font-size:11px;color:var(--teal)">'+esc(w.r)+' · '+esc(w.m[0])+'</div></button>').join('')+'</div></div>' : '') +
                  '<button class="btn" id="srs-open-det" style="align-self:center;font-size:12px">Open Stroke Order &amp; Full Details →</button>' +
                '</div>'
              ) : '') +
            '</div>' +
            (!state.srsFlipped
              ? '<button class="btn btn-primary" id="srs-flip" style="width:100%;padding:15px;font-size:14px;border-radius:14px">Show Answer</button>'
              : '<div class="anki-grid"><button class="anki-btn anki-again" data-srate="again"><span>Again</span><span style="font-size:11px;opacity:0.8">'+ivs.again+'</span></button><button class="anki-btn anki-hard" data-srate="hard"><span>Hard</span><span style="font-size:11px;opacity:0.8">'+ivs.hard+'</span></button><button class="anki-btn anki-good" data-srate="good"><span>Good</span><span style="font-size:11px;opacity:0.8">'+ivs.good+'</span></button><button class="anki-btn anki-easy" data-srate="easy"><span>Easy</span><span style="font-size:11px;opacity:0.8">'+ivs.easy+'</span></button></div>') +
          '</div>';

        document.getElementById('srs-exit').onclick = () => { state.srsScreen='overview'; render(); topZero(); };
        document.getElementById('srs-mute').onclick = () => { state.muted=!state.muted; render(); };
        document.getElementById('srs-say').onclick = () => sayJp(spokenReading(k), true);
        app.querySelectorAll('[data-ssayw]').forEach(b => b.onclick = () => sayJp(b.getAttribute('data-ssayw'), true));
        const od = document.getElementById('srs-open-det');
        if(od) od.onclick = () => { state.char=k.c; state.view='detail'; state.detStageMode='animate'; state.detStep=-1; render(); topZero(); };
        const sf = document.getElementById('srs-flip');
        if(sf) sf.onclick = () => { state.srsFlipped=true; sayJp(spokenReading(k)); render(); };
        app.querySelectorAll('[data-srate]').forEach(b => b.onclick = () => {
          const rating = b.getAttribute('data-srate');
          const nextRec = rateAnki(srsMap[k.c], rating);
          srsMap[k.c] = nextRec; saveSrs();
          state.srsTot++;
          if(rating !== 'again'){ state.srsOk++; sndOk(); } else { sndBad(); state.srsQueue.push(k); }
          state.srsSummary = state.srsSummary.filter(x=>x.c!==k.c).concat([{ c:k.c, m:k.m[0], lbl:fmtInterval(nextRec), good:rating!=='again' }]);
          if(state.srsIdx + 1 >= state.srsQueue.length){ state.srsScreen='summary'; sndFanfare(); }
          else { state.srsIdx++; state.srsFlipped=false; }
          render(); topZero();
        });
        return;
      }

      if(state.srsScreen === 'summary'){
        const acc = state.srsTot > 0 ? Math.round((state.srsOk / state.srsTot) * 100) : 100;
        app.innerHTML =
          '<div class="detail-wrap" style="max-width:560px">' +
            '<div class="soft-card" style="padding:30px">' +
              '<div style="font-size:44px">🏆</div>' +
              '<h1 class="serif" style="margin:8px 0 6px;font-size:28px">SRS Review Complete!</h1>' +
              '<p style="color:var(--teal);font-size:14px;margin:0 0 18px">Shabash! Aapke ticked Kanji cards ke next spaced repetition intervals update ho gaye hain.</p>' +
              '<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin-bottom:18px">' +
                '<div class="stat-box"><div style="font-size:11px;color:var(--teal)">Cards Reviewed</div><div style="font-size:24px;font-weight:800">'+state.srsTot+'</div></div>' +
                '<div class="stat-box" style="'+(dark?'background:rgba(100,13,20,0.65);color:#FECDD3;border-color:rgba(251,113,133,0.45)':'background:#EEF4FF;color:#1D4ED8;border-color:#BFDBFE')+'"><div style="font-size:11px">Recall Accuracy</div><div style="font-size:24px;font-weight:800">'+acc+'%</div></div>' +
              '</div>' +
              (state.srsSummary.length ? '<div style="text-align:left;margin-bottom:18px"><div style="font-size:11px;font-weight:800;color:var(--teal);text-transform:uppercase;margin-bottom:8px">Updated Review Schedule</div><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(145px,1fr));gap:8px">'+state.srsSummary.map(s=>'<button class="btn" data-ssum="'+esc(s.c)+'" style="display:flex;align-items:center;gap:8px;text-align:left;padding:8px 10px;'+(s.good?(dark?'background:rgba(100,13,20,0.6);color:#FECDD3;border-color:rgba(251,113,133,0.4)':'background:#EEF4FF;color:#1D4ED8;border-color:#BFDBFE'):(dark?'background:rgba(120,53,15,0.45);color:#FDE68A;border-color:#92400E':'background:#FEF3C7;color:#92400E;border-color:#FCD34D'))+'"><span class="jp" style="font-size:24px;font-weight:700">'+esc(s.c)+'</span><span><div style="font-size:11px;font-weight:700">'+esc(s.m)+'</div><div style="font-size:10px;opacity:0.75">⏱ '+esc(s.lbl)+'</div></span></button>').join('')+'</div></div>' : '') +
              '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">' +
                '<button class="btn btn-primary" id="srs-sched">View SRS Schedule</button>' +
                '<button class="btn" id="srs-home">Back Home</button>' +
              '</div>' +
            '</div>' +
          '</div>';
        app.querySelectorAll('[data-ssum]').forEach(b => b.onclick = () => { state.char=b.getAttribute('data-ssum'); state.view='detail'; state.detStageMode='animate'; state.detStep=-1; render(); topZero(); });
        document.getElementById('srs-sched').onclick = () => { state.srsScreen='overview'; render(); topZero(); };
        document.getElementById('srs-home').onclick = () => { state.view='home'; render(); topZero(); };
        return;
      }

      // OVERVIEW: DUE TODAY ONLY (NO FUTURE CARDS LISTED)
      const nextUp = upList[0] || null;
      app.innerHTML =
        '<div class="detail-wrap" style="max-width:760px">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px">' +
            '<button class="btn" id="srs-back">← Back to Home</button>' +
            '<button class="btn" id="srs-mute">'+(state.muted?'🔇 Audio Off':'🔊 Audio On')+'</button>' +
          '</div>' +
          '<div class="soft-card" style="text-align:left">' +
            '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;padding-bottom:14px;margin-bottom:14px;border-bottom:1px solid var(--border)">' +
              '<div><div style="font-size:11px;font-weight:800;color:var(--accent);text-transform:uppercase">Spaced Repetition · Due Today</div><h1 class="serif" style="margin:2px 0 0;font-size:28px">Review SRS ('+dueList.length+')</h1><div style="font-size:12px;color:var(--teal);margin-top:2px">'+(dueList.length?'Only the ticked Kanji due for review right now appear here.':'No cards due right now — newly ticked cards appear tomorrow morning (Anki 4 AM cycle) and reviewed cards return on schedule.')+'</div></div>' +
              (dueList.length ? '<button class="btn btn-primary" id="srs-start-due">▶ Start Review ('+dueList.length+')</button>' : '') +
            '</div>' +
            (dueList.length ? (
              '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px">' +
                dueList.map(k => {
                  const rec = srsMap[k.c];
                  const ur = formatUr(k, 2);
                  return '<div class="kanji-card-glow rounded-2xl border p-3.5 flex items-center justify-between gap-3">' +
                    '<button type="button" data-srs-one="'+esc(k.c)+'" style="display:flex;align-items:center;gap:12px;text-align:left;background:none;border:none;color:inherit;cursor:pointer;flex:1;min-width:0">' +
                      '<span class="jp" style="font-size:34px;font-weight:700;line-height:1">'+esc(k.c)+'</span>' +
                      '<span style="display:flex;flex-direction:column;min-width:0">' +
                        '<strong style="font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+esc(k.m.slice(0,2).join(', '))+' ('+esc(k.l)+')</strong>' +
                        (ur?'<span style="font-size:11px;color:var(--teal);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+esc(ur)+'</span>':'') +
                        '<span style="font-size:11px;color:var(--muted)">'+(rec&&rec.reps>0?'Rep '+rec.reps+' · Due Today':'New · Due Today')+'</span>' +
                      '</span>' +
                    '</button>' +
                    '<button type="button" class="btn" data-srs-ins="'+esc(k.c)+'" style="padding:6px 9px" title="Inspect Strokes">👁</button>' +
                  '</div>';
                }).join('') +
              '</div>'
            ) : (
              '<div style="padding:28px 16px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:10px">' +
                '<div style="font-size:34px">✓</div>' +
                '<h2 class="serif" style="margin:0;font-size:22px">All Caught Up for Today!</h2>' +
                '<div style="font-size:13px;color:var(--teal);max-width:400px">'+(nextUp?'Aapne aaj ke sab cards review kar liye hain. Agla review '+esc(fmtInterval(srsMap[nextUp.c]))+' aayega.':'Aaj koi Kanji review ke liye due nahi hai.')+'</div>' +
                '<button class="btn" id="srs-back2" style="margin-top:4px">Back to Dictionary</button>' +
              '</div>'
            )) +
          '</div>' +
        '</div>';

      document.getElementById('srs-back').onclick = () => { state.view='home'; render(); topZero(); };
      const sb2 = document.getElementById('srs-back2');
      if(sb2) sb2.onclick = () => { state.view='home'; render(); topZero(); };
      document.getElementById('srs-mute').onclick = () => { state.muted=!state.muted; render(); };
      const sd = document.getElementById('srs-start-due');
      if(sd) sd.onclick = () => startSrs(dueList);
      app.querySelectorAll('[data-srs-one]').forEach(b => b.onclick = () => {
        const ch = b.getAttribute('data-srs-one');
        const first = dueList.find(x => x.c === ch);
        if(first) startSrs([first, ...dueList.filter(x => x.c !== ch)]);
      });
      app.querySelectorAll('[data-srs-ins]').forEach(b => b.onclick = () => {
        const ch = b.getAttribute('data-srs-ins');
        if(kMap.has(ch)){ state.char=ch; state.view='detail'; state.detStageMode='animate'; state.detStep=-1; render(); topZero(); }
      });
      return;
    }

    // KANJI DETAIL VIEW
    if(state.view === 'detail'){
      const k = kMap.get(state.char) || DATA.kanji[0];
      const isL = learned.has(k.c);
      const rad = DATA.radicals[k.rn];
      const sameRad = DATA.kanji.filter(x => x.rn === k.rn);
      const allKWords = [...customWords.filter(w=>w.w.includes(k.c)), ...DATA.vocab.filter(w=>w.w.includes(k.c))];
      const visWords = state.wordLvFilter==='ALL' ? allKWords : allKWords.filter(w => w.j===state.wordLvFilter);
      const dark = document.documentElement.classList.contains('dark');
      const strokeColor = dark ? '#FBF7F7' : '#181A1F';
      const ghostColor = dark ? '#5C1B22' : '#E2D9C8';
      const ur = formatUr(k);

      app.innerHTML =
        '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;margin-bottom:20px">' +
          '<nav style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:13px;color:var(--teal)" aria-label="Breadcrumb">' +
            '<button type="button" class="btn" id="back-home" style="padding:5px 10px">← Home</button>' +
            '<span>/</span><button type="button" id="bc-dict" style="background:none;border:none;color:inherit;cursor:pointer;padding:2px 4px">Kanji Dictionary</button>' +
            '<span>/</span><button type="button" id="bc-lvl" style="background:none;border:none;color:inherit;cursor:pointer;padding:2px 4px">JLPT '+esc(k.l)+' kanji</button>' +
            '<span>/</span><span class="jp" style="color:var(--text);font-weight:600">'+esc(k.c)+' — '+esc(k.m[0])+'</span>' +
          '</nav>' +
          '<div class="view-tabs">' +
            '<button class="view-tab active">Strokes &amp; Readings</button>' +
            '<button class="view-tab" id="tab-radicals">Radicals</button>' +
            '<button class="view-tab" id="tab-practice">Practice</button>' +
          '</div>' +
        '</div>' +
        '<div class="detail-wrap">' +
          '<div class="detail-hero">' +
            '<div class="detail-big jp">'+esc(k.c)+'</div>' +
            '<h1 class="serif" style="margin:0;font-size:32px">“'+esc(k.m[0])+'” Kanji</h1>' +
            '<div style="color:var(--teal);font-weight:600">'+esc([romaji(k.kun[0]||'').replace(/\\./g,''), romaji(k.on[0]||'')].filter(Boolean).join(' / '))+'</div>' +
            '<div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center">' +
              '<button class="btn btn-teal" id="det-lvl-btn">JLPT '+esc(k.l)+'</button>' +
              '<button class="btn '+(isL?'btn-primary':'')+'" id="det-learn">'+(isL?'✓ Learned':'Mark as Learned')+'</button>' +
            '</div>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">' +
              '<button class="btn" id="det-combine">⧉ Combine with another Kanji</button>' +
              '<button class="btn" id="det-addword">+ Add Word with '+esc(k.c)+'</button>' +
            '</div>' +
          '</div>' +
          '<div style="text-align:center">' +
            '<h2 class="serif" style="margin:12px 0 8px">How to write <span class="jp">'+esc(k.c)+'</span></h2>' +
            '<div class="view-tabs">' +
              '<button class="view-tab '+(state.detStageMode==='animate'?'active':'')+'" id="st-mode-anim">Stroke Order ('+k.sc+' strokes)</button>' +
              '<button class="view-tab '+(state.detStageMode==='practice'?'active':'')+'" id="st-mode-prac">✍️ Practice Drawing</button>' +
            '</div>' +
          '</div>' +
          ((k.on.length || k.kun.length) ? (
            '<div class="soft-card" style="width:100%;max-width:380px;margin:0 auto;padding:10px 12px;display:flex;flex-direction:column;gap:6px;text-align:left">' +
              (k.on.length ? '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px"><span style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:var(--accent);min-width:50px">Onyomi</span>'+k.on.map(r => { const h=toHira(r), rm=romaji(r); return '<button type="button" class="btn" data-sayr="'+esc(h)+'" style="padding:4px 9px;font-size:12px;border-radius:9px" title="Listen Onyomi">🔊 <span class="jp" style="font-weight:700">'+esc(h)+'</span> <span style="color:var(--teal)">'+esc(rm)+'</span></button>'; }).join('')+'</div>' : '') +
              (k.kun.length ? '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px"><span style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:var(--teal);min-width:50px">Kunyomi</span>'+k.kun.map(r => { const rm=romaji(r).replace(/\\./g,''); return '<button type="button" class="btn" data-sayr="'+esc(r)+'" style="padding:4px 9px;font-size:12px;border-radius:9px" title="Listen Kunyomi">🔊 <span class="jp" style="font-weight:700">'+esc(r)+'</span> <span style="color:var(--teal)">'+esc(rm)+'</span></button>'; }).join('')+'</div>' : '') +
            '</div>'
          ) : '') +
          '<div class="stroke-box">' +
            '<div class="stroke-pad-inner" id="det-pad">' +
              '<svg id="stroke-svg" viewBox="0 0 109 109" width="100%" height="100%" style="pointer-events:none">' +
                '<line x1="54.5" y1="0" x2="54.5" y2="109" stroke="'+(dark?'#6E1821':'#D6CAB6')+'" stroke-width="0.6" stroke-dasharray="2.5 2.5" opacity="0.7"/>' +
                '<line x1="0" y1="54.5" x2="109" y2="54.5" stroke="'+(dark?'#6E1821':'#D6CAB6')+'" stroke-width="0.6" stroke-dasharray="2.5 2.5" opacity="0.7"/>' +
                ((state.detStageMode==='animate' || state.detShowGuide) ? k.st.map(d => '<path d="'+esc(d)+'" fill="none" stroke="'+ghostColor+'" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>').join('') : '') +
                (state.detStageMode==='animate' ? (
                  k.st.map((d, i) => '<path class="live-stroke" d="'+esc(d)+'" fill="none" stroke="'+strokeColor+'" stroke-width="4.8" stroke-linecap="round" stroke-linejoin="round" opacity="'+(state.detStep>=0 && i<state.detStep ? '1' : '0')+'"/>').join('') +
                  k.st.map((d,i) => { const m=d.match(/^[Mm]\\s*(-?\\d+(?:\\.\\d+)?)[,\\s]+(-?\\d+(?:\\.\\d+)?)/); const x=m?Math.max(6,Math.min(102,+m[1]-4)):10; const y=m?Math.max(9,Math.min(104,+m[2]-2)):10; const actNum=(state.detStep>=0 && i<state.detStep); return '<text class="stroke-num" x="'+x+'" y="'+y+'" fill="'+(actNum?(dark?'#FDA4AF':'#2563EB'):(dark?'rgba(199,164,168,0.7)':'#8E96A4'))+'" font-size="5.8" font-weight="600" font-family="IBM Plex Mono, monospace">'+(i+1)+'</text>'; }).join('') +
                  '<g id="pen-tip" opacity="0"><circle r="4.2" fill="'+(dark?'#FB7185':'#2563EB')+'" opacity="0.28"/><circle r="2.2" fill="'+(dark?'#FB7185':'#2563EB')+'"/></g>'
                ) : '') +
              '</svg>' +
              (state.detStageMode==='practice' ? '<canvas class="pad-canvas" id="det-canvas"></canvas>' : '') +
            '</div>' +
          '</div>' +
          (state.detStageMode==='animate' ? (
            '<div style="width:100%;max-width:360px;margin:0 auto;display:flex;flex-direction:column;gap:10px">' +
              '<div style="display:flex;align-items:center;gap:12px;padding:0 4px">' +
                '<span id="st-counter" class="font-mono-num" style="font-size:12px;font-weight:600;white-space:nowrap">Stroke '+Math.max(0,Math.min(k.st.length,state.detStep<0?0:state.detStep))+' / '+k.st.length+'</span>' +
                '<div style="flex:1;height:6px;background:var(--border);border-radius:999px;overflow:hidden"><div id="st-pbar" style="height:100%;width:'+Math.round(((state.detStep<0?0:state.detStep)/Math.max(1,k.st.length))*100)+'%;background:var(--accent);border-radius:999px;transition:width .15s"></div></div>' +
              '</div>' +
              '<div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap">' +
                '<button class="btn" id="btn-prev-st" aria-label="Previous stroke">◀</button>' +
                '<button class="btn btn-green" id="btn-play-st">'+(state.detPlaying?'Pause':'Play')+'</button>' +
                '<button class="btn btn-teal" id="btn-replay">↻ Replay</button>' +
                '<button class="btn" id="btn-next-st" aria-label="Next stroke">▶</button>' +
                '<button class="btn" id="btn-speed">'+(state.speed===0.6?'Slow 0.6x':state.speed===1.4?'Brisk 1.4x':'Natural 1x')+'</button>' +
              '</div>' +
            '</div>'
          ) : (
            '<div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap">' +
              '<button class="btn" id="det-undo" '+(state.detDrawn.length?'':'disabled')+'>↶ Undo</button>' +
              '<button class="btn" id="det-clear" '+(state.detDrawn.length?'':'disabled')+'>⌫ Clear</button>' +
              '<button class="btn" id="det-guide">'+(state.detShowGuide?'👁 Guide On':'🙈 Guide Off')+'</button>' +
            '</div>'
          )) +
          '<h2 class="serif" style="text-align:center;margin:16px 0 0">Meaning and readings</h2>' +
          '<div class="soft-card"><div style="color:var(--teal);font-size:13px">Meaning</div><div style="font-size:20px;font-weight:500;margin-top:6px">'+esc(k.m.join(', '))+'</div>'+(ur?'<div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--border)"><div style="color:var(--teal);font-size:12px">Roman Urdu</div><div style="font-size:16px;font-weight:500;color:var(--teal);margin-top:4px">'+esc(ur)+'</div></div>':'')+'</div>' +
          '<div class="soft-card"><div style="color:var(--teal);font-size:13px">Onyomi (音読み)</div><div style="margin-top:8px">'+(k.on.length?k.on.map(r=>'<div style="font-size:19px"><span class="jp">'+esc(toHira(r))+'</span> <span style="color:var(--teal)">'+esc(romaji(r))+'</span> <span style="font-size:12px;color:var(--muted)">('+esc(r)+')</span></div>').join(''):'None')+'</div><div style="color:var(--teal);font-size:12px;margin-top:8px">Chinese reading</div></div>' +
          '<div class="soft-card"><div style="color:var(--teal);font-size:13px">Kunyomi (訓読み)</div><div style="margin-top:8px">'+(k.kun.length?k.kun.map(r=>'<div style="font-size:19px"><span class="jp">'+esc(r)+'</span> <span style="color:var(--teal)">'+esc(romaji(r))+'</span></div>').join(''):'None')+'</div><div style="color:var(--teal);font-size:12px;margin-top:8px">Japanese reading</div></div>' +
          '<button class="radical-btn" id="btn-rad">' +
            '<span>Radicals'+(rad?' · <span class="jp" style="color:var(--teal)">'+esc(rad.char+(rad.variant?' ('+rad.variant+')':'')+' · '+rad.meaning)+'</span>':'')+'</span>' +
            '<span style="font-size:12px;color:var(--teal)">'+sameRad.length+' N5–N3 Kanji →</span>' +
          '</button>' +
        '</div>' +
        '<div style="max-width:960px;margin:28px auto 0">' +
          '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px">' +
            '<h3 class="serif" style="margin:0;font-size:22px">Words Formed With <span class="jp">「'+esc(k.c)+'」</span> ('+visWords.length+')</h3>' +
            '<div class="view-tabs">' +
              ['ALL','N5','N4','N3'].map(lv => '<button class="view-tab '+(state.wordLvFilter===lv?'active':'')+'" data-wlv="'+lv+'">'+(lv==='ALL'?'All':lv)+'</button>').join('') +
            '</div>' +
          '</div>' +
          '<div class="kanji-grid">' +
            visWords.map((w) => {
              const origIdx = allKWords.indexOf(w);
              return '<div class="kanji-tile" data-word-idx="'+origIdx+'" style="padding:14px 10px">' +
                '<span class="kanji-char jp" style="font-size:24px;word-break:break-all">'+esc(w.w)+'</span>' +
                '<span style="font-size:10px;color:var(--teal);max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+esc(w.r+' · '+romaji(w.r))+'</span>' +
                '<span class="kanji-mean" style="color:var(--text)">'+esc(w.m[0])+'</span>' +
                '<span class="kanji-lvl" style="color:var(--teal)">'+(w.isCustom?'Saved':esc(w.j))+'</span>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</div>' +
        '<div style="max-width:960px;margin:24px auto 0">' +
          '<button class="radical-btn" id="btn-practice-bottom" style="padding:18px 22px">' +
            '<span style="text-align:left"><strong>Practice Writing 「'+esc(k.c)+'」</strong><br/><span style="font-size:12px;color:var(--teal);font-weight:500">Guided stroke-by-stroke tracing, auto-fill snap &amp; repeating memory loop</span></span>' +
            '<span class="btn btn-green">Start Practice →</span>' +
          '</button>' +
        '</div>';

      document.getElementById('back-home').onclick = () => { state.view='home'; render(); topZero(); };
      const bcDict = document.getElementById('bc-dict');
      if(bcDict) bcDict.onclick = () => { state.level='ALL'; state.view='home'; render(); topZero(); };
      const bcLvl = document.getElementById('bc-lvl');
      if(bcLvl) bcLvl.onclick = () => { state.level=k.l; state.view='home'; render(); topZero(); };
      document.getElementById('det-lvl-btn').onclick = () => { state.level=k.l; state.view='home'; render(); topZero(); };
      document.getElementById('det-learn').onclick = () => { toggleLearnedChar(k.c); render(); };
      document.getElementById('det-combine').onclick = () => { state.view='home'; state.combineMode=true; state.slot1=k.c; state.slot2=''; state.q=k.c; render(); topZero(); };
      document.getElementById('det-addword').onclick = () => openAddModal(k.c);
      document.getElementById('st-mode-anim').onclick = () => { state.detStageMode='animate'; state.detStep=-1; state.detAnimIdx=0; state.detAnimProg=0; render(); };
      document.getElementById('st-mode-prac').onclick = () => { stopStrokeAnim(); state.detStageMode='practice'; render(); };
      document.getElementById('btn-rad').onclick = () => { state.view='radical'; render(); topZero(); };
      document.getElementById('tab-radicals').onclick = () => { state.view='radical'; render(); topZero(); };
      document.getElementById('tab-practice').onclick = () => { state.view='practice'; render(); topZero(); };
      document.getElementById('btn-practice-bottom').onclick = () => { state.view='practice'; render(); topZero(); };
      app.querySelectorAll('[data-wlv]').forEach(b => b.onclick = () => { state.wordLvFilter=b.getAttribute('data-wlv'); render(); });
      app.querySelectorAll('[data-word-idx]').forEach(el => {
        el.onclick = () => { state.wordIdx=+el.getAttribute('data-word-idx'); state.view='word'; render(); topZero(); };
      });
      app.querySelectorAll('[data-sayr]').forEach(b => b.onclick = () => sayJp(b.getAttribute('data-sayr'), true));

      if(state.detStageMode === 'animate'){
        state.detTotal = k.st.length;
        document.getElementById('btn-replay').onclick = () => {
          state.detStep = 0; state.detAnimIdx = 0; state.detAnimProg = 0;
          animateStrokes(k.st, 0, 0);
        };
        document.getElementById('btn-play-st').onclick = () => {
          if(state.detPlaying){
            stopStrokeAnim();
            updatePlayUi(k.st.length);
            return;
          }
          if(state.detStep >= k.st.length || state.detStep < 0){
            animateStrokes(k.st, 0, 0);
          } else if(state.detAnimIdx >= 0 && state.detAnimIdx < k.st.length && state.detAnimProg > 0){
            animateStrokes(k.st, state.detAnimIdx, state.detAnimProg);
          } else {
            animateStrokes(k.st, state.detStep, 0);
          }
        };
        document.getElementById('btn-prev-st').onclick = () => {
          stopStrokeAnim();
          state.detAnimIdx = -1; state.detAnimProg = 0;
          state.detStep = state.detStep < 0 ? Math.max(0, k.st.length-1) : Math.max(0, state.detStep-1);
          render();
        };
        document.getElementById('btn-next-st').onclick = () => {
          stopStrokeAnim();
          state.detAnimIdx = -1; state.detAnimProg = 0;
          state.detStep = state.detStep < 0 ? 1 : Math.min(k.st.length, state.detStep+1);
          render();
        };
        document.getElementById('btn-speed').onclick = () => {
          state.speed = state.speed===0.6?1:state.speed===1?1.4:0.6;
          state.detStep=-1; state.detAnimIdx=0; state.detAnimProg=0; render();
        };
        if(state.detStep < 0){
          const prefersRed = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          if(prefersRed){
            state.detStep = k.st.length; state.detPlaying = false; state.detAnimIdx = -1; state.detAnimProg = 0;
            render();
          } else {
            animateStrokes(k.st, 0, 0);
          }
        } else {
          updatePlayUi(k.st.length);
        }
      } else {
        const dCanv = document.getElementById('det-canvas');
        const redrawDet = (extraPath) => {
          if(!dCanv) return;
          const r = dCanv.getBoundingClientRect();
          const dpr = Math.min(window.devicePixelRatio||1, 2.5);
          const tw = Math.max(1, Math.round(r.width*dpr)), th = Math.max(1, Math.round(r.height*dpr));
          if(dCanv.width!==tw||dCanv.height!==th){ dCanv.width=tw; dCanv.height=th; }
          const ctx = dCanv.getContext('2d');
          ctx.setTransform(dpr,0,0,dpr,0,0); ctx.clearRect(0,0,r.width,r.height);
          ctx.lineCap='round'; ctx.lineJoin='round'; ctx.lineWidth=11;
          ctx.strokeStyle = dark ? '#FBF7F7' : '#181A1F';
          const list = extraPath ? state.detDrawn.concat([extraPath]) : state.detDrawn;
          for(const p of list){
            if(!p.length) continue;
            ctx.beginPath();
            if(p.length===1){ ctx.arc(p[0].x,p[0].y,5.5,0,Math.PI*2); ctx.fillStyle=ctx.strokeStyle; ctx.fill(); continue; }
            ctx.moveTo(p[0].x,p[0].y);
            for(let i=1;i<p.length-1;i++){ ctx.quadraticCurveTo(p[i].x,p[i].y,(p[i].x+p[i+1].x)/2,(p[i].y+p[i+1].y)/2); }
            ctx.lineTo(p[p.length-1].x,p[p.length-1].y); ctx.stroke();
          }
        };
        redrawDet();
        const dPad = document.getElementById('det-pad');
        let dDraw=false, curP=[];
        dPad.onpointerdown = (e) => { e.preventDefault(); try{dPad.setPointerCapture(e.pointerId);}catch(err){} const r=dPad.getBoundingClientRect(); dDraw=true; curP=[{x:e.clientX-r.left,y:e.clientY-r.top}]; redrawDet(curP); };
        dPad.onpointermove = (e) => { if(!dDraw) return; const r=dPad.getBoundingClientRect(); const evs=typeof e.getCoalescedEvents==='function'&&e.getCoalescedEvents().length?e.getCoalescedEvents():[e]; for(const ev of evs){ const pt={x:ev.clientX-r.left,y:ev.clientY-r.top}; const prv=curP[curP.length-1]; if(!prv||Math.hypot(pt.x-prv.x,pt.y-prv.y)>=1.5) curP.push(pt); } redrawDet(curP); };
        const finDet = () => { if(!dDraw) return; dDraw=false; if(curP.length>1) state.detDrawn.push(curP); curP=[]; render(); };
        dPad.onpointerup = finDet; dPad.onpointercancel = finDet;
        document.getElementById('det-undo').onclick = () => { state.detDrawn.pop(); render(); };
        document.getElementById('det-clear').onclick = () => { state.detDrawn=[]; render(); };
        document.getElementById('det-guide').onclick = () => { state.detShowGuide=!state.detShowGuide; render(); };
      }
      return;
    }

    // HOME VIEW
    const tq = state.q.trim();
    const qKanji = kanjiChars(tq);
    const isCompQ = qKanji.length >= 2;
    const allSources = [...customWords, ...DATA.vocab];
    let compMatches = [];
    if(tq){
      if(isCompQ){
        const ex=[], sw=[], ca=[];
        for(const w of allSources){
          if(w.w===tq) ex.push(w);
          else if(w.w.startsWith(tq)) sw.push(w);
          else if(w.w.includes(tq) || qKanji.every(c=>w.w.includes(c))) ca.push(w);
        }
        const sr = a => a.sort((x,y)=>(x.isCustom&&!y.isCustom?-1:!x.isCustom&&y.isCustom?1:x.w.length-y.w.length));
        compMatches = [...sr(ex), ...sr(sw), ...sr(ca)].slice(0, 10);
      } else if(tq.length >= 2 || qKanji.length === 1){
        for(const w of allSources){
          if(matchesWordSearch(w, tq)){ compMatches.push(w); if(compMatches.length>=10) break; }
        }
      }
    }

    const filtered = DATA.kanji.filter(k => {
      if(state.level!=='ALL' && k.l!==state.level) return false;
      if(state.unlearnedOnly && learned.has(k.c)) return false;
      if(!tq) return true;
      return scoreKanjiSearch(k, tq) > 0;
    });
    if(tq){ filtered.sort((a,b) => scoreKanjiSearch(b,tq) - scoreKanjiSearch(a,tq)); }
    const pct = Math.round((learned.size / DATA.kanji.length)*100);
    const revCnt = reviewListForHome().length;
    const quickPairs = [{k1:'日',k2:'本',l:'日本'},{k1:'水',k2:'道',l:'水道'},{k1:'水',k2:'泳',l:'水泳'},{k1:'学',k2:'校',l:'学校'},{k1:'電',k2:'車',l:'電車'}];

    app.innerHTML =
      '<div class="flex flex-col gap-10">' +
        '<section class="flex flex-col items-center text-center gap-3.5 max-w-2xl mx-auto w-full pt-1">' +
          '<span class="font-jp text-[11px] sm:text-xs font-semibold tracking-[0.22em] uppercase text-[#2563EB] dark:text-[#FDA4AF]">漢字筆順辞典 · JLPT N5–N3</span>' +
          '<h1 class="font-serif-editorial text-4xl sm:text-5xl lg:text-[3.35rem] font-bold tracking-[-0.025em] text-[#181A1F] dark:text-[#FBF7F7] leading-[1.1] text-balance">Japanese Kanji <span class="relative inline-block"><span class="hero-stroke-accent italic font-semibold pr-0.5">Stroke Order</span><svg viewBox="0 0 220 12" fill="none" class="w-full h-2.5 -mt-1 pointer-events-none" preserveAspectRatio="none" aria-hidden="true"><path d="M3 8.5C58 2.5 148 2 217 7.5" class="stroke-[#2563EB]/45 dark:stroke-[#FB7185]/65" stroke-width="3" stroke-linecap="round"/></svg></span> Dictionary</h1>' +
          '<p class="text-base sm:text-lg text-[#5B6472] dark:text-[#DFC2C5] leading-relaxed max-w-xl">Learn Japanese kanji with interactive stroke order diagrams. Master the correct way to write each character.</p>' +
          '<form id="q-form" class="w-full mt-2 surface-card rounded-full p-1.5 sm:p-2 text-left">' +
            '<div class="relative flex items-center">' +
              '<svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 text-[#5B6472] dark:text-[#DFC2C5] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>' +
              '<input id="q-input" type="text" enterkeyhint="search" value="'+esc(state.q)+'" placeholder="Search Kanji, Romaji (mizu), Hiragana (みず), Katakana (ミズ), English, or combine 日本" class="w-full pl-11 '+(state.q?'pr-20':'pr-11')+' py-3 text-sm sm:text-base bg-[#F7F1E7]/75 dark:bg-[#2C080C]/85 border border-[#DDD2C0] dark:border-[#7A1C26]/80 rounded-full text-[#181A1F] dark:text-[#FBF7F7] placeholder:text-[#8E96A4] dark:placeholder:text-[#C7A4A8]/80 focus:outline-none focus:bg-white dark:focus:bg-[#3A0C12] focus:border-[#2563EB] dark:focus:border-[#FB7185] focus:ring-2 focus:ring-[#2563EB]/20 dark:focus:ring-[#FB7185]/25 font-jp transition-all duration-200" />' +
              (state.q ? '<div class="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1"><button type="button" id="q-clear" aria-label="Clear search" class="p-1.5 text-[#5B6472] hover:text-[#181A1F] dark:text-[#DFC2C5] dark:hover:text-[#FBF7F7] rounded-full cursor-pointer transition-colors">✕</button><button type="submit" aria-label="Jump to matching Kanji cards" title="Go to cards" class="p-1.5 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] text-white shadow-xs cursor-pointer transition-all">→</button></div>' : '') +
            '</div>' +
          '</form>' +
          '<div class="w-full surface-card rounded-2xl p-4 sm:p-5 flex flex-col gap-3.5 text-left">' +
            '<div class="grid grid-cols-4 gap-1 p-1 bg-[#EDE3D3] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] rounded-xl">' +
              ['ALL','N5','N4','N3'].map(lv => '<button type="button" data-lvl="'+lv+'" class="py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer '+(state.level===lv?'bg-white dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] text-[#181A1F] dark:text-white shadow-xs':'text-[#5B6472] dark:text-[#DFC2C5] hover:text-[#181A1F] dark:hover:text-white')+'">'+(lv==='ALL'?'All':lv)+'</button>').join('') +
            '</div>' +
            '<div class="flex flex-wrap items-center justify-between gap-2 pt-0.5">' +
              '<div class="flex flex-wrap items-center gap-2">' +
                '<button type="button" id="btn-unlearned" class="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer '+(state.unlearnedOnly?'bg-[#181A1F] text-white border-[#181A1F] dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] dark:border-[#FB7185]/40':'bg-[#FFFDF9] dark:bg-[#2C080C] text-[#181A1F] dark:text-[#FBF7F7] border-[#DDD2C0] dark:border-[#6E1821] hover:bg-white dark:hover:bg-[#3A0D13]')+'">'+(state.unlearnedOnly?'Showing unlearned':'Show unlearned')+'</button>' +
                '<div class="px-3 py-2 text-xs font-medium rounded-xl bg-[#EDE3D3]/80 dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] text-[#181A1F] dark:text-[#FBF7F7] font-mono-num whitespace-nowrap shrink-0"><span class="font-bold">'+learned.size+'</span> learned</div>' +
              '</div>' +
              '<div class="flex items-center gap-2">' +
                '<button type="button" id="btn-combine" class="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer '+(state.combineMode?'bg-[#2563EB] text-white border-[#2563EB] dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] dark:border-[#FB7185]/50':'bg-[#FFFDF9] dark:bg-[#2C080C] text-[#5B6472] dark:text-[#DFC2C5] border-[#DDD2C0] dark:border-[#6E1821] hover:border-[#3B82F6] dark:hover:border-[#FB7185] hover:text-[#181A1F] dark:hover:text-[#FBF7F7]')+'">Combine</button>' +
                '<button type="button" id="btn-review" class="relative inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-[#FFFDF9] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] hover:bg-white dark:hover:bg-[#3A0D13] text-[#181A1F] dark:text-[#FBF7F7] transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer"><span>Review</span><span class="ml-0.5 px-1.5 py-0.5 text-[10px] font-mono-num font-bold bg-[#181A1F] dark:bg-[#E11D48] text-white rounded-full leading-none">'+revCnt+'</span></button>' +
              '</div>' +
            '</div>' +
            '<div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#DDD2C0] dark:border-[#6E1821] text-xs">' +
              '<div class="flex items-center gap-1.5">' +
                '<span class="text-[#5B6472] dark:text-[#DFC2C5]">Combine:</span>' +
                '<span class="font-jp font-bold px-2 py-0.5 bg-[#F5EDE0] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] rounded text-[#181A1F] dark:text-[#FBF7F7] min-w-[1.75rem] text-center">'+(esc(state.slot1)||'—')+'</span>' +
                '<span class="text-[#8E96A4] dark:text-[#DFC2C5]">+</span>' +
                '<span class="font-jp font-bold px-2 py-0.5 bg-[#F5EDE0] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] rounded text-[#181A1F] dark:text-[#FBF7F7] min-w-[1.75rem] text-center">'+(esc(state.slot2)||'—')+'</span>' +
                ((state.slot1||state.slot2)?'<span class="font-jp font-bold text-sm text-[#2563EB] dark:text-[#FDA4AF]">→ '+esc(state.slot1+state.slot2)+'</span>':'') +
              '</div>' +
              '<div class="flex flex-wrap items-center gap-1">' +
                quickPairs.map(p => '<button type="button" data-qpair="'+esc(p.l)+'" class="px-2 py-0.5 rounded bg-[#F5EDE0] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] hover:border-[#3B82F6] dark:hover:border-[#FB7185] text-[#181A1F] dark:text-[#FBF7F7] font-jp font-medium transition-colors cursor-pointer">'+esc(p.k1+'+'+p.k2)+'</button>').join('') +
              '</div>' +
            '</div>' +
          '</div>' +
        '</section>' +
        '<section id="kanji-grid-sec" class="flex flex-col gap-5 scroll-mt-20">' +
          '<div class="flex flex-col items-center text-center gap-3">' +
            '<div class="flex flex-wrap items-center justify-center gap-5 w-full max-w-2xl">' +
              '<h2 class="font-serif-editorial text-2xl sm:text-3xl font-bold text-[#181A1F] dark:text-[#FBF7F7]">'+(state.level==='ALL'?'All JLPT Kanji':'JLPT '+state.level+' Kanji')+'</h2>' +
              '<div class="flex items-center gap-3">' +
                '<span class="text-sm font-medium text-[#5B6472] dark:text-[#DFC2C5] font-mono-num">'+learned.size+'/'+DATA.kanji.length+' learned ('+pct+'%)</span>' +
                '<div class="w-24 h-2.5 bg-[#E5DAC8] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] rounded-full overflow-hidden"><div class="h-full bg-[#2563EB] dark:bg-gradient-to-r dark:from-[#FB7185] dark:to-[#E11D48] rounded-full transition-all duration-300" style="width:'+pct+'%"></div></div>' +
              '</div>' +
            '</div>' +
            '<p class="text-sm sm:text-base text-[#5B6472] dark:text-[#DFC2C5] max-w-xl">Browse all available kanji from N5, N4, and N3 levels. Click any kanji to see its stroke order, readings, radicals, and vocabulary.</p>' +
            (state.combineMode ? '<p class="text-xs font-semibold text-[#2563EB] dark:text-[#FDA4AF]">Combine Mode is active — click any two Kanji tiles below to combine them in the search bar.</p>' : '') +
          '</div>' +
          (filtered.length ? (
            '<div class="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-3.5">' +
              filtered.map(k => {
                const isL = learned.has(k.c);
                const isSlot = (k.c===state.slot1) || (k.c===state.slot2);
                const tileCls = (isSlot || isL) ? 'kanji-card-glow' : 'kanji-card-idle';
                const chkCls = isL
                  ? 'bg-gradient-to-br from-[#3B82F6] to-[#2563EB] text-white shadow-[0_4px_12px_rgba(37,99,235,0.45)] dark:from-[#F43F5E] dark:to-[#B91C1C] dark:text-white dark:shadow-[0_0_14px_rgba(244,63,94,0.6)]'
                  : 'bg-[#F8F3EA] dark:bg-[#2C080C] border border-[#D4C7B2] dark:border-[#7A1C26] text-transparent hover:border-[#3B82F6] dark:hover:border-[#FB7185] hover:text-[#3B82F6] dark:hover:text-[#FB7185]';
                return '<div class="relative rounded-2xl border pt-6 pb-3 px-2 flex flex-col items-center justify-between gap-1.5 cursor-pointer select-none active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] dark:focus-visible:ring-[#FB7185] '+tileCls+'" data-kanji="'+esc(k.c)+'" role="button" tabindex="0">' +
                  '<button type="button" data-chk="'+esc(k.c)+'" aria-label="'+(isL?'Unmark ':'Mark ')+esc(k.c)+' as learned" class="absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center transition-all duration-200 cursor-pointer '+chkCls+'"><svg xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5 stroke-[2.75]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.75" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg></button>' +
                  '<span class="font-jp text-3xl sm:text-4xl font-medium text-[#181A1F] dark:text-[#FBF7F7] leading-none">'+esc(k.c)+'</span>' +
                  '<span class="text-xs text-[#5B6472] dark:text-[#DFC2C5] truncate w-full text-center">'+esc(k.m[0])+'</span>' +
                  '<span class="text-[11px] font-bold text-[#181A1F] dark:text-[#FBF7F7]">'+esc(k.l)+'</span>' +
                '</div>';
              }).join('') +
            '</div>'
          ) : (
            '<div class="surface-card rounded-2xl p-10 text-center text-sm text-[#5B6472] dark:text-[#DFC2C5]">No Kanji matched your filter or search query.</div>'
          )) +
        '</section>' +
        ((isCompQ || compMatches.length) ? (
          '<section id="compound-results" class="surface-card rounded-2xl p-5 sm:p-6 flex flex-col gap-4 scroll-mt-20">' +
            '<div class="flex flex-wrap items-center justify-between gap-3 border-b border-[#DDD2C0] dark:border-[#6E1821] pb-3">' +
              '<div class="flex items-center gap-2"><h2 class="font-serif-editorial text-xl font-bold text-[#181A1F] dark:text-[#FBF7F7]">Combined Word Meanings (N5–N3)</h2><span class="text-xs font-mono-num text-[#5B6472] dark:text-[#DFC2C5]">('+compMatches.length+')</span></div>' +
              (isCompQ ? '<button type="button" id="btn-save-comp" class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#181A1F] hover:bg-[#272A32] dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] dark:hover:from-[#F43F5E] dark:hover:to-[#DC2626] rounded-lg transition-colors cursor-pointer">+ Save「'+esc(tq)+'」</button>' : '') +
            '</div>' +
            (compMatches.length ? (
              '<div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">' +
                compMatches.map(w => {
                  const ks = Array.from(new Set(kanjiChars(w.w)));
                  return '<div class="p-4 rounded-xl bg-[#F7F1E7]/75 dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] flex flex-col justify-between gap-3">' +
                    '<div class="flex flex-col gap-1">' +
                      '<div class="flex items-center justify-between text-xs text-[#5B6472] dark:text-[#DFC2C5]"><span class="font-semibold">'+(w.isCustom?'Your Saved Word':'JLPT '+esc(w.j))+'</span>'+(w.p?'<span>'+esc(w.p)+'</span>':'')+'</div>' +
                      '<div class="flex items-baseline flex-wrap gap-2.5"><span class="font-jp text-2xl font-bold text-[#181A1F] dark:text-[#FBF7F7]">'+esc(w.w)+'</span><span class="font-jp text-sm font-semibold text-[#181A1F] dark:text-[#FDA4AF]">'+esc(w.r)+'</span><span class="text-xs font-mono-num text-[#5B6472] dark:text-[#DFC2C5]">('+esc(romaji(w.r))+')</span></div>' +
                      '<p class="text-sm font-semibold text-[#181A1F] dark:text-[#FBF7F7]">'+esc(w.m.join('; '))+'</p>' +
                    '</div>' +
                    (ks.length ? '<div class="flex flex-wrap gap-1.5 pt-2 border-t border-[#DDD2C0] dark:border-[#6E1821]">'+ks.map(c=>{const km2=getK(c);return '<button type="button" data-compk="'+esc(c)+'" class="inline-flex items-baseline gap-1.5 px-2.5 py-1 text-xs bg-[#FFFDF9] dark:bg-[#1D0609] border border-[#DDD2C0] dark:border-[#7A1C26]/75 rounded-md shadow-2xs hover:border-[#3B82F6] dark:hover:border-[#FB7185] transition-all cursor-pointer"><span class="font-jp font-bold text-sm text-[#181A1F] dark:text-[#FBF7F7]">'+esc(c)+'</span><span class="text-[#5B6472] dark:text-[#DFC2C5]">'+esc(km2?km2.m[0]:'')+'</span></button>';}).join('')+'</div>' : '') +
                    '<div class="flex items-start gap-2 pt-2 border-t border-[#DDD2C0] dark:border-[#6E1821]"><p class="text-xs text-[#5B6472] dark:text-[#DFC2C5] leading-relaxed">'+esc(w.notes?w.notes+' — '+storyFor(w):storyFor(w))+'</p></div>' +
                  '</div>';
                }).join('') +
              '</div>'
            ) : (
              '<div class="p-4 rounded-xl bg-[#F7F1E7]/75 dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] flex flex-col sm:flex-row sm:items-center justify-between gap-3"><div><p class="text-sm font-semibold text-[#181A1F] dark:text-[#FBF7F7]">No N5–N3 word matched「'+esc(tq)+'」yet</p><p class="text-xs text-[#5B6472] dark:text-[#DFC2C5]">Click “Save” to add this two-Kanji combination with its meaning and memory story.</p></div><button type="button" id="btn-save-comp2" class="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#181A1F] hover:bg-[#272A32] dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] dark:hover:from-[#F43F5E] dark:hover:to-[#DC2626] rounded-lg whitespace-nowrap shrink-0 cursor-pointer">+ Save as New Word</button></div>'
            )) +
          '</section>'
        ) : '') +
        '<section class="surface-card rounded-2xl p-5 sm:p-6 flex flex-col gap-4">' +
          '<div class="flex flex-wrap items-center justify-between gap-3 border-b border-[#DDD2C0] dark:border-[#6E1821] pb-3">' +
            '<div class="flex items-center gap-2"><h2 class="font-serif-editorial text-xl font-bold text-[#181A1F] dark:text-[#FBF7F7]">My Saved Words</h2><span class="text-xs font-mono-num text-[#5B6472] dark:text-[#DFC2C5]">('+customWords.length+')</span></div>' +
            '<button type="button" id="btn-myw-add" class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#181A1F] hover:bg-[#272A32] dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] dark:hover:from-[#F43F5E] dark:hover:to-[#DC2626] rounded-lg cursor-pointer">+ Add Word</button>' +
          '</div>' +
          (customWords.length ? (
            '<div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">' +
              customWords.map(cw => {
                const ks = kanjiChars(cw.w);
                return '<div class="p-4 rounded-xl bg-[#F7F1E7]/75 dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] flex flex-col justify-between gap-3">' +
                  '<div><div class="flex items-baseline justify-between gap-2"><strong class="font-jp text-2xl font-bold text-[#181A1F] dark:text-[#FBF7F7]">'+esc(cw.w)+'</strong><span class="font-jp text-xs text-[#5B6472] dark:text-[#FDA4AF]">'+esc(cw.r)+' ('+esc(romaji(cw.r))+')</span></div><div class="font-semibold text-sm text-[#181A1F] dark:text-[#FBF7F7] mt-1">'+esc(cw.m.join(', '))+'</div><div class="text-xs text-[#5B6472] dark:text-[#DFC2C5] mt-1.5">'+esc(cw.notes||storyFor(cw))+'</div></div>' +
                  '<div class="flex items-center justify-between gap-2 pt-2 border-t border-[#DDD2C0] dark:border-[#6E1821]">' +
                    '<div class="flex flex-wrap gap-1">'+ks.map(ch=>'<button type="button" data-compk="'+esc(ch)+'" class="px-2 py-0.5 text-xs font-jp font-bold bg-[#FFFDF9] dark:bg-[#1D0609] border border-[#DDD2C0] dark:border-[#7A1C26]/75 text-[#181A1F] dark:text-[#FBF7F7] rounded cursor-pointer">'+esc(ch)+'</button>').join('')+'</div>' +
                    '<div class="flex items-center gap-1.5"><button type="button" data-myws="'+esc(cw.w)+'" class="px-2.5 py-1 text-xs font-semibold bg-[#FFFDF9] dark:bg-[#1D0609] text-[#181A1F] dark:text-[#FBF7F7] rounded border border-[#DDD2C0] dark:border-[#7A1C26]/75 hover:border-[#3B82F6] dark:hover:border-[#FB7185] cursor-pointer">Search</button><button type="button" data-mywd="'+esc(cw.id||cw.w)+'" class="px-2.5 py-1 text-xs font-semibold text-red-600 dark:text-rose-300 bg-[#FFFDF9] dark:bg-[#1D0609] rounded border border-[#DDD2C0] dark:border-[#7A1C26]/75 cursor-pointer">Delete</button></div>' +
                  '</div>' +
                '</div>';
              }).join('') +
            '</div>'
          ) : (
            '<div class="py-6 text-center text-xs text-[#5B6472] dark:text-[#DFC2C5]">No saved words yet. Click “+ Add Word” to save any two-Kanji compound!</div>'
          )) +
        '</section>' +
      '</div>';

    const qi = document.getElementById('q-input');
    qi.oninput = (e) => { state.q = e.target.value; const pos = qi.selectionStart; render(); const nq = document.getElementById('q-input'); nq.focus(); nq.setSelectionRange(pos,pos); };
    const qForm = document.getElementById('q-form');
    if(qForm) qForm.onsubmit = (e) => {
      e.preventDefault();
      const curQi = document.getElementById('q-input');
      if(curQi) curQi.blur();
      const targetId = (filtered.length === 0 && (isCompQ || compMatches.length > 0)) ? 'compound-results' : 'kanji-grid-sec';
      const el = document.getElementById(targetId);
      if(el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    const qClr = document.getElementById('q-clear');
    if(qClr) qClr.onclick = () => { state.q=''; state.slot1=''; state.slot2=''; render(); };
    app.querySelectorAll('[data-lvl]').forEach(b => b.onclick = () => { state.level = b.getAttribute('data-lvl'); render(); });
    document.getElementById('btn-unlearned').onclick = () => { state.unlearnedOnly = !state.unlearnedOnly; render(); };
    document.getElementById('btn-combine').onclick = () => { state.combineMode = !state.combineMode; render(); };
    document.getElementById('btn-review').onclick = openReviewModal;
    app.querySelectorAll('[data-qpair]').forEach(b => b.onclick = () => { state.q = b.getAttribute('data-qpair'); render(); });
    const sc1 = document.getElementById('btn-save-comp');
    if(sc1) sc1.onclick = () => openAddModal(tq);
    const sc2 = document.getElementById('btn-save-comp2');
    if(sc2) sc2.onclick = () => openAddModal(tq);
    document.getElementById('btn-myw-add').onclick = () => openAddModal('');
    app.querySelectorAll('[data-compk]').forEach(b => b.onclick = () => {
      const ch = b.getAttribute('data-compk');
      if(kMap.has(ch)){ state.char=ch; state.view='detail'; state.detStageMode='animate'; state.detStep=-1; render(); topZero(); }
    });
    app.querySelectorAll('[data-myws]').forEach(b => b.onclick = () => { state.q=b.getAttribute('data-myws'); render(); topZero(); });
    app.querySelectorAll('[data-mywd]').forEach(b => b.onclick = () => {
      const did = b.getAttribute('data-mywd');
      customWords = customWords.filter(x => (x.id||x.w) !== did);
      saveWords(); render();
    });
    app.querySelectorAll('[data-chk]').forEach(b => b.onclick = (e) => {
      e.stopPropagation();
      toggleLearnedChar(b.getAttribute('data-chk'));
      render();
    });
    app.querySelectorAll('[data-kanji]').forEach(card => card.onclick = () => {
      const ch = card.getAttribute('data-kanji');
      if(state.combineMode){
        if(!state.slot1){ state.slot1=ch; state.q=ch; }
        else if(!state.slot2){ state.slot2=ch; state.q=state.slot1+ch; }
        else { state.slot1=ch; state.slot2=''; state.q=ch; }
        render(); return;
      }
      state.char = ch; state.view = 'detail'; state.detStageMode='animate'; state.detStep=-1; render(); topZero();
    });
  }
  render();
})();
</script>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'kanjikaku-offline.html';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
