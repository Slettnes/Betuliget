import { initializeApp } from 'firebase/app';
import {
  EmailAuthProvider,
  GoogleAuthProvider,
  applyActionCode,
  confirmPasswordReset,
  createUserWithEmailAndPassword,
  deleteUser,
  getAuth,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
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
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import {
  DEFAULT_APP_SETTINGS,
  type AdminEmailRecord,
  type AppSettings,
  type DailyStatsRecord,
  type LeaderboardEntry,
  type LexiconMode,
  type SeasonTheme,
  type UserProfile,
  type WordSeaLeaderboardEntry,
} from './types/game';

export const PRIMARY_ADMIN_EMAIL = 'stafi@stafi.hu';
const EMAIL_PATTERN = /^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$/;
const VALID_THEMES: SeasonTheme[] = ['default', 'christmas', 'new_year', 'easter'];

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
    case 'auth/requires-recent-login':
      return 'Biztonsági okokból a fiók törlése előtt újra kell igazolnod a személyazonosságod.';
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
  await cred.user.reload();
  return auth.currentUser ?? cred.user;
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

export async function fetchLeaderboard(maxRows = 10): Promise<LeaderboardEntry[]> {
  const path = 'leaderboard';
  const safeLimit = Math.max(1, Math.min(10, maxRows));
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

export async function fetchUserLeaderboardEntries(
  uid: string,
  maxRows = 10,
): Promise<LeaderboardEntry[]> {
  const path = 'leaderboard';
  const safeLimit = Math.max(1, Math.min(50, maxRows));
  try {
    const q = query(
      collection(db, path),
      where('uid', '==', uid),
      limit(safeLimit),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => {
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
      })
      .sort((a, b) => b.score - a.score || b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateUserNickname(user: User, rawName: string): Promise<UserProfile> {
  const cleanName = rawName.trim().slice(0, 80);
  if (cleanName.length < 1) {
    throw new Error('Kérjük, adj meg legalább 1 karakter hosszú becenevet.');
  }

  await updateProfile(user, { displayName: cleanName });

  const userRef = doc(db, 'users', user.uid);
  try {
    await updateDoc(userRef, {
      displayName: cleanName,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
  }

  // Szinkronizáljuk a játékos korábbi toplista-bejegyzéseinek megjelenített nevét mindkét ranglistán
  for (const colName of ['leaderboard', 'wordsea_leaderboard'] as const) {
    try {
      const q = query(
        collection(db, colName),
        where('uid', '==', user.uid),
        limit(50),
      );
      const snap = await getDocs(q);
      if (!snap.empty) {
        const batch = writeBatch(db);
        snap.docs.forEach((docSnap) => {
          batch.update(docSnap.ref, { displayName: cleanName });
        });
        await batch.commit();
      }
    } catch (err) {
      console.warn(`${colName} nickname sync skipped:`, err);
    }
  }

  const updated = await loadUserProfile(user.uid);
  if (updated) return updated;
  return {
    uid: user.uid,
    displayName: cleanName,
    currentStreak: 0,
    longestStreak: 0,
    lastPlayedDay: getLocalDayString(),
    totalGames: 0,
    bestScore: 0,
  };
}

export async function reauthenticateUserAccount(
  user: User,
  password?: string,
): Promise<void> {
  const hasGoogle = user.providerData.some((p) => p.providerId === 'google.com');
  const hasPassword = user.providerData.some((p) => p.providerId === 'password');

  if (hasPassword && password && user.email) {
    const credential = EmailAuthProvider.credential(user.email, password);
    await reauthenticateWithCredential(user, credential);
    return;
  }
  if (hasGoogle) {
    await reauthenticateWithPopup(user, googleProvider);
    return;
  }
  if (hasPassword && !password) {
    throw new Error('Add meg a jelenlegi jelszavadat a fiók végleges törléséhez.');
  }
}

export async function deleteUserAccountCompletely(
  user: User,
  passwordForReauth?: string,
): Promise<{ deletedEntries: number }> {
  // 1. Először újraazonosítunk, ha szükséges — így megszakítás esetén sem vész el adat!
  if (passwordForReauth || user.providerData.some((p) => p.providerId === 'google.com')) {
    await reauthenticateUserAccount(user, passwordForReauth);
  }

  // 2. A játékos összes korábbi toplista-bejegyzésének törlése mindkét ranglistán (50-esével)
  let deletedEntries = 0;
  for (const colName of ['leaderboard', 'wordsea_leaderboard'] as const) {
    try {
      while (true) {
        const q = query(
          collection(db, colName),
          where('uid', '==', user.uid),
          limit(50),
        );
        const snap = await getDocs(q);
        if (snap.empty) break;
        const batch = writeBatch(db);
        snap.docs.forEach((docSnap) => {
          batch.delete(docSnap.ref);
        });
        await batch.commit();
        deletedEntries += snap.docs.length;
        if (snap.docs.length < 50) break;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${colName}?uid=${user.uid}`);
    }
  }

  // 3. Saját profil dokumentum törlése
  try {
    await deleteDoc(doc(db, 'users', user.uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${user.uid}`);
  }

  // 4. Hitelesítési fiók törlése
  await deleteUser(user);

  // 5. Helyi statisztikák törlése
  try {
    window.localStorage.removeItem('betuliget_local_stats');
    window.localStorage.removeItem('betuliget_wordle_stats');
    window.localStorage.removeItem('betuliget_wordle_daily');
    window.localStorage.removeItem('betuliget_wordsea_stats');
  } catch {
    // ignore storage errors
  }

  return { deletedEntries };
}

export async function deleteLeaderboardEntry(entryId: string): Promise<void> {
  const path = `leaderboard/${entryId}`;
  try {
    await deleteDoc(doc(db, 'leaderboard', entryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function recordWordSeaLeaderboardEntry(
  user: User,
  params: {
    score: number;
    wordsCount: number;
    longestWord: string;
    lexiconMode: LexiconMode;
  },
): Promise<boolean> {
  const safeName = sanitizeDisplayName(user.displayName || user.email?.split('@')[0]);
  const safeScore = Math.max(0, Math.min(25000, Math.round(params.score)));
  const safeWordsCount = Math.max(0, Math.min(200, Math.round(params.wordsCount)));
  const cleanLongestWord = params.longestWord
    .trim()
    .replace(/[^a-zA-ZáéíóöőúüűÁÉÍÓÖŐÚÜŰ]/g, '')
    .slice(0, 7);

  if (safeScore < 1 || safeWordsCount < 1 || cleanLongestWord.length < 3) {
    return false;
  }

  const ref = doc(collection(db, 'wordsea_leaderboard'));
  try {
    await setDoc(ref, {
      uid: user.uid,
      displayName: safeName,
      score: safeScore,
      wordsCount: safeWordsCount,
      longestWord: cleanLongestWord,
      lexiconMode: params.lexiconMode === 'dialect' ? 'dialect' : 'standard',
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'wordsea_leaderboard');
  }
}

export async function fetchWordSeaLeaderboard(maxRows = 10): Promise<WordSeaLeaderboardEntry[]> {
  const path = 'wordsea_leaderboard';
  const safeLimit = Math.max(1, Math.min(10, maxRows));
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
        lexiconMode: d.lexiconMode === 'dialect' ? 'dialect' : 'standard',
        createdAtMs,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteWordSeaLeaderboardEntry(entryId: string): Promise<void> {
  const path = `wordsea_leaderboard/${entryId}`;
  try {
    await deleteDoc(doc(db, 'wordsea_leaderboard', entryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function normalizeAppSettings(data: Record<string, unknown> | undefined): AppSettings {
  if (!data) return DEFAULT_APP_SETTINGS;
  const rawTheme = String(data.theme ?? DEFAULT_APP_SETTINGS.theme);
  const theme: SeasonTheme = VALID_THEMES.includes(rawTheme as SeasonTheme)
    ? (rawTheme as SeasonTheme)
    : DEFAULT_APP_SETTINGS.theme;
  const roundRaw = Number(data.roundSeconds ?? DEFAULT_APP_SETTINGS.roundSeconds);
  const limitRaw = Number(data.leaderboardLimit ?? DEFAULT_APP_SETTINGS.leaderboardLimit);
  const wordleLimitRaw = Number(data.wordleDailyLimit ?? DEFAULT_APP_SETTINGS.wordleDailyLimit);

  return {
    theme,
    effectsEnabled:
      typeof data.effectsEnabled === 'boolean'
        ? data.effectsEnabled
        : DEFAULT_APP_SETTINGS.effectsEnabled,
    roundSeconds: Number.isFinite(roundRaw) ? Math.max(30, Math.min(300, Math.round(roundRaw))) : 90,
    leaderboardLimit: Number.isFinite(limitRaw) ? Math.max(3, Math.min(10, Math.round(limitRaw))) : 10,
    enableWordBuilder:
      typeof data.enableWordBuilder === 'boolean'
        ? data.enableWordBuilder
        : DEFAULT_APP_SETTINGS.enableWordBuilder,
    enableWordle:
      typeof data.enableWordle === 'boolean'
        ? data.enableWordle
        : DEFAULT_APP_SETTINGS.enableWordle,
    enableWordSea:
      typeof data.enableWordSea === 'boolean'
        ? data.enableWordSea
        : DEFAULT_APP_SETTINGS.enableWordSea,
    enableDialectMode:
      typeof data.enableDialectMode === 'boolean'
        ? data.enableDialectMode
        : DEFAULT_APP_SETTINGS.enableDialectMode,
    enableOvertime:
      typeof data.enableOvertime === 'boolean'
        ? data.enableOvertime
        : DEFAULT_APP_SETTINGS.enableOvertime,
    wordleDailyLimit: Number.isFinite(wordleLimitRaw)
      ? Math.max(0, Math.min(50, Math.round(wordleLimitRaw)))
      : DEFAULT_APP_SETTINGS.wordleDailyLimit,
    maintenanceMode:
      typeof data.maintenanceMode === 'boolean'
        ? data.maintenanceMode
        : DEFAULT_APP_SETTINGS.maintenanceMode,
    announcementEnabled:
      typeof data.announcementEnabled === 'boolean'
        ? data.announcementEnabled
        : DEFAULT_APP_SETTINGS.announcementEnabled,
    announcementText:
      typeof data.announcementText === 'string'
        ? data.announcementText.slice(0, 200)
        : '',
  };
}

export function subscribeAppSettings(
  onUpdate: (settings: AppSettings) => void,
): () => void {
  const ref = doc(db, 'settings', 'app');
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onUpdate(DEFAULT_APP_SETTINGS);
        return;
      }
      onUpdate(normalizeAppSettings(snap.data() as Record<string, unknown>));
    },
    (error) => {
      console.warn('Settings subscription unavailable, using defaults:', error);
      onUpdate(DEFAULT_APP_SETTINGS);
    },
  );
}

export async function saveAppSettings(user: User, next: AppSettings): Promise<void> {
  const path = 'settings/app';
  const payload = {
    theme: VALID_THEMES.includes(next.theme) ? next.theme : 'christmas',
    effectsEnabled: Boolean(next.effectsEnabled),
    roundSeconds: Math.max(30, Math.min(300, Math.round(next.roundSeconds))),
    leaderboardLimit: Math.max(3, Math.min(10, Math.round(next.leaderboardLimit))),
    enableWordBuilder: Boolean(next.enableWordBuilder),
    enableWordle: Boolean(next.enableWordle),
    enableWordSea: Boolean(next.enableWordSea),
    enableDialectMode: Boolean(next.enableDialectMode),
    enableOvertime: Boolean(next.enableOvertime),
    wordleDailyLimit: Math.max(0, Math.min(50, Math.round(next.wordleDailyLimit))),
    maintenanceMode: Boolean(next.maintenanceMode),
    announcementEnabled: Boolean(next.announcementEnabled),
    announcementText: next.announcementText.trim().slice(0, 200),
    updatedByUid: user.uid,
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'settings', 'app'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function checkIsUserAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.email || !user.emailVerified) return false;
  const emailLower = user.email.trim().toLowerCase();
  if (emailLower === PRIMARY_ADMIN_EMAIL) return true;
  if (!EMAIL_PATTERN.test(emailLower)) return false;

  try {
    const snap = await getDoc(doc(db, 'admin_emails', emailLower));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function listAdminEmails(): Promise<AdminEmailRecord[]> {
  const path = 'admin_emails';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => {
        const d = docSnap.data();
        const ts = d.addedAt;
        const addedAtMs =
          ts instanceof Timestamp ? ts.toMillis() : typeof ts === 'number' ? ts : Date.now();
        return {
          id: docSnap.id,
          email: String(d.email ?? docSnap.id),
          addedByUid: String(d.addedByUid ?? ''),
          addedAtMs,
        };
      })
      .sort((a, b) => a.email.localeCompare(b.email));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addAdminEmail(user: User, rawEmail: string): Promise<AdminEmailRecord> {
  const emailLower = rawEmail.trim().toLowerCase();
  if (!EMAIL_PATTERN.test(emailLower) || emailLower.length > 128) {
    throw new Error('Kérjük, adj meg egy érvényes e-mail-címet.');
  }
  if (emailLower === PRIMARY_ADMIN_EMAIL) {
    throw new Error('Ez a főadmin e-mail-címe, már alapértelmezetten rendelkezik jogosultsággal.');
  }
  const path = `admin_emails/${emailLower}`;
  try {
    await setDoc(doc(db, 'admin_emails', emailLower), {
      email: emailLower,
      addedByUid: user.uid,
      addedAt: serverTimestamp(),
    });
    return {
      id: emailLower,
      email: emailLower,
      addedByUid: user.uid,
      addedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeAdminEmail(email: string): Promise<void> {
  const emailLower = email.trim().toLowerCase();
  if (emailLower === PRIMARY_ADMIN_EMAIL) {
    throw new Error('A főadmin e-mail-címe nem távolítható el.');
  }
  const path = `admin_emails/${emailLower}`;
  try {
    await deleteDoc(doc(db, 'admin_emails', emailLower));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export type DailyGameKind = 'builder' | 'wordle' | 'wordsea';

export async function recordDailyGameStat(params: {
  game: DailyGameKind;
  score?: number;
  won?: boolean;
  isGuest: boolean;
}): Promise<void> {
  const day = getLocalDayString();
  const month = day.slice(0, 7);
  const safeScore = Math.max(0, Math.min(25000, Math.round(params.score ?? 0)));
  const isBuilder = params.game === 'builder';
  const isWordle = params.game === 'wordle';
  const isWordSea = params.game === 'wordsea';
  const ref = doc(db, 'daily_stats', day);

  try {
    await setDoc(
      ref,
      {
        day,
        month,
        builderCount: increment(isBuilder ? 1 : 0),
        builderScoreSum: increment(isBuilder ? safeScore : 0),
        wordleCount: increment(isWordle ? 1 : 0),
        wordleWins: increment(isWordle && params.won ? 1 : 0),
        wordSeaCount: increment(isWordSea ? 1 : 0),
        wordSeaScoreSum: increment(isWordSea ? safeScore : 0),
        guestCount: increment(params.isGuest ? 1 : 0),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
  } catch (error) {
    // Non-blocking analytics write so gameplay is never interrupted
    console.warn('Daily stats write skipped:', error);
  }
}

export async function fetchDailyStats(maxDays = 366): Promise<DailyStatsRecord[]> {
  const path = 'daily_stats';
  const safeLimit = Math.max(1, Math.min(400, Math.round(maxDays)));
  try {
    const q = query(
      collection(db, path),
      where('day', '>=', '2000-01-01'),
      where('day', '<=', '2999-12-31'),
      orderBy('day', 'desc'),
      limit(safeLimit),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => {
        const d = docSnap.data();
        return {
          day: String(d.day ?? docSnap.id),
          month: String(d.month ?? String(d.day ?? docSnap.id).slice(0, 7)),
          builderCount: Number(d.builderCount ?? 0),
          builderScoreSum: Number(d.builderScoreSum ?? 0),
          wordleCount: Number(d.wordleCount ?? 0),
          wordleWins: Number(d.wordleWins ?? 0),
          wordSeaCount: Number(d.wordSeaCount ?? 0),
          wordSeaScoreSum: Number(d.wordSeaScoreSum ?? 0),
          guestCount: Number(d.guestCount ?? 0),
        };
      })
      .sort((a, b) => a.day.localeCompare(b.day));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
