import { useEffect, useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { fetchLeaderboard } from '../firebase';
import type { LeaderboardEntry } from '../types/game';

interface LeaderboardViewProps {
  currentUserUid: string | null;
  maxLimit?: number;
  roundSeconds?: number;
  onStartGame: () => void;
}

type SortKey = 'score' | 'streak' | 'word';

export function LeaderboardView({
  currentUserUid,
  maxLimit = 10,
  roundSeconds = 90,
  onStartGame,
}: LeaderboardViewProps) {
  const safeLimit = Math.max(3, Math.min(10, maxLimit));
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<SortKey>('score');

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const rows = await fetchLeaderboard(safeLimit);
      setEntries(rows);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Nem sikerült betölteni a toplistát.',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const sortedEntries = useMemo(() => {
    const copy = [...entries];
    if (sortBy === 'streak') {
      copy.sort((a, b) => b.streakAtTime - a.streakAtTime || b.score - a.score);
    } else if (sortBy === 'word') {
      copy.sort(
        (a, b) =>
          b.longestWord.length - a.longestWord.length ||
          b.highestWordScore - a.highestWordScore,
      );
    } else {
      copy.sort((a, b) => b.score - a.score || b.wordsCount - a.wordsCount);
    }
    return copy.slice(0, safeLimit);
  }, [entries, safeLimit, sortBy]);

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-5 sm:space-y-6 relative z-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#DDD4C6] pb-5 sm:pb-6">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#2E2A25]">
            Betűliget Top {safeLimit}
          </h1>
          <p className="text-sm text-[#6E655B]">
            A legjobb {safeLimit} köznyelvi, {roundSeconds} másodperces köreredmény, napi sorozat
            és leghosszabb szó.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 w-full sm:w-auto">
          <div className="flex items-center gap-1 p-1 bg-[#EFEAE0] rounded-lg border border-[#DDD4C6] flex-1 sm:flex-none overflow-x-auto">
            <button
              type="button"
              onClick={() => setSortBy('score')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                sortBy === 'score'
                  ? 'bg-[#FCFBF8] text-[#2E2A25] shadow-sm'
                  : 'text-[#6E655B] hover:text-[#2E2A25]'
              }`}
            >
              Összpontszám
            </button>
            <button
              type="button"
              onClick={() => setSortBy('streak')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                sortBy === 'streak'
                  ? 'bg-[#FCFBF8] text-[#2E2A25] shadow-sm'
                  : 'text-[#6E655B] hover:text-[#2E2A25]'
              }`}
            >
              Napi sorozat
            </button>
            <button
              type="button"
              onClick={() => setSortBy('word')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                sortBy === 'word'
                  ? 'bg-[#FCFBF8] text-[#2E2A25] shadow-sm'
                  : 'text-[#6E655B] hover:text-[#2E2A25]'
              }`}
            >
              Leghosszabb szó
            </button>
          </div>

          <button
            type="button"
            onClick={loadData}
            aria-label="Toplista frissítése"
            className="p-2.5 min-h-[40px] min-w-[40px] flex items-center justify-center text-[#6E655B] hover:text-[#2E2A25] bg-[#EFEAE0] border border-[#DDD4C6] rounded-lg transition-colors cursor-pointer shrink-0"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      <section className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-[#6E655B]">
            Toplista betöltése...
          </div>
        ) : error ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm text-[#A6755D]">{error}</p>
            <button
              type="button"
              onClick={loadData}
              className="px-4 py-2 text-xs font-medium text-[#2E2A25] bg-[#EFEAE0] rounded-lg hover:bg-[#E7E0D3] cursor-pointer"
            >
              Újrapróbálás
            </button>
          </div>
        ) : sortedEntries.length === 0 ? (
          <div className="p-10 text-center space-y-4">
            <p className="text-sm text-[#6E655B]">
              Még nincs rögzített eredmény a toplistán. Legyél te az első!
            </p>
            <button
              type="button"
              onClick={onStartGame}
              className="px-5 py-2.5 text-sm font-semibold text-[#FCFBF8] bg-[#5D7357] rounded-lg hover:bg-[#465941] transition-colors cursor-pointer"
            >
              Első kör indítása
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse tabular-nums">
              <thead>
                <tr className="border-b border-[#DDD4C6] bg-[#EFEAE0]/60 text-xs font-medium text-[#6E655B]">
                  <th className="py-3 px-5 w-14">Hely</th>
                  <th className="py-3 px-4">Játékos</th>
                  <th className="py-3 px-4 text-right">Pontszám</th>
                  <th className="py-3 px-4 text-right">Szavak</th>
                  <th className="py-3 px-4">Leghosszabb szó</th>
                  <th className="py-3 px-5 text-right">Napi sorozat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAE0]">
                {sortedEntries.map((row, index) => {
                  const isSelf = currentUserUid !== null && row.uid === currentUserUid;
                  return (
                    <tr
                      key={row.id}
                      className={isSelf ? 'bg-[#E8EDE5]/50' : 'hover:bg-[#F7F4EE]/80'}
                    >
                      <td className="py-3.5 px-5 font-mono text-xs text-[#6E655B]">
                        {index + 1}.
                      </td>
                      <td className="py-3.5 px-4 font-medium text-[#2E2A25]">
                        {row.displayName}
                        {isSelf && (
                          <span className="ml-2 text-xs font-normal text-[#5D7357]">(Te)</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-semibold text-[#5D7357]">
                        {row.score} pt
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-[#6E655B]">
                        {row.wordsCount} db
                      </td>
                      <td className="py-3.5 px-4 text-[#2E2A25]">
                        <span className="font-medium">{row.longestWord}</span>
                        <span className="text-xs text-[#6E655B] ml-1.5 font-mono">
                          (+{row.highestWordScore})
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono text-[#A6755D]">
                        {row.streakAtTime} nap
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
