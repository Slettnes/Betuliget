import { useState } from 'react';
import { Play, Trophy, Volume2, VolumeX } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { UserProfile } from '../types/game';
import heroMeadowImg from '../assets/images/betuliget_hero_meadow_1797589399083.jpg';
import groveEmblemImg from '../assets/images/betuliget_grove_emblem_1797589398675.jpg';

interface TitleViewProps {
  user: User | null;
  profile: UserProfile | null;
  localStreak: number;
  localBestScore: number;
  muted: boolean;
  onToggleMute: () => void;
  onStartGame: () => void;
  onOpenLeaderboard: () => void;
  onSignIn: () => void;
}

export function TitleView({
  user,
  profile,
  localStreak,
  localBestScore,
  muted,
  onToggleMute,
  onStartGame,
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
        <div className="lg:col-span-6 flex flex-col justify-between bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-5 sm:p-8 space-y-5 sm:space-y-6">
          <div className="space-y-3 sm:space-y-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-medium tracking-wide text-[#6E655B]">
                60 másodperces magyar szókirakó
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
              Minden körben nyolc véletlenszerűen kevert betűből 60 másodperc alatt kereshetsz
              értelmes, 3–8 betűs magyar szavakat. A hosszabb és ritkább betűket tartalmazó szavak
              több pontot érnek, a kör végén pedig a szavaid témájából saját jutalompálya nyílik.
            </p>
          </div>

          <div className="space-y-5 pt-2">
            <div className="flex flex-wrap items-center gap-3 text-sm text-[#6E655B] tabular-nums border-t border-[#EFEAE0] pt-5">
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

            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-4">
              <button
                type="button"
                onClick={onStartGame}
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 sm:py-3 text-sm font-semibold text-[#FCFBF8] bg-[#5D7357] rounded-lg hover:bg-[#465941] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer min-h-[48px]"
              >
                <Play className="w-4 h-4 fill-current" />
                Játék indítása (60 mp)
              </button>

              <button
                type="button"
                onClick={onOpenLeaderboard}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-[#2E2A25] bg-[#EFEAE0] border border-[#DDD4C6] rounded-lg hover:bg-[#E7E0D3] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer min-h-[48px]"
              >
                <Trophy className="w-4 h-4 text-[#A6755D]" />
                Toplista megtekintése
              </button>
            </div>

            {!user && (
              <p className="text-xs text-[#6E655B]">
                Bejelentkezés nélkül is játszhatsz; a közös toplistára és az eszközök közötti napi
                sorozathoz{' '}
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
              Érintéssel és billentyűzettel · Közvetlen magyar gépelés · Jutalompálya
            </p>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
        <article className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-5 sm:p-6 space-y-2">
          <h2 className="font-display text-lg font-semibold text-[#2E2A25]">
            Telefonon és gépen is kényelmes
          </h2>
          <p className="text-sm leading-relaxed text-[#6E655B]">
            Telefonon nagy, könnyen érinthető betűlapkákkal és egykezes gombokkal, számítógépen
            pedig egérrel vagy közvetlen magyar gépeléssel játszhatsz.
          </p>
        </article>

        <article className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-6 space-y-2.5">
          <h2 className="font-display text-lg font-semibold text-[#2E2A25]">
            Nehézség alapú pontozás
          </h2>
          <p className="text-sm leading-relaxed text-[#6E655B]">
            Egy körön belül 3-tól akár 8 betűs szavakig építkezhetsz. A hosszabb szavak, a ritka
            ékezetes betűk és a hibátlan sorozat extra szorzót adnak.
          </p>
        </article>

        <article className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-6 flex items-center gap-5">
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
