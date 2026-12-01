import { katakanaToHiragana } from './kana';

let audioCtx: AudioContext | null = null;
let cachedJpVoice: SpeechSynthesisVoice | null = null;
let activeUtterance: SpeechSynthesisUtterance | null = null;
let speakRequestId = 0;
let speakTimer: number | null = null;

function pickBestJapaneseVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return null;
  }
  const voices = window.speechSynthesis.getVoices();
  const jpVoices = voices.filter(
    (v) => v.lang && v.lang.toLowerCase().startsWith('ja')
  );
  if (jpVoices.length === 0) return null;

  const preferredPatterns = [
    /google\s*日本語/i,
    /microsoft\s*nanami/i,
    /nanami/i,
    /keita/i,
    /kyoko/i,
    /otoya/i,
    /haruka/i,
    /ayumi/i,
    /ichiro/i,
    /natural/i,
  ];
  for (const pat of preferredPatterns) {
    const hit = jpVoices.find((v) => pat.test(v.name));
    if (hit) return hit;
  }
  return (
    jpVoices.find((v) => v.lang.toLowerCase() === 'ja-jp' && v.localService) ||
    jpVoices.find((v) => v.lang.toLowerCase() === 'ja-jp') ||
    jpVoices[0]
  );
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  cachedJpVoice = pickBestJapaneseVoice();
  window.speechSynthesis.addEventListener?.('voiceschanged', () => {
    cachedJpVoice = pickBestJapaneseVoice();
  });
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    try {
      audioCtx = new Ctx();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function unlockAudio(): void {
  const ctx = getAudioContext();
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      if (!cachedJpVoice) {
        cachedJpVoice = pickBestJapaneseVoice();
      }
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
    } catch {
      // ignore
    }
  }
}

function playTone(
  freq: number,
  durationSec: number,
  startOffsetSec = 0,
  type: OscillatorType = 'sine',
  peakGain = 0.11
): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + startOffsetSec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  } catch {
    // Ignore audio context errors
  }
}

export function playTapSound(enabled = true): void {
  if (!enabled) return;
  playTone(540, 0.055, 0, 'sine', 0.07);
}

export function playStrokeLockSound(enabled = true): void {
  if (!enabled) return;
  playTone(587.33, 0.09, 0, 'sine', 0.09); // D5
  playTone(880.0, 0.13, 0.05, 'sine', 0.09); // A5
}

export function playSuccessChime(enabled = true): void {
  if (!enabled) return;
  playTone(523.25, 0.11, 0, 'sine', 0.11); // C5
  playTone(659.25, 0.11, 0.07, 'sine', 0.11); // E5
  playTone(783.99, 0.22, 0.14, 'sine', 0.12); // G5
}

export function playRetrySound(enabled = true): void {
  if (!enabled) return;
  playTone(261.63, 0.11, 0, 'sine', 0.09); // C4
  playTone(220.0, 0.16, 0.08, 'sine', 0.08); // A3
}

export function playFanfare(enabled = true): void {
  if (!enabled) return;
  playTone(523.25, 0.12, 0, 'sine', 0.11); // C5
  playTone(659.25, 0.12, 0.08, 'sine', 0.11); // E5
  playTone(783.99, 0.13, 0.16, 'sine', 0.11); // G5
  playTone(1046.5, 0.34, 0.24, 'sine', 0.13); // C6
}

export function speakJapanese(
  text: string,
  enabled = true,
  rate = 0.88
): void {
  if (!enabled || !text || typeof window === 'undefined') return;
  if (!('speechSynthesis' in window)) return;

  try {
    const synth = window.speechSynthesis;
    const reqId = ++speakRequestId;

    if (speakTimer !== null) {
      window.clearTimeout(speakTimer);
      speakTimer = null;
    }

    const doSpeak = () => {
      if (reqId !== speakRequestId) return;
      const utter = new SpeechSynthesisUtterance(text.trim());
      utter.lang = 'ja-JP';
      utter.rate = rate;
      utter.pitch = 1.0;
      utter.volume = 1.0;

      const voice = cachedJpVoice || pickBestJapaneseVoice();
      if (voice) {
        cachedJpVoice = voice;
        utter.voice = voice;
      }

      activeUtterance = utter;
      utter.onend = () => {
        if (activeUtterance === utter) activeUtterance = null;
      };
      utter.onerror = () => {
        if (activeUtterance === utter) activeUtterance = null;
      };

      if (synth.paused) {
        synth.resume();
      }
      synth.speak(utter);
    };

    if (synth.speaking || synth.pending) {
      synth.cancel();
      speakTimer = window.setTimeout(doSpeak, 40);
    } else {
      doSpeak();
    }
  } catch {
    // Ignore speech synthesis errors
  }
}

export function getKanjiSpokenReading(kanji: {
  c: string;
  kun: string[];
  on: string[];
}): string {
  if (kanji.kun && kanji.kun.length > 0) {
    const raw = kanji.kun[0].replace(/\./g, '').replace(/-/g, '').trim();
    if (raw) return raw;
  }
  if (kanji.on && kanji.on.length > 0) {
    const raw = katakanaToHiragana(kanji.on[0].replace(/-/g, '').trim());
    if (raw) return raw;
  }
  return kanji.c;
}
