import type { User } from 'firebase/auth';
import type { GameScreen } from '../types/game';

interface TopBarProps {
  screen: GameScreen;
  user: User | null;
  authLoading: boolean;
  onNavigate: (target: 'TITLE_MENU' | 'WORDLE' | 'LEADERBOARD' | 'RULES') => void;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onSignOut: () => void;
}

export function TopBar({
  screen,
  user,
  authLoading,
  onNavigate,
  onOpenAuth,
  onSignOut,
}: TopBarProps) {
  const isPlayContext =
    screen === 'TITLE_MENU' ||
    screen === 'PLAYING' ||
    screen === 'ROUND_SUMMARY' ||
    screen === 'REWARD_WORLD';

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
            <rect width="64" height="64" rx="16" fill="#5D7357" />
            <path
              d="M20 18h12.5c5.8 0 9.5 2.9 9.5 7.4 0 3.3-2 5.7-5.1 6.6 3.9.8 6.4 3.5 6.4 7.3 0 5.1-4.1 8.7-10.3 8.7H20V18zm6.4 12.1h5.1c2.5 0 4.1-1.3 4.1-3.5 0-2.1-1.6-3.3-4.1-3.3h-5.1v6.8zm0 12.6h5.8c2.9 0 4.6-1.4 4.6-3.9 0-2.4-1.8-3.8-4.7-3.8h-5.7v7.7z"
              fill="#FCFBF8"
            />
            {/* Playfully hidden pine sprig + tiny winter star tucked into the emblem corner */}
            <path
              d="M42 18c3-3.5 7-5.5 11-6M45 15l1-4M48 13.5l3 2.5"
              stroke="#E8EDE5"
              strokeWidth="1.9"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M52 21l1 3 3 1-3 1-1 3-1-3-3-1 3-1 1-3z"
              fill="#F3E9E2"
              opacity="0.92"
            />
          </svg>
          <span>Betűliget</span>
        </button>

        <div className="flex items-center gap-2 shrink-0 md:order-3">
          {authLoading ? (
            <span className="text-xs text-[#6E655B] whitespace-nowrap shrink-0">Betöltés...</span>
          ) : user ? (
            <button
              type="button"
              onClick={onSignOut}
              title={`Bejelentkezve: ${user.displayName || user.email || 'Játékos'}`}
              className="px-3 sm:px-4 py-2 text-xs font-medium text-[#2E2A25] bg-[#EFEAE0] border border-[#DDD4C6] rounded-lg hover:bg-[#E7E0D3] transition-colors whitespace-nowrap shrink-0 cursor-pointer max-w-[160px] sm:max-w-[190px] truncate min-h-[38px]"
            >
              {user.displayName || user.email?.split('@')[0] || 'Játékos'} · Kilépés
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

        <nav className="w-full md:w-auto md:order-2 flex items-center justify-between md:justify-center gap-1.5 sm:gap-5 border-t border-[#EFEAE0] md:border-t-0 pt-2 md:pt-0 text-xs sm:text-sm font-medium text-[#6E655B]">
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
          <button
            type="button"
            onClick={() => onNavigate('LEADERBOARD')}
            className={`flex-1 md:flex-none py-1.5 md:py-1 text-center whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 min-h-[36px] ${
              screen === 'LEADERBOARD'
                ? 'text-[#2E2A25] border-[#5D7357]'
                : 'border-transparent hover:text-[#2E2A25]'
            }`}
          >
            Top 10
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
        </nav>
      </div>
    </header>
  );
}
