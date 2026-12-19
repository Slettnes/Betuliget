import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Compass, Download, RotateCw, Trophy, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { RoundPuzzle, SolvedWord, UserProfile, WorldPromptData } from '../types/game';
import {
  analyzeRoundScene,
  buildLocalWorldPromptData,
  downloadPostcardPng,
  renderRewardScene,
} from '../utils/rewardScene';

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
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [wordFilter, setWordFilter] = useState<'all' | 'found' | 'missed'>('all');

  const solvedWordStrings = useMemo(() => solvedWords.map((w) => w.word), [solvedWords]);
  const rewardScene = useMemo(() => analyzeRoundScene(solvedWordStrings), [solvedWordStrings]);
  const worldPromptData = useMemo(
    () => buildLocalWorldPromptData(solvedWordStrings),
    [solvedWordStrings],
  );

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

  const solvedMap = useMemo(() => {
    const map = new Map<string, SolvedWord>();
    for (const item of solvedWords) {
      map.set(item.word.toLocaleLowerCase('hu-HU'), item);
    }
    return map;
  }, [solvedWords]);

  const allRoundWords = useMemo(() => {
    const unique = new Set<string>(
      puzzle.possibleWords.map((w) => w.toLocaleLowerCase('hu-HU')),
    );
    for (const key of solvedMap.keys()) {
      unique.add(key);
    }
    return Array.from(unique).sort(
      (a, b) => b.length - a.length || a.localeCompare(b, 'hu-HU'),
    );
  }, [puzzle.possibleWords, solvedMap]);

  const missedCount = useMemo(
    () => allRoundWords.filter((w) => !solvedMap.has(w)).length,
    [allRoundWords, solvedMap],
  );

  const wordsByLength = useMemo(() => {
    const groups: {
      length: number;
      totalInLength: number;
      foundInLength: number;
      words: { word: string; solved: SolvedWord | undefined }[];
    }[] = [];

    for (let len = 8; len >= 3; len--) {
      const ofLen = allRoundWords.filter((w) => w.length === len);
      if (ofLen.length === 0) continue;
      const foundInLength = ofLen.filter((w) => solvedMap.has(w)).length;
      const visible = ofLen
        .filter((w) => {
          if (wordFilter === 'found') return solvedMap.has(w);
          if (wordFilter === 'missed') return !solvedMap.has(w);
          return true;
        })
        .map((w) => ({ word: w, solved: solvedMap.get(w) }));

      if (visible.length > 0) {
        groups.push({
          length: len,
          totalInLength: ofLen.length,
          foundInLength,
          words: visible,
        });
      }
    }
    return groups;
  }, [allRoundWords, solvedMap, wordFilter]);

  useEffect(() => {
    if (solvedWords.length === 0) return;
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    const startMs = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(280, Math.round(rect.width * dpr));
      canvas.height = Math.max(160, Math.round(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = (now: number) => {
      const rect = canvas.getBoundingClientRect();
      renderRewardScene(ctx, rect.width, rect.height, rewardScene, {
        timeSec: prefersReduced ? 1.5 : (now - startMs) / 1000,
      });
      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    rafId = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [rewardScene, solvedWords.length]);

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-5 sm:space-y-8">
      <section className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-5 sm:p-8 space-y-5 sm:space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 sm:gap-6 border-b border-[#EFEAE0] pb-5 sm:pb-6">
          <div className="space-y-1.5 sm:space-y-2">
            <p className="text-xs font-medium text-[#6E655B]">
              A 60 másodperces kör véget ért · Alapkészlet: {puzzle.anchorWord}
            </p>
            <h1 className="font-display text-2xl sm:text-4xl font-semibold text-[#2E2A25]">
              {totalScore > 0 ? `${totalScore} pontot szereztél` : 'Próbáld újra a következő körben'}
            </h1>
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 w-full sm:w-auto">
            <button
              type="button"
              onClick={onPlayAgain}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 sm:py-2.5 min-h-[46px] text-sm font-semibold text-[#FCFBF8] bg-[#5D7357] rounded-lg hover:bg-[#465941] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCw className="w-4 h-4" />
              Új kör indítása
            </button>
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-medium text-[#2E2A25] bg-[#EFEAE0] border border-[#DDD4C6] rounded-lg hover:bg-[#E7E0D3] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
              {solvedWords.length} / {allRoundWords.length} db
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

      {/* Free Local Living Postcard Reward */}
      <section className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-5 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-medium text-[#5D7357]">
              Jutalom képeslap a kirakott szavaidból
            </p>
            <h2 className="font-display text-2xl font-semibold text-[#2E2A25]">
              {solvedWords.length > 0
                ? rewardScene.title
                : 'Rakj ki legalább egy szót a saját tájképedhez'}
            </h2>
            {solvedWords.length > 0 && (
              <p className="text-sm leading-relaxed text-[#6E655B]">
                {rewardScene.description}
              </p>
            )}
          </div>

          {solvedWords.length > 0 && (
            <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => onEnterRewardWorld(worldPromptData)}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-semibold text-[#FCFBF8] bg-[#5D7357] rounded-lg hover:bg-[#465941] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Compass className="w-4 h-4" />
                Teljes nézet
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadPostcardPng(rewardScene, {
                    score: totalScore,
                    wordsCount: solvedWords.length,
                  })
                }
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-medium text-[#2E2A25] bg-[#EFEAE0] border border-[#DDD4C6] rounded-lg hover:bg-[#E7E0D3] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Mentés képként
              </button>
            </div>
          )}
        </div>

        {solvedWords.length > 0 && (
          <button
            type="button"
            onClick={() => onEnterRewardWorld(worldPromptData)}
            className="w-full block rounded-xl overflow-hidden border border-[#DDD4C6] bg-[#EFEAE0] aspect-[16/9] sm:aspect-[21/9] cursor-pointer group focus-visible:outline-2 focus-visible:outline-[#5D7357]"
            aria-label="Jutalom képeslap megnyitása teljes nézetben"
          >
            <canvas
              ref={previewCanvasRef}
              className="w-full h-full block group-hover:scale-[1.01] transition-transform duration-300"
            />
          </button>
        )}
      </section>

      {/* Full Word List: Found vs Missed */}
      <section className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-4 sm:p-8 space-y-5 sm:space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-xl font-semibold text-[#2E2A25]">
              Kirakható szavak ebből a készletből
            </h2>
            <p className="text-xs text-[#6E655B] tabular-nums">
              Összesen {allRoundWords.length} szó · Megtalálva: {solvedMap.size} · Kimaradt:{' '}
              {missedCount}
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-[#EFEAE0] rounded-lg tabular-nums">
            <button
              type="button"
              onClick={() => setWordFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                wordFilter === 'all'
                  ? 'bg-[#FCFBF8] text-[#2E2A25] shadow-xs'
                  : 'text-[#6E655B] hover:text-[#2E2A25]'
              }`}
            >
              Mind ({allRoundWords.length})
            </button>
            <button
              type="button"
              onClick={() => setWordFilter('found')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                wordFilter === 'found'
                  ? 'bg-[#FCFBF8] text-[#465941] shadow-xs'
                  : 'text-[#6E655B] hover:text-[#2E2A25]'
              }`}
            >
              Megtalált ({solvedMap.size})
            </button>
            <button
              type="button"
              onClick={() => setWordFilter('missed')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                wordFilter === 'missed'
                  ? 'bg-[#FCFBF8] text-[#A6755D] shadow-xs'
                  : 'text-[#6E655B] hover:text-[#2E2A25]'
              }`}
            >
              Kimaradt ({missedCount})
            </button>
          </div>
        </div>

        {wordsByLength.length === 0 ? (
          <p className="text-sm text-[#6E655B] py-2">
            {wordFilter === 'found'
              ? 'Ebben a körben nem találtál meg szót.'
              : wordFilter === 'missed'
                ? 'Gratulálunk, az összes szótári szót megtaláltad ebből a készletből!'
                : 'Nincs megjeleníthető szó ebben a készletben.'}
          </p>
        ) : (
          <div className="space-y-5">
            {wordsByLength.map((group) => (
              <div key={group.length} className="border-t border-[#EFEAE0] pt-5 space-y-3">
                <h3 className="text-xs font-medium text-[#6E655B] tabular-nums">
                  {group.length} betűs szavak · {group.foundInLength} / {group.totalInLength}{' '}
                  megtalálva
                </h3>
                <ul className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                  {group.words.map(({ word, solved }) => (
                    <li
                      key={word}
                      title={
                        solved
                          ? `Megtalált szó (+${solved.score} pont)`
                          : 'Nem találtad meg ebben a körben'
                      }
                      className={`px-3 py-2 rounded-lg flex items-center justify-between gap-2 text-sm ${
                        solved
                          ? 'bg-[#E8EDE5]/75 text-[#2E2A25]'
                          : 'bg-[#F7F4EE]/75 text-[#6E655B]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 min-w-0">
                        {solved ? (
                          <Check
                            className="w-3.5 h-3.5 text-[#465941] shrink-0"
                            aria-hidden="true"
                          />
                        ) : (
                          <X
                            className="w-3.5 h-3.5 text-[#A6755D]/75 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        <span
                          className={`tracking-wide truncate ${
                            solved ? 'font-semibold text-[#2E2A25]' : 'font-medium text-[#2E2A25]/80'
                          }`}
                        >
                          {word.toLocaleUpperCase('hu-HU')}
                        </span>
                      </span>
                      {solved ? (
                        <span className="font-mono text-xs font-semibold text-[#465941] tabular-nums shrink-0">
                          +{solved.score}
                        </span>
                      ) : (
                        <span className="text-[11px] text-[#A6755D] shrink-0">kimaradt</span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
