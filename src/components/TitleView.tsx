import { useState } from 'react';
import { Compass, Grid3X3, Play, Trophy, Volume2, VolumeX } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { LexiconMode, SeasonTheme, UserProfile } from '../types/game';
import heroMeadowImg from '../assets/images/betuliget_hero_meadow_1797589399083.jpg';
import groveEmblemImg from '../assets/images/betuliget_grove_emblem_1797589398675.jpg';

interface TitleViewProps {
  user: User | null;
  profile: UserProfile | null;
  localStreak: number;
  localBestScore: number;
  lexiconMode: LexiconMode;
  onChangeLexiconMode: (mode: LexiconMode) => void;
  theme: SeasonTheme;
  roundSeconds: number;
  leaderboardLimit: number;
  enableWordBuilder: boolean;
  enableWordle: boolean;
  enableWordSea: boolean;
  enableDialectMode: boolean;
  enableOvertime: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onStartGame: () => void;
  onStartWordle: () => void;
  onStartWordSea: () => void;
  onOpenLeaderboard: () => void;
  onSignIn: () => void;
}

const SEASONAL_GREETING: Record<SeasonTheme, string | null> = {
  christmas: 'Békés, meghitt ünnepeket a Betűligetben!',
  new_year: 'Sikeres, szavakban gazdag új évet kívánunk!',
  easter: 'Kellemes tavaszi ünnepeket a ligetben!',
  default: null,
};

