import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { AuthModal } from './components/AuthModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GameBoard } from './components/GameBoard';
import { LeaderboardView } from './components/LeaderboardView';
import { LegalView } from './components/LegalView';
import { RewardWorldView } from './components/RewardWorldView';
import { RoundSummary } from './components/RoundSummary';
import { RulesView } from './components/RulesView';
import { TitleView } from './components/TitleView';
import { TopBar } from './components/TopBar';
import { generateRoundPuzzle } from './data/hungarianLexicon';
import {
  auth,
  ensureUserProfile,
  formatFirebaseAuthError,
  getLocalDayString,
  recordRoundResult,
  refreshCurrentUser,
  signOutUser,
  verifyEmailWithCode,
  verifyPasswordResetActionCode,
} from './firebase';
import type {
  GameScreen,
  RoundPuzzle,
  SolvedWord,
  UserProfile,
  WorldPromptData,
} from './types/game';
import { soundEngine } from './utils/sound';

interface LocalStats {
  streak: number;
  lastDay: string;
  bestScore: number;
}

function readLocalStats(): LocalStats {
  try {
    const raw = localStorage.getItem('betuliget_local_stats');
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LocalStats>;
      return {
        streak: Number(parsed.streak ?? 0),
        lastDay: String(parsed.lastDay ?? ''),
        bestScore: Number(parsed.bestScore ?? 0),
      };
    }
  } catch {
    // ignore
  }
  return { streak: 0, lastDay: '', bestScore: 0 };
}

