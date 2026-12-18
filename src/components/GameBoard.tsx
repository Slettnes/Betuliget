import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, RotateCcw, Shuffle, Volume2, VolumeX } from 'lucide-react';
import { addHungarianWord, isValidHungarianWord, scoreWord } from '../data/hungarianLexicon';
import type { LetterTile, RoundPuzzle, SolvedWord } from '../types/game';
import { soundEngine } from '../utils/sound';

interface GameBoardProps {
  puzzle: RoundPuzzle;
  muted: boolean;
  onToggleMute: () => void;
  onFinishRound: (solved: SolvedWord[]) => void;
}

const ROUND_SECONDS = 60;
let serverValidatorDisabled = false;

export function GameBoard({
  puzzle,
  muted,
  onToggleMute,
  onFinishRound,
}: GameBoardProps) {
  const [timeLeft, setTimeLeft] = useState<number>(ROUND_SECONDS);
  const [rackOrder, setRackOrder] = useState<LetterTile[]>(puzzle.tiles);
  const [trayTiles, setTrayTiles] = useState<LetterTile[]>([]);
  const [solvedWords, setSolvedWords] = useState<SolvedWord[]>([]);
  const [comboCount, setComboCount] = useState<number>(0);
  const [checkingWord, setCheckingWord] = useState(false);
  const [feedback, setFeedback] = useState<{
    kind: 'ok' | 'err' | 'info';
    text: string;
  } | null>(null);
  const [shakeTray, setShakeTray] = useState(false);

  const dragDataRef = useRef<{ source: 'tray' | 'rack'; index: number; tileId: string } | null>(
    null,
  );
  const finishedRef = useRef(false);
  const solvedRef = useRef<SolvedWord[]>([]);
  solvedRef.current = solvedWords;

  useEffect(() => {
    setTimeLeft(ROUND_SECONDS);
    setRackOrder(puzzle.tiles);
    setTrayTiles([]);
    setSolvedWords([]);
    setComboCount(0);
    setCheckingWord(false);
    setFeedback(null);
    finishedRef.current = false;
  }, [puzzle]);

  const finishNow = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    soundEngine.playRoundEnd();
    onFinishRound(solvedRef.current);
  }, [onFinishRound]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          window.setTimeout(finishNow, 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [finishNow]);

  const usedIds = useMemo(() => new Set(trayTiles.map((t) => t.id)), [trayTiles]);
  const availableRackTiles = useMemo(
    () => rackOrder.filter((t) => !usedIds.has(t.id)),
    [rackOrder, usedIds],
  );

  const allRoundWords = useMemo(() => {
    const unique = new Set<string>(
      puzzle.possibleWords.map((w) => w.toLocaleLowerCase('hu-HU')),
    );
    for (const item of solvedWords) {
      unique.add(item.word.toLocaleLowerCase('hu-HU'));
    }
    return Array.from(unique);
  }, [puzzle.possibleWords, solvedWords]);

  const lengthBreakdown = useMemo(() => {
    const totalByLen = new Map<number, number>();
    const foundByLen = new Map<number, number>();
    for (const w of allRoundWords) {
      totalByLen.set(w.length, (totalByLen.get(w.length) ?? 0) + 1);
    }
    for (const s of solvedWords) {
      const len = s.word.length;
      foundByLen.set(len, (foundByLen.get(len) ?? 0) + 1);
    }
    const items: { length: number; found: number; total: number }[] = [];
    for (let len = 3; len <= 8; len++) {
      const total = totalByLen.get(len) ?? 0;
      if (total > 0) {
        items.push({
          length: len,
          found: foundByLen.get(len) ?? 0,
          total,
        });
      }
    }
    return items;
  }, [allRoundWords, solvedWords]);

  const totalScore = useMemo(
    () => solvedWords.reduce((sum, w) => sum + w.score, 0),
    [solvedWords],
  );

  const triggerShake = useCallback((text: string) => {
    setFeedback({ kind: 'err', text });
    setShakeTray(true);
    window.setTimeout(() => setShakeTray(false), 340);
  }, []);

  const pickRackTile = useCallback((tile: LetterTile) => {
    if (finishedRef.current) return;
    soundEngine.playTileSelect();
    setTrayTiles((prev) => (prev.some((t) => t.id === tile.id) ? prev : [...prev, tile]));
    setFeedback(null);
  }, []);

  const removeTrayTileAt = useCallback((index: number) => {
    if (finishedRef.current) return;
    soundEngine.playTileRemove();
    setTrayTiles((prev) => prev.filter((_, i) => i !== index));
    setFeedback(null);
  }, []);

  const clearTray = useCallback(() => {
    if (trayTiles.length === 0) return;
    soundEngine.playTileRemove();
    setTrayTiles([]);
    setFeedback(null);
  }, [trayTiles.length]);

  const shuffleRack = useCallback(() => {
    soundEngine.playShuffle();
    setRackOrder((prev) => {
      const next = [...prev];
      for (let i = next.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [next[i], next[j]] = [next[j], next[i]];
      }
      return next;
    });
  }, []);

  const acceptValidWord = useCallback(
    (rawWord: string, normalized: string) => {
      setSolvedWords((prev) => {
        if (prev.some((s) => s.word.toLocaleLowerCase('hu-HU') === normalized)) {
          return prev;
        }
        const nextCombo = comboCount + 1;
        const scored = scoreWord(rawWord, nextCombo);
        const entry: SolvedWord = {
          word: rawWord,
          score: scored.score,
          baseLengthScore: scored.baseLengthScore,
          letterPoints: scored.letterPoints,
          comboMultiplier: scored.comboMultiplier,
          difficulty: scored.difficulty,
          timestamp: Date.now(),
        };
        soundEngine.playWordAccepted(normalized.length);
        setComboCount(nextCombo);
        setFeedback({
          kind: 'ok',
          text: `${rawWord} · +${scored.score} pont (${scored.difficulty}${
            scored.comboMultiplier > 1 ? ` · ×${scored.comboMultiplier}` : ''
          })`,
        });
        return [entry, ...prev];
      });
    },
    [comboCount],
  );

  const submitWord = useCallback(async () => {
    if (finishedRef.current || checkingWord) return;
    const rawWord = trayTiles.map((t) => t.char).join('');
    const normalized = rawWord.toLocaleLowerCase('hu-HU');

    if (normalized.length < 3) {
      soundEngine.playWordRejected();
      setComboCount(0);
      triggerShake('Legalább 3 betűből álló szót adj meg.');
      return;
    }

    if (solvedRef.current.some((s) => s.word.toLocaleLowerCase('hu-HU') === normalized)) {
      soundEngine.playWordRejected();
      setComboCount(0);
      triggerShake(`A(z) „${rawWord}” szót már megtaláltad ebben a körben.`);
      return;
    }

    if (isValidHungarianWord(normalized)) {
      addHungarianWord(normalized);
      setTrayTiles([]);
      acceptValidWord(rawWord, normalized);
      return;
    }

    if (serverValidatorDisabled) {
      soundEngine.playWordRejected();
      setComboCount(0);
      triggerShake(`A(z) „${rawWord}” nem szerepel az elfogadott szótárban.`);
      return;
    }

    setCheckingWord(true);
    setFeedback({ kind: 'info', text: `„${rawWord}” ellenőrzése...` });

    try {
      const res = await fetch('./api/words/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ word: normalized }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        serverValidatorDisabled = true;
        soundEngine.playWordRejected();
        setComboCount(0);
        triggerShake(`A(z) „${rawWord}” nem szerepel az elfogadott szótárban.`);
        return;
      }
      const data = (await res.json()) as { valid?: boolean; remoteUnavailable?: boolean };
      if (data.remoteUnavailable) {
        serverValidatorDisabled = true;
      }
      if (data.valid === true) {
        addHungarianWord(normalized);
        setTrayTiles([]);
        acceptValidWord(rawWord, normalized);
      } else {
        soundEngine.playWordRejected();
        setComboCount(0);
        triggerShake(`A(z) „${rawWord}” nem szerepel a magyar szótárban.`);
      }
    } catch {
      serverValidatorDisabled = true;
      soundEngine.playWordRejected();
      setComboCount(0);
      triggerShake(`A(z) „${rawWord}” nem szerepel az elfogadott szótárban.`);
    } finally {
      setCheckingWord(false);
    }
  }, [acceptValidWord, checkingWord, trayTiles, triggerShake]);

  // Direct Hungarian keyboard input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (finishedRef.current) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }

      if (e.key === 'Enter') {
        e.preventDefault();
        submitWord();
        return;
      }
      if (e.key === 'Backspace') {
        e.preventDefault();
        setTrayTiles((prev) => {
          if (prev.length === 0) return prev;
          soundEngine.playTileRemove();
          return prev.slice(0, -1);
        });
        setFeedback(null);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        clearTray();
        return;
      }
      if (e.key === ' ') {
        e.preventDefault();
        shuffleRack();
        return;
      }

      if (e.key.length === 1) {
        const upperKey = e.key.toLocaleUpperCase('hu-HU');
        const match = availableRackTiles.find((t) => t.char === upperKey);
        if (match) {
          e.preventDefault();
          pickRackTile(match);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [availableRackTiles, clearTray, pickRackTile, shuffleRack, submitWord]);

  const handleTraySlotDrop = (targetIndex: number) => {
    const drag = dragDataRef.current;
    dragDataRef.current = null;
    if (!drag) return;

    if (drag.source === 'tray') {
      if (drag.index === targetIndex) return;
      setTrayTiles((prev) => {
        const next = [...prev];
        const [moved] = next.splice(drag.index, 1);
        if (!moved) return prev;
        next.splice(targetIndex, 0, moved);
        return next;
      });
      soundEngine.playTileSelect();
    } else if (drag.source === 'rack') {
      const tile = availableRackTiles.find((t) => t.id === drag.tileId);
      if (!tile) return;
      setTrayTiles((prev) => {
        if (prev.some((t) => t.id === tile.id)) return prev;
        const next = [...prev];
        next.splice(targetIndex, 0, tile);
        return next;
      });
      soundEngine.playTileSelect();
    }
  };

  const handleTrayContainerDrop = () => {
    const drag = dragDataRef.current;
    dragDataRef.current = null;
    if (!drag) return;
    if (drag.source === 'rack') {
      const tile = availableRackTiles.find((t) => t.id === drag.tileId);
      if (tile) pickRackTile(tile);
    }
  };

  const handleRackDrop = () => {
    const drag = dragDataRef.current;
    dragDataRef.current = null;
    if (!drag) return;
    if (drag.source === 'tray') {
      removeTrayTileAt(drag.index);
    }
  };

  const currentWord = trayTiles.map((t) => t.char).join('');
  const currentPreviewReady =
    currentWord.length >= 3 &&
    isValidHungarianWord(currentWord) &&
    !solvedWords.some(
      (s) => s.word.toLocaleLowerCase('hu-HU') === currentWord.toLocaleLowerCase('hu-HU'),
    );

  return (
    <main className="max-w-6xl mx-auto px-6 py-8 space-y-6">
      {/* Unobtrusive Top HUD */}
      <section className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl px-6 py-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-6 tabular-nums">
            <div>
              <span className="block text-xs text-[#6E655B]">Hátralévő idő</span>
              <span
                className={`font-mono text-2xl font-semibold ${
                  timeLeft <= 10 ? 'text-[#A6755D]' : 'text-[#2E2A25]'
                }`}
              >
                {timeLeft} mp
              </span>
            </div>

            <div className="h-8 w-px bg-[#EFEAE0]" aria-hidden="true" />

            <div>
              <span className="block text-xs text-[#6E655B]">Összpontszám</span>
              <span className="font-mono text-2xl font-semibold text-[#5D7357]">
                {totalScore} pt
              </span>
            </div>

            <div className="h-8 w-px bg-[#EFEAE0]" aria-hidden="true" />

            <div>
              <span className="block text-xs text-[#6E655B]">Megtalált szavak</span>
              <span className="font-mono text-2xl font-semibold text-[#2E2A25]">
                {solvedWords.length} / {allRoundWords.length}
              </span>
            </div>

            {comboCount >= 2 && (
              <>
                <div className="h-8 w-px bg-[#EFEAE0]" aria-hidden="true" />
                <div>
                  <span className="block text-xs text-[#6E655B]">Sorozat-szorzó</span>
                  <span className="font-mono text-lg font-semibold text-[#A6755D]">
                    ×{Math.min(1.5, 1 + (comboCount - 1) * 0.1).toFixed(1)}
                  </span>
                </div>
              </>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Hangok bekapcsolása' : 'Hangok némítása'}
              className="p-2.5 text-[#6E655B] hover:text-[#2E2A25] bg-[#EFEAE0] rounded-lg transition-colors cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={finishNow}
              className="px-4 py-2 text-xs font-medium text-[#2E2A25] bg-[#EFEAE0] border border-[#DDD4C6] rounded-lg hover:bg-[#E7E0D3] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Kör befejezése
            </button>
          </div>
        </div>

        {/* Word count breakdown by letter length */}
        <div className="border-t border-[#EFEAE0] pt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs">
          <span className="text-[#6E655B] font-medium whitespace-nowrap">
            Kirakható szavak ({allRoundWords.length} db):
          </span>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 tabular-nums">
            {lengthBreakdown.map((item) => {
              const complete = item.found >= item.total;
              return (
                <span
                  key={item.length}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap ${
                    complete ? 'text-[#465941] font-semibold' : 'text-[#2E2A25]'
                  }`}
                >
                  <span className="text-[#6E655B] font-normal">{item.length} betűs:</span>
                  <span className="font-mono font-semibold">
                    {item.found}/{item.total}
                  </span>
                  {complete && (
                    <Check className="w-3.5 h-3.5 text-[#5D7357]" aria-label="Mind megtalálva" />
                  )}
                </span>
              );
            })}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Play Area */}
        <section className="lg:col-span-8 bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-6 sm:p-8 space-y-8">
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-1">
              <h1 className="font-display text-2xl font-semibold text-[#2E2A25]">
                Betűtálca és szóalkotás
              </h1>
              <p className="text-xs text-[#6E655B]">
                Kattints a betűkre, húzd őket sorrendbe, vagy gépeld be billentyűzettel.
              </p>
            </div>
            <span className="text-xs font-mono text-[#6E655B] tabular-nums whitespace-nowrap shrink-0">
              3–8 betű · {trayTiles.length} kijelölve
            </span>
          </div>

          {/* Answer Tray */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleTrayContainerDrop}
            className={`min-h-[104px] rounded-xl border-2 border-dashed p-4 flex flex-wrap items-center justify-center gap-2.5 transition-colors ${
              currentPreviewReady
                ? 'border-[#5D7357] bg-[#E8EDE5]/55'
                : 'border-[#DDD4C6] bg-[#F7F4EE]'
            } ${shakeTray ? 'animate-gentle-shake' : ''}`}
          >
            {trayTiles.length === 0 ? (
              <p className="text-sm text-[#6E655B] select-none">
                Válassz betűket alulról vagy kezdj el gépelni...
              </p>
            ) : (
              trayTiles.map((tile, idx) => (
                <button
                  key={tile.id}
                  type="button"
                  draggable
                  onDragStart={() => {
                    dragDataRef.current = { source: 'tray', index: idx, tileId: tile.id };
                  }}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.stopPropagation();
                    handleTraySlotDrop(idx);
                  }}
                  onClick={() => removeTrayTileAt(idx)}
                  title="Kattints a visszavételhez, vagy húzd másik helyre"
                  className="animate-tile-pop relative w-14 h-16 sm:w-16 sm:h-[70px] bg-[#FCFBF8] border border-[#5D7357]/60 rounded-xl shadow-sm hover:-translate-y-0.5 active:translate-y-0 transition-transform flex flex-col items-center justify-center cursor-grab active:cursor-grabbing select-none"
                >
                  <span className="text-2xl font-bold text-[#2E2A25] leading-none">
                    {tile.char}
                  </span>
                  <span className="text-[11px] font-mono text-[#6E655B] mt-1 tabular-nums">
                    {tile.points}
                  </span>
                </button>
              ))
            )}
          </div>

          {/* Feedback line (non-hue-only text + clear state) */}
          <div className="min-h-[24px] flex items-center justify-center text-sm">
            {feedback ? (
              <p
                className={`font-medium ${
                  feedback.kind === 'ok'
                    ? 'text-[#465941]'
                    : feedback.kind === 'err'
                      ? 'text-[#A6755D]'
                      : 'text-[#6E655B]'
                }`}
              >
                {feedback.text}
              </p>
            ) : currentPreviewReady ? (
              <p className="text-[#5D7357] font-medium">
                Érvényes szó — nyomd meg az Entert vagy a Beküldés gombot!
              </p>
            ) : (
              <p className="text-xs text-[#6E655B]">
                Enter: beküldés · Backspace: visszatörlés · Szóköz: keverés · Esc: törlés
              </p>
            )}
          </div>

          {/* Action Controls */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={shuffleRack}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#2E2A25] bg-[#EFEAE0] border border-[#DDD4C6] rounded-lg hover:bg-[#E7E0D3] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Shuffle className="w-4 h-4" />
              Keverés
            </button>

            <button
              type="button"
              onClick={clearTray}
              disabled={trayTiles.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#2E2A25] bg-[#EFEAE0] border border-[#DDD4C6] rounded-lg hover:bg-[#E7E0D3] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Törlés
            </button>

            <button
              type="button"
              onClick={() => void submitWord()}
              disabled={trayTiles.length < 3 || checkingWord}
              className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-[#FCFBF8] bg-[#5D7357] rounded-lg hover:bg-[#465941] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              {checkingWord ? 'Ellenőrzés...' : 'Beküldés'}
            </button>
          </div>

          {/* Available Scrambled Letter Rack */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleRackDrop}
            className="pt-4 border-t border-[#EFEAE0] flex flex-wrap items-center justify-center gap-3"
          >
            {rackOrder.map((tile, idx) => {
              const isUsed = usedIds.has(tile.id);
              return (
                <button
                  key={tile.id}
                  type="button"
                  disabled={isUsed}
                  draggable={!isUsed}
                  onDragStart={() => {
                    dragDataRef.current = { source: 'rack', index: idx, tileId: tile.id };
                  }}
                  onClick={() => pickRackTile(tile)}
                  className={`w-14 h-16 sm:w-16 sm:h-[70px] rounded-xl border flex flex-col items-center justify-center transition-all select-none ${
                    isUsed
                      ? 'bg-[#EFEAE0]/50 border-[#DDD4C6]/60 text-[#6E655B]/30 cursor-default scale-95'
                      : 'bg-[#FCFBF8] border-[#DDD4C6] text-[#2E2A25] shadow-sm hover:-translate-y-0.5 hover:border-[#5D7357] cursor-pointer'
                  }`}
                >
                  <span className="text-2xl font-bold leading-none">{tile.char}</span>
                  <span className="text-[11px] font-mono text-[#6E655B] mt-1 tabular-nums">
                    {tile.points}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Solved Words Ledger */}
        <aside className="lg:col-span-4 bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#EFEAE0] pb-3">
            <h2 className="font-display text-lg font-semibold text-[#2E2A25]">
              Kirakott szavak
            </h2>
            <span className="text-xs font-mono text-[#6E655B] tabular-nums">
              {solvedWords.length} / {allRoundWords.length} db
            </span>
          </div>

          {solvedWords.length === 0 ? (
            <p className="text-sm text-[#6E655B] py-6 leading-relaxed">
              Még nincs beküldött szó ebben a körben. A hosszabb és ékezetes szavak extra
              nehézségi pontot érnek.
            </p>
          ) : (
            <ul className="divide-y divide-[#EFEAE0] max-h-[380px] overflow-y-auto pr-1">
              {solvedWords.map((item) => (
                <li
                  key={item.word}
                  className="py-2.5 flex items-center justify-between gap-3 text-sm"
                >
                  <div className="min-w-0">
                    <span className="font-semibold text-[#2E2A25] tracking-wide">
                      {item.word}
                    </span>
                    <span className="block text-xs text-[#6E655B]">
                      {item.difficulty} · {item.word.length} betű
                    </span>
                  </div>
                  <span className="font-mono font-semibold text-[#5D7357] tabular-nums shrink-0">
                    +{item.score}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </main>
  );
}
