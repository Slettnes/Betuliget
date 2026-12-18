import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { AuthModal } from './components/AuthModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GameBoard } from './components/GameBoard';
import { LeaderboardView } from './components/LeaderboardView';
import { RewardWorldView } from './components/RewardWorldView';
import { RoundSummary } from './components/RoundSummary';
import { RulesView } from './components/RulesView';
import { TitleView } from './components/TitleView';
import { TopBar } from './components/TopBar';
import { generateRoundPuzzle } from './data/hungarianLexicon';
import {
  auth,
  ensureUserProfile,
  getLocalDayString,
  recordRoundResult,
  signOutUser,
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
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');

  const recentAnchorsRef = useRef<string[]>([]);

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

      {user && !user.emailVerified && (
        <div className="max-w-6xl mx-auto w-full px-6 pt-4">
          <div className="bg-[#F3E9E2] border border-[#A6755D]/40 text-[#2E2A25] text-xs px-4 py-2.5 rounded-lg flex flex-wrap items-center justify-between gap-4">
            <span>
              Az e-mail-címed (<strong>{user.email}</strong>) még megerősítésre vár — a kiküldött
              linkre kattintás után tudod menteni az eredményeidet a toplistára.
            </span>
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="underline font-medium text-[#8E614B] hover:text-[#2E2A25] cursor-pointer shrink-0"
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
      </div>

      <AuthModal
        open={authModalOpen}
        initialMode={authModalMode}
        currentUser={user}
        onClose={() => setAuthModalOpen(false)}
        onVerifiedSuccess={handleVerifiedAuthSuccess}
      />

      <footer className="border-t border-[#DDD4C6] bg-[#F7F4EE] py-5 px-6 text-xs text-[#6E655B]">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <span>Betűliget · Magyar szókirakó játék</span>
          <span>60 másodperces körök · Nehézségi pontozás · Napi sorozat</span>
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
