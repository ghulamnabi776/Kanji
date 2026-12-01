import { User } from 'firebase/auth';
import {
  doc,
  DocumentData,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  Unsubscribe,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { CompoundWord } from '../types/kanji';
import { mergeSrsMaps, SrsRecord } from './srs';

export interface CloudSyncPayload {
  learnedChars: string[];
  srsMap: Record<string, SrsRecord>;
  customWords: CompoundWord[];
  theme: 'light' | 'dark';
}

function sanitizeLearnedChars(chars: unknown): string[] {
  if (!Array.isArray(chars)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of chars) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!trimmed || trimmed.length > 8 || seen.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed);
    if (out.length >= 700) break;
  }
  return out;
}

function sanitizeSrsRecord(raw: unknown): SrsRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const intervalDays = Number(r.intervalDays);
  const ease = Number(r.ease);
  const reps = Number(r.reps);
  const lapses = Number(r.lapses);
  const dueAt = Number(r.dueAt);
  const lastSeenAt = Number(r.lastSeenAt);
  if (
    !Number.isFinite(intervalDays) ||
    !Number.isFinite(ease) ||
    !Number.isFinite(reps) ||
    !Number.isFinite(lapses) ||
    !Number.isFinite(dueAt) ||
    !Number.isFinite(lastSeenAt)
  ) {
    return null;
  }
  return {
    intervalDays: Math.max(0, Math.round(intervalDays)),
    ease: Math.min(3.5, Math.max(1.3, Number(ease.toFixed(2)))),
    reps: Math.max(0, Math.round(reps)),
    lapses: Math.max(0, Math.round(lapses)),
    dueAt,
    lastSeenAt,
  };
}

function sanitizeSrsMap(raw: unknown): Record<string, SrsRecord> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, SrsRecord> = {};
  let count = 0;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const key = k.trim();
    if (!key || key.length > 8) continue;
    const rec = sanitizeSrsRecord(v);
    if (!rec) continue;
    out[key] = rec;
    count++;
    if (count >= 700) break;
  }
  return out;
}

function sanitizeCustomWord(raw: unknown): CompoundWord | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Record<string, unknown>;
  if (typeof item.w !== 'string' || typeof item.r !== 'string') return null;
  const w = item.w.trim().slice(0, 64);
  const r = item.r.trim().slice(0, 120);
  if (!w) return null;

  const meanings = Array.isArray(item.m)
    ? item.m
        .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
        .map((x) => x.trim().slice(0, 160))
        .slice(0, 10)
    : [];
  if (meanings.length === 0) return null;

  const jRaw = typeof item.j === 'string' ? item.j : 'N5';
  const j = jRaw === 'N5' || jRaw === 'N4' || jRaw === 'N3' ? jRaw : 'N5';

  const clean: CompoundWord = {
    w,
    r: r || w,
    m: meanings,
    j,
    isCustom: true,
  };
  if (typeof item.id === 'string' && item.id.trim()) {
    clean.id = item.id.trim().slice(0, 80);
  }
  if (typeof item.p === 'string' && item.p.trim()) {
    clean.p = item.p.trim().slice(0, 60);
  }
  if (typeof item.notes === 'string' && item.notes.trim()) {
    clean.notes = item.notes.trim().slice(0, 500);
  }
  return clean;
}

function sanitizeCustomWords(words: unknown): CompoundWord[] {
  if (!Array.isArray(words)) return [];
  const seen = new Set<string>();
  const out: CompoundWord[] = [];
  for (const item of words) {
    const clean = sanitizeCustomWord(item);
    if (!clean) continue;
    const sig = clean.id || `${clean.w}::${clean.r}`;
    if (seen.has(sig)) continue;
    seen.add(sig);
    out.push(clean);
    if (out.length >= 200) break;
  }
  return out;
}

export function sanitizeCloudPayload(payload: CloudSyncPayload): CloudSyncPayload {
  return {
    learnedChars: sanitizeLearnedChars(payload.learnedChars),
    srsMap: sanitizeSrsMap(payload.srsMap),
    customWords: sanitizeCustomWords(payload.customWords),
    theme: payload.theme === 'dark' ? 'dark' : 'light',
  };
}

