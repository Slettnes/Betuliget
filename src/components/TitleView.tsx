import { useState } from 'react';
import { Grid3X3, Play, Trophy, Volume2, VolumeX } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { LexiconMode, UserProfile } from '../types/game';
import heroMeadowImg from '../assets/images/betuliget_hero_meadow_1797589399083.jpg';
import groveEmblemImg from '../assets/images/betuliget_grove_emblem_1797589398675.jpg';

interface TitleViewProps {
  user: User | null;
  profile: UserProfile | null;
  localStreak: number;
  localBestScore: number;
  lexiconMode: LexiconMode;
  onChangeLexiconMode: (mode: LexiconMode) => void;
  muted: boolean;
  onToggleMute: () => void;
  onStartGame: () => void;
  onStartWordle: () => void;
  onOpenLeaderboard: () => void;
  onSignIn: () => void;
}

export function TitleView({
  user,
  profile,
  localStreak,
  localBestScore,
  lexiconMode,
  onChangeLexiconMode,
  muted,
  onToggleMute,
  onStartGame,
  onStartWordle,
  onOpenLeaderboard,
  onSignIn,
}: TitleViewProps) {
  const [heroError, setHeroError] = useState(false);
  const [emblemError, setEmblemError] = useState(false);

  const activeStreak = user && profile ? profile.currentStreak : localStreak;
  const activeBest = user && profile ? profile.bestScore : localBestScore;
  const totalGames = user && profile ? profile.totalGames : 0;

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-10 space-y-6 sm:space-y-10">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 items-stretch">
        <div className="lg:col-span-6 relative flex flex-col justify-between bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-5 sm:p-8 space-y-5 sm:space-y-6 overflow-hidden">
          {/* Playfully hidden subtle pine sprig & tiny winter star in the upper-right margin */}
          <svg
            viewBox="0 0 96 64"
            className="w-20 h-14 absolute top-1 right-2 text-[#5D7357]/[0.14] pointer-events-none select-none"
            aria-hidden="true"
          >
            <path
              d="M88 8C72 16 58 24 44 36"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M78 13l-8-4M74 16l2 8M67 20l-9-3M63 23l3 8M56 27l-8-2M53 29l2 8"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            <path
              d="M28 15l1.3 4.2 4.2 1.3-4.2 1.3-1.3 4.2-1.3-4.2-4.2-1.3 4.2-1.3L28 15z"
              fill="#A6755D"
              opacity="0.55"
            />
            <circle cx="40" cy="11" r="1.2" fill="#A6755D" opacity="0.45" />
          </svg>

          <div className="space-y-3 sm:space-y-4 relative">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-medium tracking-wide text-[#6E655B]">
                90 másodperces magyar szókirakó · 6 betűs szókitaláló
              </p>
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
              Minden körben nyolc kevert betűből 90 másodperc alatt kereshetsz értelmes magyar
              szavakat (a Magyar Értelmező Kéziszótár szókincsével), vagy kipróbálhatod a 6 betűs
              Szókitalálót — akár csak magyar tájszavakkal is.
            </p>
          </div>

          <div className="space-y-5 pt-2 relative">
            {/* Lexicon Mode Selector */}
            <div className="border-t border-[#EFEAE0] pt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <span className="block text-xs font-medium text-[#2E2A25]">Szótár mód</span>
                <span className="block text-[11px] text-[#6E655B]">
                  {lexiconMode === 'dialect'
                    ? 'Mindkét játékban csak tájszavak — jelentésmagyarázattal a végén'
                    : 'Teljes köznyelvi (ÉKsz.) szókincs, hivatalos Top 10 toplistával'}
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
                  aria-pressed={lexiconMode === 'standard'}
                  className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    lexiconMode === 'standard'
                      ? 'bg-[#FCFBF8] text-[#2E2A25] shadow-xs'
                      : 'text-[#6E655B] hover:text-[#2E2A25]'
                  }`}
                >
                  Köznyelvi (ÉKsz.)
                </button>
                <button
                  type="button"
                  onClick={() => onChangeLexiconMode('dialect')}
                  aria-pressed={lexiconMode === 'dialect'}
                  className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    lexiconMode === 'dialect'
                      ? 'bg-[#FCFBF8] text-[#2E2A25] shadow-xs'
                      : 'text-[#6E655B] hover:text-[#2E2A25]'
                  }`}
                >
                  Csak tájszavak
                </button>
              </div>
            </div>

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
              <button
                type="button"
                onClick={onStartGame}
                className="inline-flex items-center justify-center gap-2.5 px-5 py-3.5 sm:py-3 text-sm font-semibold text-[#FCFBF8] bg-[#5D7357] rounded-lg hover:bg-[#465941] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer min-h-[48px]"
              >
                <Play className="w-4 h-4 fill-current" />
                {lexiconMode === 'dialect'
                  ? 'Tájszó-kirakó (90 mp)'
                  : 'Szókirakó indítása (90 mp)'}
              </button>

              <button
                type="button"
                onClick={onStartWordle}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-[#2E2A25] bg-[#EFEAE0] border border-[#DDD4C6] rounded-lg hover:bg-[#E7E0D3] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer min-h-[48px]"
              >
                <Grid3X3 className="w-4 h-4 text-[#5D7357]" />
                6 betűs Szókitaláló
              </button>

              <button
                type="button"
                onClick={onOpenLeaderboard}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-[#2E2A25] bg-[#FCFBF8] border border-[#DDD4C6] rounded-lg hover:bg-[#EFEAE0] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer min-h-[48px]"
              >
                <Trophy className="w-4 h-4 text-[#A6755D]" />
                Top 10 toplista
              </button>
            </div>

            {!user && (
              <p className="text-xs text-[#6E655B]">
                Bejelentkezés nélkül is játszhatsz; a közös Top 10 toplistára és az eszközök közötti
                napi sorozathoz{' '}
                <button
                  type="button"
                  onClick={onSignIn}
                  className="underline underline-offset-2 text-[#5D7357] hover:text-[#465941] font-medium cursor-pointer"
                >
                  lépj be vagy regisztrálj (Google / e-mail)
                </button>
                .
              </p>
            )}
          </div>
        </div>

        <div className="lg:col-span-6 relative rounded-xl overflow-hidden border border-[#DDD4C6] bg-[#EFEAE0] min-h-[200px] sm:min-h-[300px]">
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
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#2E2A25]/80 via-[#2E2A25]/35 to-transparent p-4 sm:p-6">
            <p className="text-xs text-[#F7F4EE]/90 font-medium">
              90 mp-es szókirakó · Versenyen kívüli töprengés · 6 betűs Szókitaláló · Tájszavak
            </p>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
        <article className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-5 sm:p-6 space-y-2">
          <h2 className="font-display text-lg font-semibold text-[#2E2A25]">
            90 másodperc — és nyugodt ráadás
          </h2>
          <p className="text-sm leading-relaxed text-[#6E655B]">
            A hivatalos versenykör másfél percig tart, de ha lejárt az idő és még töprengenél a
            maradék szavakon, versenyen kívül bármeddig folytathatod.
          </p>
        </article>

        <article className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-5 sm:p-6 space-y-2">
          <h2 className="font-display text-lg font-semibold text-[#2E2A25]">
            6 betűs Szókitaláló és tájszavak
          </h2>
          <p className="text-sm leading-relaxed text-[#6E655B]">
            Hat tippből találd ki a rejtett 6 betűs magyar szót! Ha Tájszavak módban játszol, a kör
            végén minden tájszó köznyelvi jelentését és tájegységét is megmutatjuk.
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
