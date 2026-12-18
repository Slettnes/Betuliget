import { useEffect, useMemo, useState } from 'react';
import { Compass, RotateCw, Trophy } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { RoundPuzzle, SolvedWord, UserProfile, WorldPromptData } from '../types/game';

interface RoundSummaryProps {
  puzzle: RoundPuzzle;
  solvedWords: SolvedWord[];
  user: User | null;
  profile: UserProfile | null;
  savingResult: boolean;
  saveMessage: string | null;
  onPlayAgain: () => void;
  onOpenLeaderboard: () => void;
  onEnterRewardWorld: (promptData: WorldPromptData) => void;
  onSignIn: () => void;
}

export function RoundSummary({
  puzzle,
  solvedWords,
  user,
  profile,
  savingResult,
  saveMessage,
  onPlayAgain,
  onOpenLeaderboard,
  onEnterRewardWorld,
  onSignIn,
}: RoundSummaryProps) {
  const [promptLoading, setPromptLoading] = useState(false);
  const [promptError, setPromptError] = useState<string | null>(null);
  const [worldPromptData, setWorldPromptData] = useState<WorldPromptData | null>(null);

  const totalScore = useMemo(
    () => solvedWords.reduce((sum, w) => sum + w.score, 0),
    [solvedWords],
  );

  const longestWord = useMemo(() => {
    if (solvedWords.length === 0) return null;
    return [...solvedWords].sort((a, b) => b.word.length - a.word.length || b.score - a.score)[0];
  }, [solvedWords]);

  const highestWord = useMemo(() => {
    if (solvedWords.length === 0) return null;
    return [...solvedWords].sort((a, b) => b.score - a.score)[0];
  }, [solvedWords]);

  const solvedSet = useMemo(
    () => new Set(solvedWords.map((w) => w.word.toLocaleLowerCase('hu-HU'))),
    [solvedWords],
  );

  const missedWords = useMemo(
    () => puzzle.possibleWords.filter((w) => !solvedSet.has(w)).slice(0, 24),
    [puzzle.possibleWords, solvedSet],
  );

  useEffect(() => {
    if (solvedWords.length === 0) {
      setWorldPromptData(null);
      setPromptError(null);
      return;
    }

    let cancelled = false;
    setPromptLoading(true);
    setPromptError(null);

    fetch('./api/world/prompt', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ words: solvedWords.map((w) => w.word) }),
    })
      .then(async (res) => {
        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          throw new Error(
            'A 3D jutalompálya csak Node.js szerverrel és fizetős Gemini API-kulccsal érhető el — a szókirakó, a napi sorozat és a toplista viszont teljes értékűen működik.',
          );
        }
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Nem sikerült elkészíteni a jutalomvilág témáját.');
        }
        return data as WorldPromptData;
      })
      .then((data) => {
        if (!cancelled) {
          setWorldPromptData(data);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setPromptError(err instanceof Error ? err.message : String(err));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setPromptLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [solvedWords]);

  return (
    <main className="max-w-5xl mx-auto px-6 py-10 space-y-8">
      <section className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-6 border-b border-[#EFEAE0] pb-6">
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#6E655B]">
              A 60 másodperces kör véget ért · Alapkészlet: {puzzle.anchorWord}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#2E2A25]">
              {totalScore > 0 ? `${totalScore} pontot szereztél` : 'Próbáld újra a következő körben'}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onPlayAgain}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#FCFBF8] bg-[#5D7357] rounded-lg hover:bg-[#465941] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCw className="w-4 h-4" />
              Új kör indítása
            </button>
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#2E2A25] bg-[#EFEAE0] border border-[#DDD4C6] rounded-lg hover:bg-[#E7E0D3] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trophy className="w-4 h-4 text-[#A6755D]" />
              Toplista
            </button>
          </div>
        </div>

        {/* Summary Metrics Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 tabular-nums">
          <div>
            <span className="block text-xs text-[#6E655B]">Kirakott szavak</span>
            <span className="font-mono text-2xl font-semibold text-[#2E2A25]">
              {solvedWords.length} db
            </span>
          </div>
          <div>
            <span className="block text-xs text-[#6E655B]">Leghosszabb szó</span>
            <span className="font-display text-xl font-semibold text-[#2E2A25]">
              {longestWord ? longestWord.word : '—'}
            </span>
          </div>
          <div>
            <span className="block text-xs text-[#6E655B]">Legértékesebb szó</span>
            <span className="font-mono text-xl font-semibold text-[#5D7357]">
              {highestWord ? `${highestWord.word} (+${highestWord.score})` : '—'}
            </span>
          </div>
          <div>
            <span className="block text-xs text-[#6E655B]">Napi sorozat</span>
            <span className="font-mono text-2xl font-semibold text-[#A6755D]">
              {user && profile ? `${profile.currentStreak} nap` : 'Helyi mód'}
            </span>
          </div>
        </div>

        {/* Persistence notice */}
        <div className="text-xs text-[#6E655B] border-t border-[#EFEAE0] pt-4">
          {savingResult ? (
            <span>Eredmény és napi sorozat mentése a toplistára...</span>
          ) : saveMessage ? (
            <span>{saveMessage}</span>
          ) : user && !user.emailVerified ? (
            <span>
              Az e-mail-címed még megerősítésre vár.{' '}
              <button
                type="button"
                onClick={onSignIn}
                className="underline underline-offset-2 text-[#A6755D] font-medium cursor-pointer"
              >
                Megerősítés ellenőrzése / újraküldés
              </button>{' '}
              a toplista-mentéshez.
            </span>
          ) : !user ? (
            <span>
              Vendégként játszottál.{' '}
              <button
                type="button"
                onClick={onSignIn}
                className="underline underline-offset-2 text-[#5D7357] font-medium cursor-pointer"
              >
                Lépj be vagy regisztrálj (Google / e-mail)
              </button>{' '}
              a következő körtől a közös toplista és a napi sorozat szinkronizálásához.
            </span>
          ) : null}
        </div>
      </section>

      {/* Thematic Reward World (Genie 4) */}
      <section className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-8 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-medium text-[#5D7357]">
              Jutalompálya a kirakott szavaidból (Genie 4)
            </p>
            <h2 className="font-display text-2xl font-semibold text-[#2E2A25]">
              {worldPromptData
                ? worldPromptData.hungarianThemeTitle
                : solvedWords.length > 0
                  ? 'A táj összeállítása folyamatban...'
                  : 'Rakj ki legalább egy szót a jutalompályához'}
            </h2>
          </div>

          {worldPromptData && (
            <button
              type="button"
              onClick={() => onEnterRewardWorld(worldPromptData)}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#FCFBF8] bg-[#A6755D] rounded-lg hover:bg-[#8E614B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Compass className="w-4 h-4" />
              Jutalompálya megnyitása
            </button>
          )}
        </div>

        {promptLoading && (
          <p className="text-sm text-[#6E655B]">
            A kirakott szavak jelentéséből most születik meg a felfedezhető táj leírása...
          </p>
        )}

        {promptError && (
          <p className="text-sm text-[#A6755D]">{promptError}</p>
        )}

        {worldPromptData && (
          <div className="space-y-3">
            <p className="text-sm leading-relaxed text-[#6E655B]">
              {worldPromptData.hungarianDescription}
            </p>
            <p className="text-xs text-[#6E655B]">
              A felfedező módban WASD vagy nyílbillentyűkkel sétálhatsz a legfeljebb 120 másodperces
              valós idejű világban.
            </p>
          </div>
        )}
      </section>

      {/* Missed / Discoverable Words from the Rack */}
      <section className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-lg font-semibold text-[#2E2A25]">
            További kirakható szavak ebből a készletből
          </h2>
          <span className="text-xs font-mono text-[#6E655B] tabular-nums">
            Összesen {puzzle.possibleWords.length} szó a szótárban
          </span>
        </div>

        {missedWords.length === 0 ? (
          <p className="text-sm text-[#5D7357]">
            Gratulálunk, az összes szótári szót megtaláltad ebből a készletből!
          </p>
        ) : (
          <p className="text-sm leading-relaxed text-[#6E655B]">
            {missedWords.map((word, i) => (
              <span key={word}>
                <span className="font-medium text-[#2E2A25]">
                  {word.toLocaleUpperCase('hu-HU')}
                </span>
                {i < missedWords.length - 1 ? ' · ' : ''}
              </span>
            ))}
          </p>
        )}
      </section>
    </main>
  );
}