export function TitleView({
  user,
  profile,
  localStreak,
  localBestScore,
  lexiconMode,
  onChangeLexiconMode,
  theme,
  roundSeconds,
  leaderboardLimit,
  enableWordBuilder,
  enableWordle,
  enableWordSea,
  enableDialectMode,
  enableOvertime,
  muted,
  onToggleMute,
  onStartGame,
  onStartWordle,
  onStartWordSea,
  onOpenLeaderboard,
  onSignIn,
}: TitleViewProps) {
  const [heroError, setHeroError] = useState(false);
  const [emblemError, setEmblemError] = useState(false);

  const activeStreak = user && profile ? profile.currentStreak : localStreak;
  const activeBest = user && profile ? profile.bestScore : localBestScore;
  const totalGames = user && profile ? profile.totalGames : 0;
  const effectiveMode: LexiconMode = enableDialectMode ? lexiconMode : 'standard';
  const greeting = SEASONAL_GREETING[theme];

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6 sm:space-y-10 relative z-10">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 items-stretch">
        <div
          className={`lg:col-span-6 relative flex flex-col justify-between bg-[#FCFBF8] border rounded-xl p-5 sm:p-8 space-y-5 sm:space-y-6 overflow-hidden ${
            theme === 'christmas' ? 'border-[#C69644]/55' : 'border-[#DDD4C6]'
          }`}
        >
          {/* Rich festive corner artwork tailored to active seasonal theme */}
          {theme === 'christmas' && (
            <svg
              viewBox="0 0 180 120"
              className="w-40 sm:w-48 h-28 sm:h-32 absolute -top-2 -right-2 pointer-events-none select-none opacity-95"
              aria-hidden="true"
            >
              {/* Lush pine bough arc */}
              <path
                d="M180 14 C142 20, 114 34, 88 58"
                stroke="#234737"
                strokeWidth="4"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M172 16 l-14 -10 M162 20 l-4 15 M152 24 l-16 -7 M142 28 l-2 15 M132 34 l-15 -6 M122 39 l-1 14 M112 45 l-14 -4 M102 51 l1 12"
                stroke="#2E5945"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              <path
                d="M166 18 l-12 -5 M146 27 l-11 -4 M126 37 l-11 -3"
                stroke="#43755D"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              {/* Warm hanging gold ornament */}
              <line x1="146" y1="26" x2="146" y2="54" stroke="#C69644" strokeWidth="1.2" />
              <rect x="143" y="53" width="6" height="4" rx="1" fill="#C69644" />
              <circle cx="146" cy="68" r="12" fill="#9E342D" />
              <circle cx="142" cy="64" r="3.4" fill="#FCF9F2" opacity="0.28" />
              <path
                d="M135 69 Q146 74 157 69"
                stroke="#F8E3A3"
                strokeWidth="1.3"
                fill="none"
                opacity="0.7"
              />
              {/* Second smaller brushed gold bauble */}
              <line x1="116" y1="44" x2="116" y2="66" stroke="#C69644" strokeWidth="1.1" />
              <circle cx="116" cy="74" r="8" fill="#C69644" />
              <circle cx="113" cy="71" r="2.2" fill="#FFFDF5" opacity="0.45" />
              {/* Cranberry holly berries */}
              <circle cx="164" cy="24" r="3.8" fill="#9E342D" />
              <circle cx="158" cy="28" r="3.3" fill="#B54138" />
              <circle cx="167" cy="30" r="3.1" fill="#9E342D" />
              {/* Warm glowing Christmas stars */}
              <path
                d="M72 22 l2.2 6.8 6.8 2.2 -6.8 2.2 -2.2 6.8 -2.2 -6.8 -6.8 -2.2 6.8 -2.2z"
                fill="#C69644"
                opacity="0.85"
              />
              <path
                d="M94 14 l1.4 4.2 4.2 1.4 -4.2 1.4 -1.4 4.2 -1.4 -4.2 -4.2 -1.4 4.2 -1.4z"
                fill="#C69644"
                opacity="0.58"
              />
            </svg>
          )}

          {theme === 'new_year' && (
            <svg
              viewBox="0 0 150 95"
              className="w-36 h-24 absolute top-1 right-1 pointer-events-none select-none opacity-85"
              aria-hidden="true"
            >
              <path
                d="M114 22 l2.5 8 8 2.5 -8 2.5 -2.5 8 -2.5 -8 -8 -2.5 8 -2.5z"
                fill="#C29A48"
              />
              <path
                d="M84 16 l1.6 4.8 4.8 1.6 -4.8 1.6 -1.6 4.8 -1.6 -4.8 -4.8 -1.6 4.8 -1.6z"
                fill="#263549"
                opacity="0.55"
              />
              <circle cx="132" cy="48" r="3" fill="#C29A48" opacity="0.65" />
              <circle cx="96" cy="42" r="2.2" fill="#C29A48" opacity="0.5" />
            </svg>
          )}

          {theme === 'easter' && (
            <svg
              viewBox="0 0 160 100"
              className="w-36 h-24 absolute top-0 right-1 pointer-events-none select-none opacity-85"
              aria-hidden="true"
            >
              <path
                d="M156 16 C128 24, 106 36, 86 52"
                stroke="#486C4F"
                strokeWidth="2.5"
                strokeLinecap="round"
                fill="none"
              />
              <circle cx="136" cy="24" r="6" fill="#E8B8AC" />
              <circle cx="136" cy="24" r="2.3" fill="#FCFDF9" />
              <circle cx="110" cy="36" r="5" fill="#F4E3B4" />
              <circle cx="110" cy="36" r="2" fill="#FCFDF9" />
              <circle cx="94" cy="47" r="4.2" fill="#E8B8AC" />
            </svg>
          )}

          <div className="space-y-3 sm:space-y-4 relative">
            <div className="flex items-center justify-between gap-3">
              <div className="space-y-1 pr-2">
                {greeting && (
                  <p className="text-xs font-semibold tracking-wide text-[#A6755D]">
                    {greeting}
                  </p>
                )}
                <p className="text-xs font-medium tracking-wide text-[#6E655B]">
                  Szókirakó ({roundSeconds} mp) · Szókitaláló (5 betű) · Szótenger (7×7)
                </p>
              </div>
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? 'Hangok bekapcsolása' : 'Hangok némítása'}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#6E655B] hover:text-[#2E2A25] bg-[#EFEAE0] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px]"
              >
                {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">{muted ? 'Némítva' : 'Hang bekapcsolva'}</span>
              </button>
            </div>

            <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-[#2E2A25] leading-tight text-balance">
              Rakj ki magyar szavakat a liget csendjében.
            </h1>

            <p className="text-sm sm:text-base leading-relaxed text-[#6E655B] max-w-[60ch]">
              Három játékmód vár: {roundSeconds} mp-es 8 betűs Szókirakó, 5 betűs Szókitaláló
              (kettős mássalhangzókkal) és a 7×7-es, 8 irányú Szótenger
              {enableDialectMode ? ' — akár magyar tájszavakkal is' : ''}.
            </p>
          </div>

          <div className="space-y-5 pt-2 relative">
            {/* Lexicon Mode Selector */}
            {enableDialectMode && (
              <div className="border-t border-[#EFEAE0] pt-4 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <span className="block text-xs font-medium text-[#2E2A25]">Szótár mód</span>
                  <span className="block text-[11px] text-[#6E655B]">
                    {effectiveMode === 'dialect'
                      ? 'Mindhárom játékban csak tájszavak — jelentésmagyarázattal a végén'
                      : `Teljes köznyelvi (ÉKsz.) szókincs, hivatalos Top ${leaderboardLimit} toplistával`}
                  </span>
                </div>

                <div
                  role="group"
                  aria-label="Szótár mód választása"
                  className="inline-flex items-center gap-0.5 p-1 bg-[#EFEAE0] border border-[#DDD4C6]/80 rounded-lg shrink-0"
                >
                  <button
                    type="button"
                    onClick={() => onChangeLexiconMode('standard')}
                    aria-pressed={effectiveMode === 'standard'}
                    className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      effectiveMode === 'standard'
                        ? 'bg-[#FCFBF8] text-[#2E2A25] shadow-xs'
                        : 'text-[#6E655B] hover:text-[#2E2A25]'
                    }`}
                  >
                    Köznyelvi (ÉKsz.)
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeLexiconMode('dialect')}
                    aria-pressed={effectiveMode === 'dialect'}
                    className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      effectiveMode === 'dialect'
                        ? 'bg-[#FCFBF8] text-[#2E2A25] shadow-xs'
                        : 'text-[#6E655B] hover:text-[#2E2A25]'
                    }`}
                  >
                    Csak tájszavak
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 text-sm text-[#6E655B] tabular-nums border-t border-[#EFEAE0] pt-4">
              <span>
                Napi sorozat:{' '}
                <strong className="font-semibold text-[#2E2A25]">{activeStreak} nap</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Egyéni csúcs:{' '}
                <strong className="font-semibold text-[#2E2A25]">{activeBest} pont</strong>
              </span>
              {user && profile && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    Lejátszott körök:{' '}
                    <strong className="font-semibold text-[#2E2A25]">{totalGames}</strong>
                  </span>
                </>
              )}
            </div>

            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3">
              {enableWordBuilder && (
                <button
                  type="button"
                  onClick={onStartGame}
                  className="inline-flex items-center justify-center gap-2.5 px-5 py-3.5 sm:py-3 text-sm font-semibold text-[#FCFBF8] bg-[#5D7357] rounded-lg hover:bg-[#465941] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer min-h-[48px]"
                >
                  <Play className="w-4 h-4 fill-current" />
                  {effectiveMode === 'dialect'
                    ? `Tájszó-kirakó (${roundSeconds} mp)`
                    : `Szókirakó indítása (${roundSeconds} mp)`}
                </button>
              )}

              {enableWordle && (
                <button
                  type="button"
                  onClick={onStartWordle}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-[#2E2A25] bg-[#EFEAE0] border border-[#DDD4C6] rounded-lg hover:opacity-90 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer min-h-[48px]"
                >
                  <Grid3X3 className="w-4 h-4 text-[#5D7357]" />
                  5 betűs Szókitaláló
                </button>
              )}

              {enableWordSea && (
                <button
                  type="button"
                  onClick={onStartWordSea}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-[#2E2A25] bg-[#EFEAE0] border border-[#DDD4C6] rounded-lg hover:opacity-90 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer min-h-[48px]"
                >
                  <Compass className="w-4 h-4 text-[#5D7357]" />
                  Szótenger (7×7)
                </button>
              )}

              <button
                type="button"
                onClick={onOpenLeaderboard}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-[#2E2A25] bg-[#FCFBF8] border border-[#DDD4C6] rounded-lg hover:bg-[#EFEAE0] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer min-h-[48px]"
              >
                <Trophy className="w-4 h-4 text-[#A6755D]" />
                Top {leaderboardLimit} toplista
              </button>
            </div>

            {!user && (
              <p className="text-xs text-[#6E655B]">
                Bejelentkezés nélkül is játszhatsz; a közös Top {leaderboardLimit} toplistára és az
                eszközök közötti napi sorozathoz{' '}
                <button
                  type="button"
                  onClick={onSignIn}
                  className="underline underline-offset-2 text-[#5D7357] hover:opacity-80 font-medium cursor-pointer"
                >
                  lépj be vagy regisztrálj (Google / e-mail)
                </button>
                .
              </p>
            )}
          </div>
        </div>

        <div
          className={`lg:col-span-6 relative rounded-xl overflow-hidden border bg-[#EFEAE0] min-h-[200px] sm:min-h-[300px] ${
            theme === 'christmas' ? 'border-[#C69644]/55' : 'border-[#DDD4C6]'
          }`}
        >
          {!heroError ? (
            <img
              src={heroMeadowImg}
              alt="Pasztell földszínekkel festett tölgyfaliget és nyugodt ösvény"
              referrerPolicy="no-referrer"
              onError={() => setHeroError(true)}
              className="w-full h-full object-cover lg:h-full"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center p-8 bg-gradient-to-br from-[#EFEAE0] via-[#E8EDE5] to-[#F3E9E2]">
              <p className="font-display text-2xl text-[#5D7357]">Betűliget</p>
            </div>
          )}
          {theme === 'christmas' && (
            <div
              className="absolute inset-0 bg-gradient-to-br from-[#234737]/25 via-transparent to-[#9E342D]/20 pointer-events-none"
              aria-hidden="true"
            />
          )}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#2E2A25]/82 via-[#2E2A25]/35 to-transparent p-4 sm:p-6">
            <p className="text-xs text-[#F7F4EE]/95 font-medium">
              {roundSeconds} mp-es szókirakó
              {enableOvertime ? ' · Ráadás töprengés' : ''}
              {enableWordle ? ' · 5 betűs Szókitaláló' : ''}
              {enableWordSea ? ' · 7×7-es Szótenger' : ''}
              {enableDialectMode ? ' · Tájszavak' : ''}
            </p>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
        <article className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-5 sm:p-6 space-y-2">
          <h2 className="font-display text-lg font-semibold text-[#2E2A25]">
            {roundSeconds} másodperc{enableOvertime ? ' — és nyugodt ráadás' : ''}
          </h2>
          <p className="text-sm leading-relaxed text-[#6E655B]">
            A hivatalos versenykör {roundSeconds} másodpercig tart
            {enableOvertime
              ? ', de ha lejárt az idő és még töprengenél a maradék szavakon, versenyen kívül bármeddig folytathatod.'
              : ', a legjobb eredményeid pedig felkerülnek a közös toplistára.'}
          </p>
        </article>

        <article className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-5 sm:p-6 space-y-2">
          <h2 className="font-display text-lg font-semibold text-[#2E2A25]">
            5 betűs Szókitaláló és tájszavak
          </h2>
          <p className="text-sm leading-relaxed text-[#6E655B]">
            Hat tippből találd ki a rejtett 5 betűs magyar szót (a kettős betűk és a DZS egy
            mezőnek számítanak)! Tájszavak módban a kör végén a jelentést és a tájegységet is
            megmutatjuk.
          </p>
        </article>

        <article className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-5 sm:p-6 flex items-center gap-5">
          <div className="w-20 h-20 rounded-lg overflow-hidden border border-[#DDD4C6] bg-[#EFEAE0] shrink-0">
            {!emblemError ? (
              <img
                src={groveEmblemImg}
                alt="Mohás tölgyág és agyag betűlapkák vásznon"
                referrerPolicy="no-referrer"
                onError={() => setEmblemError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-[#E8EDE5]" />
            )}
          </div>
          <div className="space-y-1.5">
            <h2 className="font-display text-lg font-semibold text-[#2E2A25]">
              Szavakból születő táj
            </h2>
            <p className="text-sm leading-relaxed text-[#6E655B]">
              A kör végén a kirakott szavaidból élő, menthető képeslap-táj születik különböző
              napszakokkal.
            </p>
          </div>
        </article>
      </section>
    </main>
  );
}
