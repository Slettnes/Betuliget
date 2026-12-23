import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  applyActionCode,
  confirmPasswordReset,
  createUserWithEmailAndPassword,
  getAuth,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  verifyPasswordResetCode,
  type ActionCodeSettings,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
  Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type { LeaderboardEntry, UserProfile } from './types/game';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
auth.languageCode = 'hu';

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

export function getLocalDayString(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getYesterdayDayString(today = new Date()): string {
  const prev = new Date(today);
  prev.setDate(prev.getDate() - 1);
  return getLocalDayString(prev);
}

function sanitizeDisplayName(raw: string | null | undefined): string {
  const trimmed = (raw || 'Játékos').trim();
  if (!trimmed) return 'Játékos';
  return trimmed.slice(0, 80);
}

export function formatFirebaseAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : '';

  switch (code) {
    case 'auth/email-already-in-use':
      return 'Ezzel az e-mail-címmel már létezik regisztrált fiók. Lépj be a Bejelentkezés fülön.';
    case 'auth/invalid-email':
      return 'Kérjük, adj meg egy érvényes e-mail-címet.';
    case 'auth/weak-password':
      return 'A jelszó túl gyenge. Legalább 6 karakterből álljon (tartalmazzon betűt és számot).';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Hibás e-mail-cím vagy jelszó.';
    case 'auth/too-many-requests':
      return 'Túl sok próbálkozás történt rövid idő alatt. Kérjük, várj egy kicsit, majd próbáld újra.';
    case 'auth/popup-closed-by-user':
      return 'A Google-bejelentkezési ablak bezáródott a folyamat befejezése előtt.';
    case 'auth/operation-not-allowed':
      return 'Az e-mailes regisztráció jelenleg nem érhető el. Kérjük, használd a Google-bejelentkezést vagy próbáld újra később.';
    case 'auth/expired-action-code':
      return 'A megerősítő link lejárt. Kérj új megerősítő levelet a bejelentkezési ablakban.';
    case 'auth/invalid-action-code':
      return 'A megerősítő link érvénytelen vagy már fel lett használva.';
    default:
      return err instanceof Error ? err.message : 'Ismeretlen hitelesítési hiba történt.';
  }
}

function getActionCodeSettings(queryParam: string): ActionCodeSettings | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    const url = new URL(window.location.href);
    url.search = '';
    url.hash = '';
    url.searchParams.set(queryParam, '1');
    return {
      url: url.toString(),
      handleCodeInApp: false,
    };
  } catch {
    return undefined;
  }
}

async function sendVerificationEmailWithFallback(user: User): Promise<void> {
  const settings = getActionCodeSettings('verified');
  if (!settings) {
    await sendEmailVerification(user);
    return;
  }
  try {
    await sendEmailVerification(user, settings);
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code ?? '')
        : '';
    if (code === 'auth/unauthorized-continue-uri' || code === 'auth/invalid-continue-uri') {
      await sendEmailVerification(user);
      return;
    }
    throw err;
  }
}

export async function verifyEmailWithCode(oobCode: string): Promise<void> {
  await applyActionCode(auth, oobCode);
}

export async function verifyPasswordResetActionCode(oobCode: string): Promise<string> {
  return verifyPasswordResetCode(auth, oobCode);
}

export async function completePasswordReset(oobCode: string, newPassword: string): Promise<void> {
  await confirmPasswordReset(auth, oobCode, newPassword);
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function registerWithEmail(
  email: string,
  password: string,
  displayName: string,
): Promise<User> {
  const cleanEmail = email.trim();
  const cleanName = sanitizeDisplayName(displayName || cleanEmail.split('@')[0]);
  const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
  await updateProfile(cred.user, { displayName: cleanName });
  await sendVerificationEmailWithFallback(cred.user);
  return cred.user;
}

export async function signInWithEmail(email: string, password: string): Promise<User> {
  const result = await signInWithEmailAndPassword(auth, email.trim(), password);
  return result.user;
}

export async function resendVerificationEmail(user: User): Promise<void> {
  await sendVerificationEmailWithFallback(user);
}

export async function sendPasswordReset(email: string): Promise<void> {
  const cleanEmail = email.trim();
  const settings = getActionCodeSettings('passwordReset');
  if (!settings) {
    await sendPasswordResetEmail(auth, cleanEmail);
    return;
  }
  try {
    await sendPasswordResetEmail(auth, cleanEmail, settings);
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code ?? '')
        : '';
    if (code === 'auth/unauthorized-continue-uri' || code === 'auth/invalid-continue-uri') {
      await sendPasswordResetEmail(auth, cleanEmail);
      return;
    }
    throw err;
  }
}

