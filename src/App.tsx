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
import { WordleGame } from './components/WordleGame';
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
  LexiconMode,
  RoundCompletionPayload,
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
  const [lexiconMode, setLexiconMode] = useState<LexiconMode>('standard');
  const [puzzle, setPuzzle] = useState<RoundPuzzle>(() => generateRoundPuzzle([], 'standard'));
  const [lastOfficialSolved, setLastOfficialSolved] = useState<SolvedWord[]>([]);
  const [lastOvertimeSolved, setLastOvertimeSolved] = useState<SolvedWord[]>([]);
  const [savingResult, setSavingResult] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [activeWorldPrompt, setActiveWorldPrompt] = useState<WorldPromptData | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register' | 'reset'>('login');
  const [resetCode, setResetCode] = useState<string | null>(null);
  const [resetEmail, setResetEmail] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const recentAnchorsRef = useRef<{ standard: string[]; dialect: string[] }>({
    standard: [],
    dialect: [],
  });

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
      if (nextUser) {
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

  const openAuthModal = useCallback((mode: 'login' | 'register' = 'login') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  }, []);

  const handleVerifiedAuthSuccess = useCallback(async (signedInUser: User) => {
    setUser(signedInUser);
    try {
      const loaded = await ensureUserProfile(signedInUser);
      setProfile(loaded);
    } catch (err) {
      console.error('Failed to load profile after sign-in:', err);
    }
  }, []);

  const handleSignOut = async () => {
    await signOutUser();
    setProfile(null);
  };

  const handleToggleMute = () => {
    setMuted(soundEngine.toggleMute());
  };

  const startNewRound = useCallback(
    (modeOverride?: LexiconMode) => {
      const activeMode = modeOverride ?? lexiconMode;
      const history = recentAnchorsRef.current[activeMode];
      const nextPuzzle = generateRoundPuzzle(history, activeMode);
      recentAnchorsRef.current[activeMode] = [
        nextPuzzle.anchorWord.toLocaleLowerCase('hu-HU'),
        ...history.slice(0, 12),
      ];
      setPuzzle(nextPuzzle);
      setLastOfficialSolved([]);
      setLastOvertimeSolved([]);
      setSaveMessage(null);
      setActiveWorldPrompt(null);
      setScreen('PLAYING');
    },
    [lexiconMode],
  );

  const handleFinishRound = useCallback(
    async (payload: RoundCompletionPayload) => {
      const { officialSolved, overtimeSolved, lexiconMode: finishedMode } = payload;
      setLastOfficialSolved(officialSolved);
      setLastOvertimeSolved(overtimeSolved);
      setScreen('ROUND_SUMMARY');

      // A tájszó kör nem módosítja a hivatalos köznyelvi Top 10 toplistát vagy napi sorozatot
      if (finishedMode !== 'standard') {
        setSaveMessage(null);
        return;
      }

      // Hivatalos eredmény kizárólag a 90 másodperces versenykör szavaiból
      const officialScore = officialSolved.reduce((sum, w) => sum + w.score, 0);
      const updatedLocal = updateLocalStats(officialScore);
      setLocalStats(updatedLocal);

      if (!user) {
        setSaveMessage(null);
        return;
      }

      const longest =
        officialSolved.length > 0
          ? [...officialSolved].sort((a, b) => b.word.length - a.word.length || b.score - a.score)[0]
          : null;
      const highest =
        officialSolved.length > 0
          ? [...officialSolved].sort((a, b) => b.score - a.score)[0]
          : null;

      setSavingResult(true);
      setSaveMessage(null);
      try {
        const res = await recordRoundResult(user, {
          score: officialScore,
          wordsCount: officialSolved.length,
          longestWord: longest?.word ?? '',
          highestWordScore: highest?.score ?? 0,
        });
        setProfile(res.profile);
        setSaveMessage(
          res.savedToLeaderboard
            ? `90 mp-es eredmény rögzítve a Top 10 toplistára · Aktuális napi sorozat: ${res.profile.currentStreak} nap.`
            : `Napi sorozat frissítve (${res.profile.currentStreak} nap). Legalább 1 versenyidőben kirakott szó szükséges a toplistához.`,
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

      <div className="flex-1">
        {screen === 'TITLE_MENU' && (
          <TitleView
            user={user}
            profile={profile}
            localStreak={localStats.streak}
            localBestScore={localStats.bestScore}
            lexiconMode={lexiconMode}
            onChangeLexiconMode={setLexiconMode}
            muted={muted}
            onToggleMute={handleToggleMute}
            onStartGame={() => startNewRound()}
            onStartWordle={() => setScreen('WORDLE')}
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

        {screen === 'WORDLE' && (
          <WordleGame
            lexiconMode={lexiconMode}
            onChangeLexiconMode={setLexiconMode}
            muted={muted}
            onToggleMute={handleToggleMute}
            onBackToMenu={() => navigateScreen('TITLE_MENU')}
          />
        )}

        {screen === 'ROUND_SUMMARY' && (
          <RoundSummary
            puzzle={puzzle}
            officialSolved={lastOfficialSolved}
            overtimeSolved={lastOvertimeSolved}
            user={user}
            profile={profile}
            savingResult={savingResult}
            saveMessage={saveMessage}
            onPlayAgain={() => startNewRound()}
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
            solvedWords={[...lastOfficialSolved, ...lastOvertimeSolved].map((w) => w.word)}
            score={lastOfficialSolved.reduce((sum, w) => sum + w.score, 0)}
            onExit={() => setScreen('ROUND_SUMMARY')}
          />
        )}

        {screen === 'LEADERBOARD' && (
          <LeaderboardView
            currentUserUid={user?.uid ?? null}
            onStartGame={() => startNewRound('standard')}
          />
        )}

        {screen === 'RULES' && (
          <RulesView
            onStartGame={() => startNewRound()}
            onStartWordle={() => setScreen('WORDLE')}
          />
        )}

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
          <span className="inline-flex items-center gap-1.5">
            <span>Betűliget · Magyar szókirakó és szókitaláló</span>
            {/* Playfully hidden subtle pine-needle & tiny star mark in the footer */}
            <svg
              viewBox="0 0 24 14"
              className="w-5 h-3 text-[#5D7357]/45 shrink-0"
              aria-hidden="true"
            >
              <path
                d="M2 10.5C6.5 8.2 10.5 6.8 15 6.4"
                stroke="currentColor"
                strokeWidth="1.15"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M5.5 8.8L4.2 5.4M8.6 7.6L7.4 4.1M11.6 6.8L10.7 3.6M7.2 8.2L9.8 10.6M10.4 7.3L13 9.7"
                stroke="currentColor"
                strokeWidth="0.95"
                strokeLinecap="round"
              />
              <path
                d="M19.8 3.2L20.4 5.2L22.4 5.8L20.4 6.4L19.8 8.4L19.2 6.4L17.2 5.8L19.2 5.2Z"
                fill="#A6755D"
                opacity="0.7"
              />
            </svg>
          </span>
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
