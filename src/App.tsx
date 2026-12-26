import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { AccountView } from './components/AccountView';
import { AdminView } from './components/AdminView';
import { AuthModal } from './components/AuthModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GameBoard } from './components/GameBoard';
import { LeaderboardView } from './components/LeaderboardView';
import { LegalView } from './components/LegalView';
import { RewardWorldView } from './components/RewardWorldView';
import { RoundSummary } from './components/RoundSummary';
import { RulesView } from './components/RulesView';
import { SeasonalBackdrop } from './components/SeasonalOverlay';
import { TitleView } from './components/TitleView';
import { TopBar } from './components/TopBar';
import { WordSeaGame } from './components/WordSeaGame';
import { WordleGame } from './components/WordleGame';
import { generateRoundPuzzle } from './data/hungarianLexicon';
import {
  auth,
  checkIsUserAdmin,
  ensureUserProfile,
  formatFirebaseAuthError,
  getLocalDayString,
  recordDailyGameStat,
  recordRoundResult,
  refreshCurrentUser,
  signOutUser,
  subscribeAppSettings,
  verifyEmailWithCode,
  verifyPasswordResetActionCode,
} from './firebase';
import {
  DEFAULT_APP_SETTINGS,
  type AppSettings,
  type GameScreen,
  type LexiconMode,
  type RoundCompletionPayload,
  type RoundPuzzle,
  type SolvedWord,
  type UserProfile,
  type WorldPromptData,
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
  const [isAdmin, setIsAdmin] = useState(false);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_APP_SETTINGS);
  const [dismissedAnnouncement, setDismissedAnnouncement] = useState<string | null>(null);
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
  const [leaderboardTab, setLeaderboardTab] = useState<'builder' | 'wordsea'>('builder');

  const recentAnchorsRef = useRef<{ standard: string[]; dialect: string[] }>({
    standard: [],
    dialect: [],
  });

  // Live subscription to single global settings/app document
  useEffect(() => {
    const unsub = subscribeAppSettings((next) => {
      setSettings(next);
    });
    return unsub;
  }, []);

  // Apply active seasonal theme on <html> for CSS custom property switching
  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
  }, [settings.theme]);

  // Keep lexiconMode safe if dialect mode is turned off by admin
  useEffect(() => {
    if (!settings.enableDialectMode && lexiconMode === 'dialect') {
      setLexiconMode('standard');
    }
  }, [lexiconMode, settings.enableDialectMode]);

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
          const [loaded, adminFlag] = await Promise.all([
            ensureUserProfile(nextUser),
            checkIsUserAdmin(nextUser),
          ]);
          setProfile(loaded);
          setIsAdmin(adminFlag);
        } catch (err) {
          console.error('Failed to load profile:', err);
          setIsAdmin(false);
        }
      } else {
        setProfile(null);
        setIsAdmin(false);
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
            const [loaded, adminFlag] = await Promise.all([
              ensureUserProfile(refreshed),
              checkIsUserAdmin(refreshed),
            ]);
            if (!cancelled) {
              setProfile(loaded);
              setIsAdmin(adminFlag);
            }
          }
          if (!cancelled) {
            setAuthNotice({
              kind: 'ok',
              text: 'Köszönjük! Az e-mail-címed megerősítése sikeres volt — minden funkció és jogosultság aktiválódott.',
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
            const [loaded, adminFlag] = await Promise.all([
              ensureUserProfile(refreshed),
              checkIsUserAdmin(refreshed),
            ]);
            setProfile(loaded);
            setIsAdmin(adminFlag);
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
      const [loaded, adminFlag] = await Promise.all([
        ensureUserProfile(signedInUser),
        checkIsUserAdmin(signedInUser),
      ]);
      setProfile(loaded);
      setIsAdmin(adminFlag);
    } catch (err) {
      console.error('Failed to load profile after sign-in:', err);
    }
  }, []);

  const handleSignOut = async () => {
    await signOutUser();
    setProfile(null);
    setIsAdmin(false);
    if (screen === 'ACCOUNT' || screen === 'ADMIN') {
      setScreen('TITLE_MENU');
    }
  };

  const handleAccountDeleted = () => {
    setUser(null);
    setProfile(null);
    setIsAdmin(false);
    setLocalStats({ streak: 0, lastDay: '', bestScore: 0 });
    setScreen('TITLE_MENU');
    setAuthNotice({
      kind: 'ok',
      text: 'A fiókod, a profilod és az összes korábbi toplista-bejegyzésed véglegesen törlődött.',
    });
  };

  const handleToggleMute = () => {
    setMuted(soundEngine.toggleMute());
  };

  const startNewRound = useCallback(
    (modeOverride?: LexiconMode) => {
      if (!settings.enableWordBuilder) {
        if (settings.enableWordle) setScreen('WORDLE');
        return;
      }
      const requested = modeOverride ?? lexiconMode;
      const activeMode: LexiconMode = settings.enableDialectMode ? requested : 'standard';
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
    [lexiconMode, settings.enableDialectMode, settings.enableWordBuilder, settings.enableWordle],
  );

  const handleFinishRound = useCallback(
    async (payload: RoundCompletionPayload) => {
      const { officialSolved, overtimeSolved, lexiconMode: finishedMode } = payload;
      setLastOfficialSolved(officialSolved);
      setLastOvertimeSolved(overtimeSolved);
      setScreen('ROUND_SUMMARY');

      const officialScore = officialSolved.reduce((sum, w) => sum + w.score, 0);

      void recordDailyGameStat({
        game: 'builder',
        score: officialScore,
        isGuest: !user,
      });

      if (finishedMode !== 'standard') {
        setSaveMessage(null);
        return;
      }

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
            ? `${settings.roundSeconds} mp-es eredmény rögzítve a Top ${settings.leaderboardLimit} toplistára · Aktuális napi sorozat: ${res.profile.currentStreak} nap.`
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
    [settings.leaderboardLimit, settings.roundSeconds, user],
  );

  // Strictly pause seasonal particle backdrop during active gameplay on ALL platforms
  const isActiveGameplay = screen === 'PLAYING' || screen === 'WORDLE' || screen === 'WORD_SEA';
  const showAnnouncement =
    settings.announcementEnabled &&
    settings.announcementText.trim().length > 0 &&
    dismissedAnnouncement !== settings.announcementText.trim();
  const isMaintenanceBlocked =
    settings.maintenanceMode &&
    !isAdmin &&
    screen !== 'PRIVACY' &&
    screen !== 'TERMS' &&
    screen !== 'ACCOUNT';

  return (
    <div className="min-h-screen bg-[#F7F4EE] text-[#2E2A25] flex flex-col relative">
      {/* Strictly behind all interactive UI (z-0, pointer-events-none), disabled during active rounds */}
      <SeasonalBackdrop
        theme={settings.theme}
        enabled={settings.effectsEnabled}
        active={!isActiveGameplay}
      />

      <TopBar
        screen={screen}
        user={user}
        displayName={profile?.displayName}
        authLoading={authLoading}
        isAdmin={isAdmin}
        theme={settings.theme}
        effectsEnabled={settings.effectsEnabled}
        enableWordBuilder={settings.enableWordBuilder}
        enableWordle={settings.enableWordle}
        enableWordSea={settings.enableWordSea}
        leaderboardLimit={settings.leaderboardLimit}
        onNavigate={(target) => navigateScreen(target)}
        onOpenAuth={openAuthModal}
      />

      {showAnnouncement && (
        <div className="max-w-6xl mx-auto w-full px-4 sm:px-6 pt-5 sm:pt-6 relative z-10">
          <div className="text-xs px-4 py-2.5 rounded-lg flex items-center justify-between gap-4 border bg-[#F3E9E2] border-[#A6755D]/40 text-[#2E2A25]">
            <span>{settings.announcementText}</span>
            <button
              type="button"
              onClick={() => setDismissedAnnouncement(settings.announcementText.trim())}
              className="text-xs font-medium text-[#6E655B] hover:text-[#2E2A25] cursor-pointer shrink-0 whitespace-nowrap"
            >
              Bezárás
            </button>
          </div>
        </div>
      )}

      {authNotice && (
        <div className="max-w-6xl mx-auto w-full px-4 sm:px-6 pt-4 relative z-10">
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

      <div className="flex-1 relative z-10">
        {isMaintenanceBlocked ? (
          <main className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
            <div className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-8 text-center space-y-4">
              <h1 className="font-display text-3xl font-semibold text-[#2E2A25]">
                Rövid karbantartás
              </h1>
              <p className="text-sm leading-relaxed text-[#6E655B]">
                A Betűliget jelenleg frissítés alatt áll, hamarosan visszatérünk. Köszönjük a
                türelmedet!
              </p>
              {!user && (
                <button
                  type="button"
                  onClick={() => openAuthModal('login')}
                  className="px-4 py-2.5 min-h-[44px] text-xs font-medium text-[#2E2A25] bg-[#EFEAE0] border border-[#DDD4C6] rounded-lg hover:opacity-90 cursor-pointer"
                >
                  Admin belépés
                </button>
              )}
            </div>
          </main>
        ) : (
          <>
            {screen === 'TITLE_MENU' && (
              <TitleView
                user={user}
                profile={profile}
                localStreak={localStats.streak}
                localBestScore={localStats.bestScore}
                lexiconMode={lexiconMode}
                onChangeLexiconMode={setLexiconMode}
                theme={settings.theme}
                roundSeconds={settings.roundSeconds}
                leaderboardLimit={settings.leaderboardLimit}
                enableWordBuilder={settings.enableWordBuilder}
                enableWordle={settings.enableWordle}
                enableWordSea={settings.enableWordSea}
                enableDialectMode={settings.enableDialectMode}
                enableOvertime={settings.enableOvertime}
                muted={muted}
                onToggleMute={handleToggleMute}
                onStartGame={() => startNewRound()}
                onStartWordle={() => setScreen('WORDLE')}
                onStartWordSea={() => navigateScreen('WORD_SEA')}
                onOpenLeaderboard={() => {
                  setLeaderboardTab('builder');
                  navigateScreen('LEADERBOARD');
                }}
                onSignIn={() => openAuthModal('login')}
              />
            )}

            {screen === 'PLAYING' && (
              <GameBoard
                puzzle={puzzle}
                roundSeconds={settings.roundSeconds}
                enableOvertime={settings.enableOvertime}
                muted={muted}
                onToggleMute={handleToggleMute}
                onFinishRound={handleFinishRound}
              />
            )}

            {screen === 'WORDLE' && (
              <WordleGame
                lexiconMode={settings.enableDialectMode ? lexiconMode : 'standard'}
                onChangeLexiconMode={setLexiconMode}
                enableDialectMode={settings.enableDialectMode}
                dailyLimit={settings.wordleDailyLimit}
                isSignedIn={Boolean(user)}
                muted={muted}
                onToggleMute={handleToggleMute}
                onBackToMenu={() => navigateScreen('TITLE_MENU')}
              />
            )}

            {screen === 'WORD_SEA' && (
              <WordSeaGame
                lexiconMode={settings.enableDialectMode ? lexiconMode : 'standard'}
                onChangeLexiconMode={setLexiconMode}
                enableDialectMode={settings.enableDialectMode}
                enableOvertime={settings.enableOvertime}
                leaderboardLimit={settings.leaderboardLimit}
                user={user}
                muted={muted}
                onToggleMute={handleToggleMute}
                onBackToMenu={() => navigateScreen('TITLE_MENU')}
                onOpenWordSeaLeaderboard={() => {
                  setLeaderboardTab('wordsea');
                  navigateScreen('LEADERBOARD');
                }}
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
                onOpenLeaderboard={() => {
                  setLeaderboardTab('builder');
                  navigateScreen('LEADERBOARD');
                }}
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
                maxLimit={settings.leaderboardLimit}
                roundSeconds={settings.roundSeconds}
                initialTab={leaderboardTab}
                onStartGame={() => startNewRound('standard')}
                onStartWordSea={() => navigateScreen('WORD_SEA')}
              />
            )}

            {screen === 'RULES' && (
              <RulesView
                roundSeconds={settings.roundSeconds}
                leaderboardLimit={settings.leaderboardLimit}
                wordleDailyLimit={settings.wordleDailyLimit}
                onStartGame={() => startNewRound()}
                onStartWordle={() => setScreen('WORDLE')}
                onStartWordSea={
                  settings.enableWordSea ? () => navigateScreen('WORD_SEA') : undefined
                }
              />
            )}

            {screen === 'ACCOUNT' && user && (
              <AccountView
                user={user}
                profile={profile}
                roundSeconds={settings.roundSeconds}
                isAdmin={isAdmin}
                onProfileUpdated={(updated) => setProfile(updated)}
                onOpenAdmin={() => navigateScreen('ADMIN')}
                onSignOut={handleSignOut}
                onAccountDeleted={handleAccountDeleted}
              />
            )}

            {screen === 'ACCOUNT' && !user && (
              <main className="max-w-xl mx-auto px-4 sm:px-6 py-12">
                <div className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-8 text-center space-y-4">
                  <h1 className="font-display text-2xl font-semibold text-[#2E2A25]">
                    Fiókkezelés
                  </h1>
                  <p className="text-sm text-[#6E655B]">
                    A beceneved módosításához, a statisztikáid megtekintéséhez vagy a fiókod
                    törléséhez jelentkezz be.
                  </p>
                  <button
                    type="button"
                    onClick={() => openAuthModal('login')}
                    className="px-5 py-2.5 min-h-[44px] text-sm font-semibold text-[#FCFBF8] bg-[#5D7357] rounded-lg hover:bg-[#465941] cursor-pointer"
                  >
                    Belépés / Regisztráció
                  </button>
                </div>
              </main>
            )}

            {screen === 'ADMIN' && user && (
              <AdminView
                user={user}
                isAdmin={isAdmin}
                settings={settings}
                onSettingsSaved={(next) => setSettings(next)}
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
          </>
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

      <footer className="border-t border-[#DDD4C6] bg-[#F7F4EE] py-4 px-4 sm:px-6 text-xs text-[#6E655B] relative z-10">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <span className="inline-flex items-center gap-2">
            <span>
              Betűliget · Magyar szókirakó és szókitaláló
              {settings.theme === 'christmas' ? ' · Boldog karácsonyt!' : ''}
              {settings.theme === 'new_year' ? ' · Boldog új évet!' : ''}
              {settings.theme === 'easter' ? ' · Kellemes húsvétot!' : ''}
            </span>
            {settings.theme === 'christmas' && (
              <svg viewBox="0 0 28 16" className="w-6 h-3.5 shrink-0" aria-hidden="true">
                <path
                  d="M2 11C7 8.5 11.5 7 16.5 6.6"
                  stroke="#234737"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M6 9L4.5 5.2M9.5 7.8L8.2 4M13 6.8L12 3.4M8 8.4L10.8 11M11.6 7.4L14.2 10"
                  stroke="#2E5945"
                  strokeWidth="1.1"
                  strokeLinecap="round"
                />
                <circle cx="16.5" cy="6.6" r="1.8" fill="#9E342D" />
                <path
                  d="M22.5 3.4L23.2 5.6L25.4 6.3L23.2 7L22.5 9.2L21.8 7L19.6 6.3L21.8 5.6Z"
                  fill="#C69644"
                />
              </svg>
            )}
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
