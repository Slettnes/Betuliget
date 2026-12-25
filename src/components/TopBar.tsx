import type { User } from 'firebase/auth';
import type { GameScreen, SeasonTheme } from '../types/game';
import { SeasonalGarland } from './SeasonalOverlay';

interface TopBarProps {
  screen: GameScreen;
  user: User | null;
  displayName?: string | null;
  authLoading: boolean;
  isAdmin: boolean;
  theme: SeasonTheme;
  effectsEnabled: boolean;
  enableWordBuilder: boolean;
  enableWordle: boolean;
  enableWordSea: boolean;
  leaderboardLimit: number;
  onNavigate: (
    target: 'TITLE_MENU' | 'WORDLE' | 'WORD_SEA' | 'LEADERBOARD' | 'RULES' | 'ACCOUNT' | 'ADMIN',
  ) => void;
  onOpenAuth: (mode?: 'login' | 'register') => void;
}

export function TopBar({
  screen,
  user,
  displayName,
  authLoading,
  isAdmin,
  theme,
  effectsEnabled,
  enableWordBuilder,
  enableWordle,
  enableWordSea,
  leaderboardLimit,
  onNavigate,
  onOpenAuth,
}: TopBarProps) {
  const isPlayContext =
    screen === 'TITLE_MENU' ||
    screen === 'PLAYING' ||
    screen === 'ROUND_SUMMARY' ||
    screen === 'REWARD_WORLD';
  const isActiveGame = screen === 'PLAYING' || screen === 'WORDLE' || screen === 'WORD_SEA';
  const shownName = displayName || user?.displayName || user?.email?.split('@')[0] || 'Fiókom';

  return (
    <header className="w-full border-b border-[#DDD4C6] bg-[#F7F4EE]/95 backdrop-blur-sm sticky top-0 z-30">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2.5 sm:py-4 flex flex-wrap md:flex-nowrap items-center justify-between gap-x-4 gap-y-2 md:gap-8">
        <button
          type="button"
          onClick={() => onNavigate('TITLE_MENU')}
          className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[#2E2A25] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#5D7357] rounded flex items-center gap-2 min-h-[40px]"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 64 64"
            className="w-6 h-6 sm:w-7 sm:h-7 shrink-0 rounded-md"
            aria-hidden="true"
          >
            <rect
              width="64"
              height="64"
              rx="16"
              fill={
                theme === 'christmas'
                  ? '#234737'
                  : theme === 'new_year'
                    ? '#263549'
                    : theme === 'easter'
                      ? '#486C4F'
                      : '#5D7357'
              }
            />
            <path
              d="M20 18h12.5c5.8 0 9.5 2.9 9.5 7.4 0 3.3-2 5.7-5.1 6.6 3.9.8 6.4 3.5 6.4 7.3 0 5.1-4.1 8.7-10.3 8.7H20V18zm6.4 12.1h5.1c2.5 0 4.1-1.3 4.1-3.5 0-2.1-1.6-3.3-4.1-3.3h-5.1v6.8zm0 12.6h5.8c2.9 0 4.6-1.4 4.6-3.9 0-2.4-1.8-3.8-4.7-3.8h-5.7v7.7z"
              fill="#FCFBF8"
            />
            {theme === 'christmas' && (
              <>
                <path
                  d="M40 16c4-4 9-6 15-7M44 13l1-5M48 11.5l3 3.5"
                  stroke="#E8EDE5"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  fill="none"
                />
                <circle cx="51" cy="14" r="3" fill="#B54138" />
                <circle cx="54.5" cy="17.2" r="2.6" fill="#C69644" />
                <path
                  d="M52 24l1.2 3.2 3.2 1.2-3.2 1.2-1.2 3.2-1.2-3.2-3.2-1.2 3.2-1.2L52 24z"
                  fill="#F8E3A3"
                />
              </>
            )}
            {theme === 'new_year' && (
              <path
                d="M51 11l1.6 4.2 4.2 1.6-4.2 1.6L51 22.6l-1.6-4.2-4.2-1.6 4.2-1.6L51 11z"
                fill="#E8C97A"
              />
            )}
            {theme === 'easter' && (
              <g>
                <circle cx="51" cy="15" r="4" fill="#E8B8AC" />
                <circle cx="51" cy="15" r="1.6" fill="#FCFDF9" />
              </g>
            )}
          </svg>
          <span>Betűliget</span>
        </button>

        <div className="flex items-center gap-2 shrink-0 md:order-3">
          {authLoading ? (
            <span className="text-xs text-[#6E655B] whitespace-nowrap shrink-0">Betöltés...</span>
          ) : user ? (
            <button
              type="button"
              onClick={() => onNavigate('ACCOUNT')}
              title={`Fiókom: ${shownName}`}
              className={`px-3 sm:px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer max-w-[155px] sm:max-w-[190px] truncate min-h-[38px] border ${
                screen === 'ACCOUNT'
                  ? 'bg-[#5D7357] text-[#FCFBF8] border-[#5D7357]'
                  : 'text-[#2E2A25] bg-[#EFEAE0] border-[#DDD4C6] hover:opacity-90'
              }`}
            >
              {shownName}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="px-3.5 sm:px-4 py-2 text-xs font-medium text-[#FCFBF8] bg-[#5D7357] rounded-lg hover:bg-[#465941] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px]"
            >
              <span className="sm:hidden">Belépés</span>
              <span className="hidden sm:inline">Belépés / Regisztráció</span>
            </button>
          )}
        </div>

        <nav className="w-full md:w-auto md:order-2 flex items-center justify-between md:justify-center gap-1.5 sm:gap-5 border-t border-[#EFEAE0] md:border-t-0 pt-2 md:pt-0 text-xs sm:text-sm font-medium text-[#6E655B] overflow-x-auto">
          {enableWordBuilder && (
            <button
              type="button"
              onClick={() => onNavigate('TITLE_MENU')}
              className={`flex-1 md:flex-none py-1.5 md:py-1 text-center whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 min-h-[36px] ${
                isPlayContext
                  ? 'text-[#2E2A25] border-[#5D7357]'
                  : 'border-transparent hover:text-[#2E2A25]'
              }`}
            >
              Szókirakó
            </button>
          )}
          {enableWordle && (
            <button
              type="button"
              onClick={() => onNavigate('WORDLE')}
              className={`flex-1 md:flex-none py-1.5 md:py-1 text-center whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 min-h-[36px] ${
                screen === 'WORDLE'
                  ? 'text-[#2E2A25] border-[#5D7357]'
                  : 'border-transparent hover:text-[#2E2A25]'
              }`}
            >
              Szókitaláló
            </button>
          )}
          {enableWordSea && (
            <button
              type="button"
              onClick={() => onNavigate('WORD_SEA')}
              className={`flex-1 md:flex-none py-1.5 md:py-1 text-center whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 min-h-[36px] ${
                screen === 'WORD_SEA'
                  ? 'text-[#2E2A25] border-[#5D7357]'
                  : 'border-transparent hover:text-[#2E2A25]'
              }`}
            >
              Szótenger
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('LEADERBOARD')}
            className={`flex-1 md:flex-none py-1.5 md:py-1 text-center whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 min-h-[36px] ${
              screen === 'LEADERBOARD'
                ? 'text-[#2E2A25] border-[#5D7357]'
                : 'border-transparent hover:text-[#2E2A25]'
            }`}
          >
            Top {leaderboardLimit}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('RULES')}
            className={`flex-1 md:flex-none py-1.5 md:py-1 text-center whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 min-h-[36px] ${
              screen === 'RULES'
                ? 'text-[#2E2A25] border-[#5D7357]'
                : 'border-transparent hover:text-[#2E2A25]'
            }`}
          >
            Szabályok
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => onNavigate('ADMIN')}
              className={`flex-1 md:flex-none py-1.5 md:py-1 text-center whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 min-h-[36px] ${
                screen === 'ADMIN'
                  ? 'text-[#2E2A25] border-[#5D7357]'
                  : 'border-transparent hover:text-[#2E2A25]'
              }`}
            >
              Admin
            </button>
          )}
        </nav>
      </div>
      <SeasonalGarland theme={theme} animateLights={effectsEnabled && !isActiveGame} />
    </header>
  );
}