export async function refreshCurrentUser(): Promise<User | null> {
  const cur = auth.currentUser;
  if (!cur) return null;
  await cur.reload();
  await cur.getIdToken(true);
  return auth.currentUser;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export async function loadUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      uid: String(data.uid ?? uid),
      displayName: sanitizeDisplayName(String(data.displayName ?? 'Játékos')),
      currentStreak: Number(data.currentStreak ?? 0),
      longestStreak: Number(data.longestStreak ?? 0),
      lastPlayedDay: String(data.lastPlayedDay ?? ''),
      totalGames: Number(data.totalGames ?? 0),
      bestScore: Number(data.bestScore ?? 0),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

const pendingProfileEnsures = new Map<string, Promise<UserProfile>>();

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const inflight = pendingProfileEnsures.get(user.uid);
  if (inflight) {
    return inflight;
  }

  const task = (async (): Promise<UserProfile> => {
    const existing = await loadUserProfile(user.uid);
    if (existing) return existing;

    const today = getLocalDayString();
    const path = `users/${user.uid}`;
    const payload = {
      uid: user.uid,
      displayName: sanitizeDisplayName(user.displayName || user.email?.split('@')[0]),
      currentStreak: 0,
      longestStreak: 0,
      lastPlayedDay: today,
      totalGames: 0,
      bestScore: 0,
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(doc(db, 'users', user.uid), payload);
      return {
        uid: payload.uid,
        displayName: payload.displayName,
        currentStreak: 0,
        longestStreak: 0,
        lastPlayedDay: today,
        totalGames: 0,
        bestScore: 0,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  })().finally(() => {
    pendingProfileEnsures.delete(user.uid);
  });

  pendingProfileEnsures.set(user.uid, task);
  return task;
}

export async function recordRoundResult(
  user: User,
  params: {
    score: number;
    wordsCount: number;
    longestWord: string;
    highestWordScore: number;
  },
): Promise<{ profile: UserProfile; savedToLeaderboard: boolean }> {
  const today = getLocalDayString();
  const yesterday = getYesterdayDayString();
  const existing = await loadUserProfile(user.uid);

  const safeName = sanitizeDisplayName(user.displayName || user.email?.split('@')[0]);
  const safeScore = Math.max(0, Math.min(25000, Math.round(params.score)));
  const safeWordsCount = Math.max(0, Math.min(120, Math.round(params.wordsCount)));

  let nextStreak = 1;
  if (existing) {
    if (existing.totalGames === 0) {
      nextStreak = 1;
    } else if (existing.lastPlayedDay === today) {
      nextStreak = Math.max(1, existing.currentStreak);
    } else if (existing.lastPlayedDay === yesterday) {
      nextStreak = Math.min(10000, existing.currentStreak + 1);
    } else {
      nextStreak = 1;
    }
  }

  const nextDay =
    existing && existing.lastPlayedDay > today ? existing.lastPlayedDay : today;
  const nextLongest = Math.max(existing?.longestStreak ?? 0, nextStreak);
  const nextTotalGames = Math.min(1000000, (existing?.totalGames ?? 0) + 1);
  const nextBestScore = Math.max(existing?.bestScore ?? 0, safeScore);

  const batch = writeBatch(db);
  const userRef = doc(db, 'users', user.uid);

  const profilePayload = {
    uid: user.uid,
    displayName: safeName,
    currentStreak: nextStreak,
    longestStreak: nextLongest,
    lastPlayedDay: nextDay,
    totalGames: nextTotalGames,
    bestScore: nextBestScore,
    updatedAt: serverTimestamp(),
  };

  if (existing) {
    batch.update(userRef, {
      displayName: profilePayload.displayName,
      currentStreak: profilePayload.currentStreak,
      longestStreak: profilePayload.longestStreak,
      lastPlayedDay: profilePayload.lastPlayedDay,
      totalGames: profilePayload.totalGames,
      bestScore: profilePayload.bestScore,
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(userRef, profilePayload);
  }

  const cleanLongestWord = params.longestWord
    .trim()
    .replace(/[^a-zA-ZáéíóöőúüűÁÉÍÓÖŐÚÜŰ]/g, '')
    .slice(0, 8);
  const safeHighestWordScore = Math.max(
    1,
    Math.min(800, safeScore, Math.round(params.highestWordScore)),
  );

  const canSubmitLeaderboard =
    safeScore >= 1 && safeWordsCount >= 1 && cleanLongestWord.length >= 3;

  if (canSubmitLeaderboard) {
    const lbRef = doc(collection(db, 'leaderboard'));
    batch.set(lbRef, {
      uid: user.uid,
      displayName: safeName,
      score: safeScore,
      wordsCount: safeWordsCount,
      longestWord: cleanLongestWord,
      highestWordScore: safeHighestWordScore,
      streakAtTime: nextStreak,
      createdAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
  }

  return {
    profile: {
      uid: user.uid,
      displayName: safeName,
      currentStreak: nextStreak,
      longestStreak: nextLongest,
      lastPlayedDay: nextDay,
      totalGames: nextTotalGames,
      bestScore: nextBestScore,
    },
    savedToLeaderboard: canSubmitLeaderboard,
  };
}

export async function fetchLeaderboard(maxRows = 25): Promise<LeaderboardEntry[]> {
  const path = 'leaderboard';
  const safeLimit = Math.max(1, Math.min(50, maxRows));
  try {
    const q = query(
      collection(db, path),
      where('score', '>=', 1),
      where('score', '<=', 25000),
      orderBy('score', 'desc'),
      limit(safeLimit),
    );
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      const ts = d.createdAt;
      const createdAtMs =
        ts instanceof Timestamp ? ts.toMillis() : typeof ts === 'number' ? ts : Date.now();
      return {
        id: docSnap.id,
        uid: String(d.uid ?? ''),
        displayName: sanitizeDisplayName(String(d.displayName ?? 'Játékos')),
        score: Number(d.score ?? 0),
        wordsCount: Number(d.wordsCount ?? 0),
        longestWord: String(d.longestWord ?? ''),
        highestWordScore: Number(d.highestWordScore ?? 0),
        streakAtTime: Number(d.streakAtTime ?? 0),
        createdAtMs,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
