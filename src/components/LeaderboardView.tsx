import { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { fetchLeaderboard, fetchWordSeaLeaderboard } from '../firebase';
import type { LeaderboardEntry, WordSeaLeaderboardEntry } from '../types/game';

interface LeaderboardViewProps {
  currentUserUid: string | null;
  maxLimit?: number;
  roundSeconds?: number;
  initialTab?: 'builder' | 'wordsea';
  onStartGame: () => void;
  onStartWordSea?: () => void;
}

type LeaderboardTab = 'builder' | 'wordsea';
type SortKey = 'score' | 'streak' | 'word';
type WordSeaModeFilter = 'all' | 'standard' | 'dialect';

export function LeaderboardView({
  currentUserUid,
  maxLimit = 10,
  roundSeconds = 90,
  initialTab = 'builder',
  onStartGame,
  onStartWordSea,
}: LeaderboardViewProps) {
  const safeLimit = Math.max(3, Math.min(10, maxLimit));
  const [activeTab, setActiveTab] = useState<LeaderboardTab>(initialTab);

  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loadingBuilder, setLoadingBuilder] = useState(true);
  const [errorBuilder, setErrorBuilder] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<SortKey>('score');

  const [wordSeaEntries, setWordSeaEntries] = useState<WordSeaLeaderboardEntry[]>([]);
  const [loadingWordSea, setLoadingWordSea] = useState(false);
  const [errorWordSea, setErrorWordSea] = useState<string | null>(null);
  const [wordSeaFilter, setWordSeaFilter] = useState<WordSeaModeFilter>('all');

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const loadBuilderData = useCallback(async () => {
    setLoadingBuilder(true);
    setErrorBuilder(null);
    try {
      const rows = await fetchLeaderboard(safeLimit);
      setEntries(rows);
    } catch (err) {
      setErrorBuilder(
        err instanceof Error ? err.message : 'Nem sikerült betölteni a toplistát.',
      );
    } finally {
      setLoadingBuilder(false);
    }
  }, [safeLimit]);

  const loadWordSeaData = useCallback(async () => {
    setLoadingWordSea(true);
    setErrorWordSea(null);
    try {
      const rows = await fetchWordSeaLeaderboard(safeLimit);
      setWordSeaEntries(rows);
    } catch (err) {
      setErrorWordSea(
        err instanceof Error ? err.message : 'Nem sikerült betölteni a Szótenger toplistát.',
      );
    } finally {
      setLoadingWordSea(false);
    }
  }, [safeLimit]);

  useEffect(() => {
    if (activeTab === 'builder') {
      void loadBuilderData();
    } else {
      void loadWordSeaData();
    }
  }, [activeTab, loadBuilderData, loadWordSeaData]);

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

  const filteredWordSeaEntries = useMemo(() => {
    const base =
      wordSeaFilter === 'all'
        ? wordSeaEntries
        : wordSeaEntries.filter((row) => row.lexiconMode === wordSeaFilter);
    return [...base]
      .sort((a, b) => b.score - a.score || b.wordsCount - a.wordsCount)
      .slice(0, safeLimit);
  }, [safeLimit, wordSeaEntries, wordSeaFilter]);

  const isLoading = activeTab === 'builder' ? loadingBuilder : loadingWordSea;
  const currentError = activeTab === 'builder' ? errorBuilder : errorWordSea;
  const handleRefresh = () => {
    if (activeTab === 'builder') void loadBuilderData();
    else void loadWordSeaData();
  };

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-5 sm:space-y-6 relative z-10">
      <div className="space-y-4 border-b border-[#DDD4C6] pb-5 sm:pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Toplista választása"
            className="inline-flex items-center gap-1 p-1 bg-[#EFEAE0] rounded-lg border border-[#DDD4C6]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'builder'}
              onClick={() => setActiveTab('builder')}
              className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'builder'
                  ? 'bg-[#FCFBF8] text-[#2E2A25] shadow-xs'
                  : 'text-[#6E655B] hover:text-[#2E2A25]'
              }`}
            >
              Szókirakó Top {safeLimit}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'wordsea'}
              onClick={() => setActiveTab('wordsea')}
              className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'wordsea'
                  ? 'bg-[#FCFBF8] text-[#2E2A25] shadow-xs'
                  : 'text-[#6E655B] hover:text-[#2E2A25]'
              }`}
            >
              Szótenger Top {safeLimit}
            </button>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            aria-label="Toplista frissítése"
            className="p-2.5 min-h-[40px] min-w-[40px] flex items-center justify-center text-[#6E655B] hover:text-[#2E2A25] bg-[#EFEAE0] border border-[#DDD4C6] rounded-lg transition-colors cursor-pointer shrink-0"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#2E2A25]">
              {activeTab === 'builder'
                ? `Betűliget Top ${safeLimit}`
                : `Szótenger Top ${safeLimit}`}
            </h1>
            <p className="text-sm text-[#6E655B]">
              {activeTab === 'builder'
                ? `A legjobb ${safeLimit} köznyelvi, ${roundSeconds} másodperces köreredmény, napi sorozat és leghosszabb szó.`
                : `A legjobb ${safeLimit} hivatalos 150 másodperces 7×7-es Szótenger eredmény — a tájszavas körök külön jelölve.`}
            </p>
          </div>

          {activeTab === 'builder' ? (
            <div className="flex items-center gap-1 p-1 bg-[#EFEAE0] rounded-lg border border-[#DDD4C6] overflow-x-auto">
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
          ) : (
            <div className="flex items-center gap-1 p-1 bg-[#EFEAE0] rounded-lg border border-[#DDD4C6] overflow-x-auto">
              <button
                type="button"
                onClick={() => setWordSeaFilter('all')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  wordSeaFilter === 'all'
                    ? 'bg-[#FCFBF8] text-[#2E2A25] shadow-sm'
                    : 'text-[#6E655B] hover:text-[#2E2A25]'
                }`}
              >
                Mind
              </button>
              <button
                type="button"
                onClick={() => setWordSeaFilter('standard')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  wordSeaFilter === 'standard'
                    ? 'bg-[#FCFBF8] text-[#2E2A25] shadow-sm'
                    : 'text-[#6E655B] hover:text-[#2E2A25]'
                }`}
              >
                Köznyelvi
              </button>
              <button
                type="button"
                onClick={() => setWordSeaFilter('dialect')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  wordSeaFilter === 'dialect'
                    ? 'bg-[#FCFBF8] text-[#2E2A25] shadow-sm'
                    : 'text-[#6E655B] hover:text-[#2E2A25]'
                }`}
              >
                Tájszavak
              </button>
            </div>
          )}
        </div>
      </div>

      <section className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl overflow-hidden">
        {isLoading ? (
          <div className="p-10 text-center text-sm text-[#6E655B]">
            Toplista betöltése...
          </div>
        ) : currentError ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm text-[#A6755D]">{currentError}</p>
            <button
              type="button"
              onClick={handleRefresh}
              className="px-4 py-2 text-xs font-medium text-[#2E2A25] bg-[#EFEAE0] rounded-lg hover:bg-[#E7E0D3] cursor-pointer"
            >
              Újrapróbálás
            </button>
          </div>
        ) : activeTab === 'builder' ? (
          sortedEntries.length === 0 ? (
            <div className="p-10 text-center space-y-4">
              <p className="text-sm text-[#6E655B]">
                Még nincs rögzített eredmény a Szókirakó toplistán. Legyél te az első!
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
          )
        ) : filteredWordSeaEntries.length === 0 ? (
          <div className="p-10 text-center space-y-4">
            <p className="text-sm text-[#6E655B]">
              {wordSeaFilter === 'all'
                ? 'Még nincs rögzített eredmény a Szótenger toplistán. Legyél te az első!'
                : 'Ezzel a szűrővel még nincs rögzített Szótenger eredmény.'}
            </p>
            {onStartWordSea && (
              <button
                type="button"
                onClick={onStartWordSea}
                className="px-5 py-2.5 text-sm font-semibold text-[#FCFBF8] bg-[#5D7357] rounded-lg hover:bg-[#465941] transition-colors cursor-pointer"
              >
                Szótenger indítása (150 mp)
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse tabular-nums">
              <thead>
                <tr className="border-b border-[#DDD4C6] bg-[#EFEAE0]/60 text-xs font-medium text-[#6E655B]">
                  <th className="py-3 px-5 w-14">Hely</th>
                  <th className="py-3 px-4">Játékos</th>
                  <th className="py-3 px-4">Szótár</th>
                  <th className="py-3 px-4 text-right">Pontszám</th>
                  <th className="py-3 px-4 text-right">Szavak</th>
                  <th className="py-3 px-5">Leghosszabb szó</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAE0]">
                {filteredWordSeaEntries.map((row, index) => {
                  const isSelf = currentUserUid !== null && row.uid === currentUserUid;
                  const isDialect = row.lexiconMode === 'dialect';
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
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={
                            isDialect
                              ? 'text-xs font-semibold text-[#A6755D]'
                              : 'text-xs text-[#6E655B]'
                          }
                        >
                          {isDialect ? 'Tájszavak' : 'Köznyelvi'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-semibold text-[#5D7357]">
                        {row.score} pt
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-[#6E655B]">
                        {row.wordsCount} db
                      </td>
                      <td className="py-3.5 px-5 font-medium text-[#2E2A25]">
                        {row.longestWord.toLocaleUpperCase('hu-HU')}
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