function extractSyncPayload(data: DocumentData | undefined): CloudSyncPayload {
  return sanitizeCloudPayload({
    learnedChars: data?.learnedChars || [],
    srsMap: data?.srsMap || {},
    customWords: data?.customWords || [],
    theme: data?.theme === 'dark' ? 'dark' : 'light',
  });
}

function mergeCustomWords(
  localWords: CompoundWord[],
  remoteWords: CompoundWord[]
): CompoundWord[] {
  const seen = new Set<string>();
  const out: CompoundWord[] = [];
  for (const w of [...localWords, ...remoteWords]) {
    const clean = sanitizeCustomWord(w);
    if (!clean) continue;
    const sig = `${clean.w}::${clean.r}`;
    if (seen.has(sig)) continue;
    seen.add(sig);
    out.push(clean);
    if (out.length >= 200) break;
  }
  return out;
}

function mergeSyncPayloads(
  local: CloudSyncPayload,
  remote: CloudSyncPayload
): CloudSyncPayload {
  const learnedSet = new Set<string>();
  const mergedLearned: string[] = [];
  for (const ch of [...remote.learnedChars, ...local.learnedChars]) {
    if (!ch || learnedSet.has(ch)) continue;
    learnedSet.add(ch);
    mergedLearned.push(ch);
    if (mergedLearned.length >= 700) break;
  }

  return sanitizeCloudPayload({
    learnedChars: mergedLearned,
    srsMap: mergeSrsMaps(local.srsMap, remote.srsMap),
    customWords: mergeCustomWords(local.customWords, remote.customWords),
    theme: remote.theme,
  });
}

function payloadsEqual(a: CloudSyncPayload, b: CloudSyncPayload): boolean {
  if (a.theme !== b.theme) return false;
  if (a.learnedChars.length !== b.learnedChars.length) return false;
  for (let i = 0; i < a.learnedChars.length; i++) {
    if (a.learnedChars[i] !== b.learnedChars[i]) return false;
  }
  const aKeys = Object.keys(a.srsMap);
  const bKeys = Object.keys(b.srsMap);
  if (aKeys.length !== bKeys.length) return false;
  for (const k of aKeys) {
    const ra = a.srsMap[k];
    const rb = b.srsMap[k];
    if (!rb) return false;
    if (
      ra.dueAt !== rb.dueAt ||
      ra.intervalDays !== rb.intervalDays ||
      ra.reps !== rb.reps ||
      ra.lapses !== rb.lapses ||
      ra.ease !== rb.ease ||
      ra.lastSeenAt !== rb.lastSeenAt
    ) {
      return false;
    }
  }
  if (a.customWords.length !== b.customWords.length) return false;
  for (let i = 0; i < a.customWords.length; i++) {
    if (JSON.stringify(a.customWords[i]) !== JSON.stringify(b.customWords[i])) {
      return false;
    }
  }
  return true;
}

export function isFirestoreOfflineError(error: unknown): boolean {
  const code =
    error && typeof error === 'object' && 'code' in error
      ? String((error as { code?: string }).code || '').toLowerCase()
      : '';
  const msg = (
    error instanceof Error ? error.message : String(error || '')
  ).toLowerCase();
  return (
    code === 'unavailable' ||
    code === 'failed-precondition' ||
    msg.includes('client is offline') ||
    msg.includes('failed to get document because the client is offline') ||
    msg.includes('network-request-failed') ||
    msg.includes('unavailable')
  );
}