function updateLocalStats(score: number): LocalStats {
  const today = getLocalDayString();
  const prevDate = new Date();
  prevDate.setDate(prevDate.getDate() - 1);
  const yesterday = getLocalDayString(prevDate);

  const cur = readLocalStats();
  let nextStreak = 1;
  if (cur.lastDay === today) {
    nextStreak = Math.max(1, cur.streak);
  } else if (cur.lastDay === yesterday) {
    nextStreak = cur.streak + 1;
  }

  const next: LocalStats = {
    streak: nextStreak,
    lastDay: today,
    bestScore: Math.max(cur.bestScore, score),
  };
  try {
    localStorage.setItem('betuliget_local_stats', JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

function BetuligetApp() {
  const [screen, setScreen] = useState<GameScreen>('TITLE_MENU');
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [localStats, setLocalStats] = useState<LocalStats>(() => readLocalStats());

  const [muted, setMuted] = useState(() => soundEngine.isMuted());
  const [puzzle, setPuzzle] = useState<RoundPuzzle>(() => generateRoundPuzzle());
  const [lastSolved, setLastSolved] = useState<SolvedWord[]>([]);
  const [savingResult, setSavingResult] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [activeWorldPrompt, setActiveWorldPrompt] = useState<WorldPromptData | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register' | 'reset'>('login');
  const [resetCode, setResetCode] = useState<string | null>(null);
  const [resetEmail, setResetEmail] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const recentAnchorsRef = useRef<string[]>([]);

  const navigateScreen = useCallback((target: GameScreen) => {
    setScreen(target);
    if (target === 'PRIVACY') {
      window.location.hash = 'adatvedelem';
    } else if (target === 'TERMS') {
      window.location.hash = 'feltetelek';
    } else if (window.location.hash === '#adatvedelem' || window.location.hash === '#feltetelek') {
      window.history.replaceState({}, document.title, `${window.location.pathname}${window.location.search}`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const syncFromHash = () => {
      if (window.location.hash === '#adatvedelem') setScreen('PRIVACY');
      else if (window.location.hash === '#feltetelek') setScreen('TERMS');
    };
    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser && nextUser.emailVerified) {
        try {
          const loaded = await ensureUserProfile(nextUser);
          setProfile(loaded);
        } catch (err) {
          console.error('Failed to load profile:', err);
        }
      } else {
        setProfile(null);
      }
      setAuthLoading(false);
    });
    return unsub;
  }, []);

  // Handle verification links directly or return from hosted verification page
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const mode = params.get('mode');
    const oobCode = params.get('oobCode');
    const verifiedFlag = params.get('verified');

    if (mode === 'verifyEmail' && oobCode) {
      let cancelled = false;
      void (async () => {
        try {
          await verifyEmailWithCode(oobCode);
          const refreshed = await refreshCurrentUser();
          if (refreshed && refreshed.emailVerified) {
            setUser(refreshed);
            const loaded = await ensureUserProfile(refreshed);
            if (!cancelled) setProfile(loaded);
          }
          if (!cancelled) {
            setAuthNotice({
              kind: 'ok',
              text: 'Köszönjük! Az e-mail-címed megerősítése sikeres volt — mostantól a toplista és a napi sorozat is mentődik.',
            });
          }
        } catch (err) {
          if (!cancelled) {
            setAuthNotice({
              kind: 'err',
              text: formatFirebaseAuthError(err),
            });
          }
        } finally {
          const cleanUrl = `${window.location.pathname}${window.location.hash}`;
          window.history.replaceState({}, document.title, cleanUrl);
        }
      })();
      return () => {
        cancelled = true;
      };
    }

    if (mode === 'resetPassword' && oobCode) {
      let cancelled = false;
      void (async () => {
        try {
          const emailForReset = await verifyPasswordResetActionCode(oobCode);
          if (!cancelled) {
            setResetCode(oobCode);
            setResetEmail(emailForReset);
            setAuthModalMode('reset');
            setAuthModalOpen(true);
          }
        } catch (err) {
          if (!cancelled) {
            setAuthNotice({
              kind: 'err',
              text: formatFirebaseAuthError(err),
            });
          }
        } finally {
          const cleanUrl = `${window.location.pathname}${window.location.hash}`;
          window.history.replaceState({}, document.title, cleanUrl);
        }
      })();
      return () => {
        cancelled = true;
      };
    }

    if (verifiedFlag === '1') {
      const cleanUrl = `${window.location.pathname}${window.location.hash}`;
      window.history.replaceState({}, document.title, cleanUrl);
      void (async () => {
        try {
          const refreshed = await refreshCurrentUser();
          if (refreshed && refreshed.emailVerified) {
            setUser(refreshed);
            const loaded = await ensureUserProfile(refreshed);
            setProfile(loaded);
            setAuthNotice({
              kind: 'ok',
              text: 'Az e-mail-címed sikeresen megerősítésre került! Jó játékot a Betűligetben.',
            });
          }
        } catch {
          // ignore if signed out
        }
      })();
    }
  }, []);

  // Automatically re-check verification status when returning from the email client
  useEffect(() => {
    if (!user || user.emailVerified) return;

    let checking = false;
    const recheck = async () => {
      if (checking || document.visibilityState === 'hidden') return;
      checking = true;
      try {
        const refreshed = await refreshCurrentUser();
        if (refreshed && refreshed.emailVerified) {
          setUser(refreshed);
          const loaded = await ensureUserProfile(refreshed);
          setProfile(loaded);
          setAuthModalOpen(false);
          setAuthNotice({
            kind: 'ok',
            text: 'Az e-mail-címed sikeresen megerősítve! Mostantól az eredményeid a toplistára is mentődnek.',
          });
        }
      } catch {
        // silent retry on next focus
      } finally {
        checking = false;
      }
    };

    window.addEventListener('focus', recheck);
    document.addEventListener('visibilitychange', recheck);
    return () => {
      window.removeEventListener('focus', recheck);
      document.removeEventListener('visibilitychange', recheck);
    };
  }, [user]);

  const openAuthModal = useCallback((mode: 'login' | 'register' = 'login') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  }, []);

  const handleVerifiedAuthSuccess = useCallback(async (verifiedUser: User) => {
    setUser(verifiedUser);
    if (verifiedUser.emailVerified) {
      try {
        const loaded = await ensureUserProfile(verifiedUser);
        setProfile(loaded);
      } catch (err) {
        console.error('Failed to load profile after verification:', err);
      }
    }
  }, []);

  const handleSignOut = async () => {
    await signOutUser();
    setProfile(null);
  };

  const handleToggleMute = () => {
    setMuted(soundEngine.toggleMute());
  };

  const startNewRound = useCallback(() => {
    const nextPuzzle = generateRoundPuzzle(recentAnchorsRef.current);
    recentAnchorsRef.current = [
      nextPuzzle.anchorWord.toLocaleLowerCase('hu-HU'),
      ...recentAnchorsRef.current.slice(0, 12),
    ];
    setPuzzle(nextPuzzle);
    setLastSolved([]);
    setSaveMessage(null);
    setActiveWorldPrompt(null);
    setScreen('PLAYING');
  }, []);

  const handleFinishRound = useCallback(
    async (solved: SolvedWord[]) => {
      setLastSolved(solved);
      setScreen('ROUND_SUMMARY');

      const totalScore = solved.reduce((sum, w) => sum + w.score, 0);
      const updatedLocal = updateLocalStats(totalScore);
      setLocalStats(updatedLocal);

      if (!user) {
        setSaveMessage(null);
        return;
      }

      if (!user.emailVerified) {
        setSaveMessage(
          'A pontszám toplistára mentéséhez erősítsd meg az e-mail-címedet a kiküldött levélben található linkkel.',
        );
        return;
      }

      const longest =
        solved.length > 0
          ? [...solved].sort((a, b) => b.word.length - a.word.length || b.score - a.score)[0]
          : null;
      const highest =
        solved.length > 0 ? [...solved].sort((a, b) => b.score - a.score)[0] : null;

      setSavingResult(true);
      setSaveMessage(null);
      try {
        const res = await recordRoundResult(user, {
          score: totalScore,
          wordsCount: solved.length,
          longestWord: longest?.word ?? '',
          highestWordScore: highest?.score ?? 0,
        });
        setProfile(res.profile);
        setSaveMessage(
          res.savedToLeaderboard
            ? `Eredmény rögzítve a toplistára · Aktuális napi sorozat: ${res.profile.currentStreak} nap.`
            : `Napi sorozat frissítve (${res.profile.currentStreak} nap). Legalább 1 kirakott szó szükséges a toplistához.`,
        );
      } catch (err) {
        setSaveMessage(
          err instanceof Error
            ? `Mentési hiba: ${err.message}`
            : 'Nem sikerült menteni az eredményt.',
        );
      } finally {
        setSavingResult(false);
      }
    },
    [user],
  );

  return (
    <div className="min-h-screen bg-[#F7F4EE] text-[#2E2A25] flex flex-col">
      <TopBar
        screen={screen}
        user={user}
        authLoading={authLoading}
        onNavigate={(target) => setScreen(target)}
        onOpenAuth={openAuthModal}
        onSignOut={handleSignOut}
      />

      {authNotice && (
        <div className="max-w-6xl mx-auto w-full px-4 sm:px-6 pt-3 sm:pt-4">
          <div
            className={`text-xs px-4 py-2.5 rounded-lg flex items-center justify-between gap-4 border ${
              authNotice.kind === 'ok'
                ? 'bg-[#E8EDE5] border-[#5D7357]/35 text-[#2E2A25]'
                : 'bg-[#F3E9E2] border-[#A6755D]/40 text-[#2E2A25]'
            }`}
          >
            <span>{authNotice.text}</span>
            <button
              type="button"
              onClick={() => setAuthNotice(null)}
              className="text-xs font-medium text-[#6E655B] hover:text-[#2E2A25] cursor-pointer shrink-0 whitespace-nowrap"
            >
              Bezárás
            </button>
          </div>
        </div>
      )}

      {user && !user.emailVerified && (
        <div className="max-w-6xl mx-auto w-full px-4 sm:px-6 pt-3 sm:pt-4">
          <div className="bg-[#F3E9E2] border border-[#A6755D]/40 text-[#2E2A25] text-xs px-4 py-2.5 rounded-lg flex flex-wrap items-center justify-between gap-3">
            <span>
              Az e-mail-címed (<strong>{user.email}</strong>) még megerősítésre vár — a levélben
              lévő linkre kattintás után automatikusan aktiválódik a fiókod.
            </span>
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="underline font-medium text-[#8E614B] hover:text-[#2E2A25] cursor-pointer shrink-0 whitespace-nowrap"
            >
              Megerősítés ellenőrzése / újraküldés
            </button>
          </div>
        </div>
      )}

      <div className="flex-1">
        {screen === 'TITLE_MENU' && (
          <TitleView
            user={user}
            profile={profile}
            localStreak={localStats.streak}
            localBestScore={localStats.bestScore}
            muted={muted}
            onToggleMute={handleToggleMute}
            onStartGame={startNewRound}
            onOpenLeaderboard={() => setScreen('LEADERBOARD')}
            onSignIn={() => openAuthModal('login')}
          />
        )}

        {screen === 'PLAYING' && (
          <GameBoard
            puzzle={puzzle}
            muted={muted}
            onToggleMute={handleToggleMute}
            onFinishRound={handleFinishRound}
          />
        )}

        {screen === 'ROUND_SUMMARY' && (
          <RoundSummary
            puzzle={puzzle}
            solvedWords={lastSolved}
            user={user}
            profile={profile}
            savingResult={savingResult}
            saveMessage={saveMessage}
            onPlayAgain={startNewRound}
            onOpenLeaderboard={() => setScreen('LEADERBOARD')}
            onEnterRewardWorld={(promptData) => {
              setActiveWorldPrompt(promptData);
              setScreen('REWARD_WORLD');
            }}
            onSignIn={() => openAuthModal('login')}
          />
        )}

        {screen === 'REWARD_WORLD' && activeWorldPrompt && (
          <RewardWorldView
            promptData={activeWorldPrompt}
            solvedWords={lastSolved.map((w) => w.word)}
            score={lastSolved.reduce((sum, w) => sum + w.score, 0)}
            onExit={() => setScreen('ROUND_SUMMARY')}
          />
        )}

        {screen === 'LEADERBOARD' && (
          <LeaderboardView
            currentUserUid={user?.uid ?? null}
            onStartGame={startNewRound}
          />
        )}

        {screen === 'RULES' && <RulesView onStartGame={startNewRound} />}

        {screen === 'PRIVACY' && (
          <LegalView
            kind="privacy"
            onBack={() => navigateScreen('TITLE_MENU')}
            onSwitch={(target) => navigateScreen(target)}
          />
        )}

        {screen === 'TERMS' && (
          <LegalView
            kind="terms"
            onBack={() => navigateScreen('TITLE_MENU')}
            onSwitch={(target) => navigateScreen(target)}
          />
        )}
      </div>

      <AuthModal
        open={authModalOpen}
        initialMode={authModalMode}
        resetCode={resetCode}
        resetEmail={resetEmail}
        currentUser={user}
        onClose={() => setAuthModalOpen(false)}
        onVerifiedSuccess={handleVerifiedAuthSuccess}
        onPasswordResetDone={() => {
          setResetCode(null);
          setResetEmail(null);
        }}
        onOpenLegal={(target) => {
          setAuthModalOpen(false);
          navigateScreen(target);
        }}
      />

      <footer className="border-t border-[#DDD4C6] bg-[#F7F4EE] py-4 px-4 sm:px-6 text-xs text-[#6E655B]">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <span>Betűliget · Magyar szókirakó játék</span>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <button
              type="button"
              onClick={() => navigateScreen('PRIVACY')}
              className="hover:text-[#2E2A25] underline-offset-2 hover:underline cursor-pointer whitespace-nowrap"
            >
              Adatvédelmi tájékoztató
            </button>
            <button
              type="button"
              onClick={() => navigateScreen('TERMS')}
              className="hover:text-[#2E2A25] underline-offset-2 hover:underline cursor-pointer whitespace-nowrap"
            >
              Felhasználási feltételek
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BetuligetApp />
    </ErrorBoundary>
  );
}
