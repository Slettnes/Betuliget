import type { User } from 'firebase/auth';
import type { GameScreen } from '../types/game';

interface TopBarProps {
  screen: GameScreen;
  user: User | null;
  authLoading: boolean;
  onNavigate: (target: 'TITLE_MENU' | 'LEADERBOARD' | 'RULES') => void;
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
    screen === 'TITLE_MENU' || screen === 'PLAYING' || screen === 'ROUND_SUMMARY' || screen === 'REWARD_WORLD';

  return (
    <header className="w-full border-b border-[#DDD4C6] bg-[#F7F4EE]/95 backdrop-blur-sm">
      <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => onNavigate('TITLE_MENU')}
          className="font-display text-xl font-semibold tracking-tight text-[#2E2A25] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#5D7357] rounded"
        >
          Betűliget
        </button>

        <nav className="flex items-center gap-6 text-sm font-medium text-[#6E655B]">
          <button
            type="button"
            onClick={() => onNavigate('TITLE_MENU')}
            className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
              isPlayContext
                ? 'text-[#2E2A25] border-[#5D7357]'
                : 'border-transparent hover:text-[#2E2A25]'
            }`}
          >
            Játék
          </button>
          <button
            type="button"
            onClick={() => onNavigate('LEADERBOARD')}
            className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
              screen === 'LEADERBOARD'
                ? 'text-[#2E2A25] border-[#5D7357]'
                : 'border-transparent hover:text-[#2E2A25]'
            }`}
          >
            Toplista
          </button>
          <button
            type="button"
            onClick={() => onNavigate('RULES')}
            className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
              screen === 'RULES'
                ? 'text-[#2E2A25] border-[#5D7357]'
                : 'border-transparent hover:text-[#2E2A25]'
            }`}
          >
            Szabályok
          </button>
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          {authLoading ? (
            <span className="text-xs text-[#6E655B] whitespace-nowrap shrink-0">
              Betöltés...
            </span>
          ) : user ? (
            <>
              {!user.emailVerified && (
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="px-3 py-2 text-xs font-medium text-[#A6755D] bg-[#F3E9E2] border border-[#A6755D]/40 rounded-lg hover:bg-[#EBDDD3] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  E-mail megerősítése
                </button>
              )}
              <button
                type="button"
                onClick={onSignOut}
                title={`Bejelentkezve: ${user.displayName || user.email || 'Játékos'}`}
                className="px-4 py-2 text-xs font-medium text-[#2E2A25] bg-[#EFEAE0] border border-[#DDD4C6] rounded-lg hover:bg-[#E7E0D3] transition-colors whitespace-nowrap shrink-0 cursor-pointer max-w-[190px] truncate"
              >
                {user.displayName || user.email?.split('@')[0] || 'Játékos'} · Kilépés
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="px-4 py-2 text-xs font-medium text-[#FCFBF8] bg-[#5D7357] rounded-lg hover:bg-[#465941] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Belépés / Regisztráció
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