export async function ensureUserProfile(user: User): Promise<void> {
  if (!user.email || user.email.trim().length < 3) {
    throw new Error('Verified Google email is required to sync progress.');
  }
  const path = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  const profileFields = {
    email: user.email.trim().slice(0, 254),
    displayName: (user.displayName || '').trim().slice(0, 120),
    photoURL: (user.photoURL || '').trim().slice(0, 500),
  };

  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      return;
    }
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!snap.exists()) {
    try {
      await setDoc(userRef, {
        uid: user.uid,
        ...profileFields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      if (!isFirestoreOfflineError(error)) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    }
  } else {
    try {
      await updateDoc(userRef, {
        ...profileFields,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      if (!isFirestoreOfflineError(error)) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    }
  }
}

export async function startUserCloudSync(
  user: User,
  getLocalSnapshot: () => CloudSyncPayload,
  onApplyRemote: (payload: CloudSyncPayload) => void,
  onSyncError: (err: Error) => void
): Promise<Unsubscribe> {
  await ensureUserProfile(user);

  const syncPath = `users/${user.uid}/sync/state`;
  const syncRef = doc(db, 'users', user.uid, 'sync', 'state');

  let initialSnap = null;
  try {
    initialSnap = await getDoc(syncRef);
  } catch (error) {
    if (!isFirestoreOfflineError(error)) {
      handleFirestoreError(error, OperationType.GET, syncPath);
    }
  }

  if (initialSnap) {
    if (!initialSnap.exists()) {
      const cleanLocal = sanitizeCloudPayload(getLocalSnapshot());
      try {
        await setDoc(syncRef, {
          uid: user.uid,
          ...cleanLocal,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        if (!isFirestoreOfflineError(error)) {
          handleFirestoreError(error, OperationType.CREATE, syncPath);
        }
      }
    } else {
      const remotePayload = extractSyncPayload(initialSnap.data());
      const localPayload = sanitizeCloudPayload(getLocalSnapshot());
      const mergedPayload = mergeSyncPayloads(localPayload, remotePayload);
      onApplyRemote(mergedPayload);

      if (!payloadsEqual(mergedPayload, remotePayload)) {
        try {
          await updateDoc(syncRef, {
            learnedChars: mergedPayload.learnedChars,
            srsMap: mergedPayload.srsMap,
            customWords: mergedPayload.customWords,
            theme: mergedPayload.theme,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          if (!isFirestoreOfflineError(error)) {
            handleFirestoreError(error, OperationType.UPDATE, syncPath);
          }
        }
      }
    }
  }

  let isFirstSnapshot = Boolean(initialSnap);
  return onSnapshot(
    syncRef,
    (snap) => {
      if (isFirstSnapshot) {
        isFirstSnapshot = false;
        return;
      }
      if (snap.metadata.hasPendingWrites || !snap.exists()) return;
      const remotePayload = extractSyncPayload(snap.data());
      const localPayload = sanitizeCloudPayload(getLocalSnapshot());
      if (snap.metadata.fromCache) {
        onApplyRemote(mergeSyncPayloads(localPayload, remotePayload));
        return;
      }
      onApplyRemote(remotePayload);
    },
    (err) => {
      if (isFirestoreOfflineError(err)) return;
      try {
        handleFirestoreError(err, OperationType.GET, syncPath);
      } catch (wrapped) {
        onSyncError(
          wrapped instanceof Error ? wrapped : new Error(String(wrapped))
        );
      }
    }
  );
}

export async function pushCloudSyncState(
  uid: string,
  payload: CloudSyncPayload
): Promise<void> {
  const syncPath = `users/${uid}/sync/state`;
  const syncRef = doc(db, 'users', uid, 'sync', 'state');
  const clean = sanitizeCloudPayload(payload);

  try {
    await updateDoc(syncRef, {
      learnedChars: clean.learnedChars,
      srsMap: clean.srsMap,
      customWords: clean.customWords,
      theme: clean.theme,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      return;
    }
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('No document to update') || msg.includes('not-found')) {
      try {
        await setDoc(syncRef, {
          uid,
          ...clean,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return;
      } catch (createErr) {
        if (isFirestoreOfflineError(createErr)) {
          return;
        }
        handleFirestoreError(createErr, OperationType.CREATE, syncPath);
      }
    }
    handleFirestoreError(error, OperationType.UPDATE, syncPath);
  }
}
