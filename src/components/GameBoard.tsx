import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, CircleDot, Delete, LayoutGrid, RotateCcw, Shuffle, Volume2, VolumeX } from 'lucide-react';
import { addHungarianWord, isValidHungarianWord, scoreWord } from '../data/hungarianLexicon';
import type {
  LetterTile,
  RoundCompletionPayload,
  RoundPuzzle,
  SolvedWord,
} from '../types/game';
import { soundEngine } from '../utils/sound';
import { LetterWheel } from './LetterWheel';

interface GameBoardProps {
  puzzle: RoundPuzzle;
  roundSeconds?: number;
  enableOvertime?: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onFinishRound: (payload: RoundCompletionPayload) => void;
}

type RoundPhase = 'ACTIVE' | 'TIME_UP_PROMPT' | 'OVERTIME';

const DEFAULT_ROUND_SECONDS = 90;
const INPUT_MODE_KEY = 'betuliget_input_mode';
type InputMode = 'wheel' | 'rack';
let serverValidatorDisabled = false;

function getInitialInputMode(): InputMode {
  if (typeof window === 'undefined') return 'rack';
  try {
    const saved = window.localStorage.getItem(INPUT_MODE_KEY);
    if (saved === 'wheel' || saved === 'rack') return saved;
  } catch {
    // Ignore storage access errors
  }
  const isTouchPrimary =
    typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  return isTouchPrimary || window.innerWidth < 1024 ? 'wheel' : 'rack';
}

export function GameBoard({
  puzzle,
  roundSeconds = DEFAULT_ROUND_SECONDS,
  enableOvertime = true,
  muted,
  onToggleMute,
  onFinishRound,
}: GameBoardProps) {
  const [timeLeft, setTimeLeft] = useState<number>(roundSeconds);
  const [phase, setPhase] = useState<RoundPhase>('ACTIVE');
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
  const [inputMode, setInputMode] = useState<InputMode>(getInitialInputMode);

  const changeInputMode = useCallback((mode: InputMode) => {
    setInputMode(mode);
    try {
      window.localStorage.setItem(INPUT_MODE_KEY, mode);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const dragDataRef = useRef<{ source: 'tray' | 'rack'; index: number; tileId: string } | null>(
    null,
  );
  const finishedRef = useRef(false);
  const phaseRef = useRef<RoundPhase>('ACTIVE');
  phaseRef.current = phase;
  const solvedRef = useRef<SolvedWord[]>([]);
  solvedRef.current = solvedWords;

  useEffect(() => {
    setTimeLeft(roundSeconds);
    setPhase('ACTIVE');
    setRackOrder(puzzle.tiles);
    setTrayTiles([]);
    setSolvedWords([]);
    setComboCount(0);
    setCheckingWord(false);
    setFeedback(null);
    finishedRef.current = false;
  }, [puzzle, roundSeconds]);

  const finishNow = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (phaseRef.current === 'ACTIVE') {
      soundEngine.playRoundEnd();
    }
    const officialSolved = solvedRef.current.filter((w) => !w.overtime);
    const overtimeSolved = solvedRef.current.filter((w) => Boolean(w.overtime));
    onFinishRound({
      officialSolved,
      overtimeSolved,
      lexiconMode: puzzle.lexiconMode,
    });
  }, [onFinishRound, puzzle.lexiconMode]);

  const enterOvertime = useCallback(() => {
    if (finishedRef.current) return;
    setPhase('OVERTIME');
    setTrayTiles([]);
    setComboCount(0);
    setFeedback({
      kind: 'info',
      text: `Versenyen kívüli gyakorlás — nyugodtan keresgélhetsz tovább, a ${roundSeconds} mp-es pontod már le van zárva.`,
    });
  }, [roundSeconds]);

  useEffect(() => {
    if (phase !== 'ACTIVE') return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          window.setTimeout(() => {
            if (!finishedRef.current && phaseRef.current === 'ACTIVE') {
              if (enableOvertime) {
                soundEngine.playRoundEnd();
                setPhase('TIME_UP_PROMPT');
              } else {
                finishNow();
              }
            }
          }, 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [enableOvertime, finishNow, phase]);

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

  const officialSolved = useMemo(
    () => solvedWords.filter((w) => !w.overtime),
    [solvedWords],
  );
  const overtimeSolved = useMemo(
    () => solvedWords.filter((w) => Boolean(w.overtime)),
    [solvedWords],
  );

  const officialScore = useMemo(
    () => officialSolved.reduce((sum, w) => sum + w.score, 0),
    [officialSolved],
  );

  const triggerShake = useCallback((text: string) => {
    setFeedback({ kind: 'err', text });
    setShakeTray(true);
    window.setTimeout(() => setShakeTray(false), 340);
  }, []);

  const isBoardLocked = finishedRef.current || phase === 'TIME_UP_PROMPT';

  const pickRackTile = useCallback((tile: LetterTile) => {
    if (finishedRef.current || phaseRef.current === 'TIME_UP_PROMPT') return;
    soundEngine.playTileSelect();
    setTrayTiles((prev) => (prev.some((t) => t.id === tile.id) ? prev : [...prev, tile]));
    setFeedback(null);
  }, []);

  const removeTrayTileAt = useCallback((index: number) => {
    if (finishedRef.current || phaseRef.current === 'TIME_UP_PROMPT') return;
    soundEngine.playTileRemove();
    setTrayTiles((prev) => prev.filter((_, i) => i !== index));
    setFeedback(null);
  }, []);

  const backspaceLastTile = useCallback(() => {
    if (finishedRef.current || phaseRef.current === 'TIME_UP_PROMPT') return;
    setTrayTiles((prev) => {
      if (prev.length === 0) return prev;
      soundEngine.playTileRemove();
      return prev.slice(0, -1);
    });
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
      const isOvertime = phaseRef.current === 'OVERTIME';
      setSolvedWords((prev) => {
        if (prev.some((s) => s.word.toLocaleLowerCase('hu-HU') === normalized)) {
          return prev;
        }
        const nextCombo = isOvertime ? 1 : comboCount + 1;
        const scored = scoreWord(rawWord, nextCombo);
        const entry: SolvedWord = {
          word: rawWord,
          score: scored.score,
          baseLengthScore: scored.baseLengthScore,
          letterPoints: scored.letterPoints,
          comboMultiplier: scored.comboMultiplier,
          difficulty: scored.difficulty,
          timestamp: Date.now(),
          overtime: isOvertime,
        };
        soundEngine.playWordAccepted(normalized.length);
        if (!isOvertime) {
          setComboCount(nextCombo);
        }
        setFeedback({
          kind: 'ok',
          text: isOvertime
            ? `${rawWord} · megvan! (versenyen kívül · ${scored.difficulty})`
            : `${rawWord} · +${scored.score} pont (${scored.difficulty}${
                scored.comboMultiplier > 1 ? ` · ×${scored.comboMultiplier}` : ''
              })`,
        });
        return [entry, ...prev];
      });
    },
    [comboCount],
  );

  const submitWord = useCallback(
    async (tilesOverride?: LetterTile[], clearOnReject = false) => {
      if (finishedRef.current || phaseRef.current === 'TIME_UP_PROMPT' || checkingWord) return;
      const activeTiles = tilesOverride ?? trayTiles;
      const rawWord = activeTiles.map((t) => t.char).join('');
      const normalized = rawWord.toLocaleLowerCase('hu-HU');

      if (normalized.length < 3) {
        soundEngine.playWordRejected();
        setComboCount(0);
        if (clearOnReject) setTrayTiles([]);
        triggerShake('Legalább 3 betűből álló szót adj meg.');
        return;
      }

      if (solvedRef.current.some((s) => s.word.toLocaleLowerCase('hu-HU') === normalized)) {
        soundEngine.playWordRejected();
        setComboCount(0);
        if (clearOnReject) setTrayTiles([]);
        triggerShake(`A(z) „${rawWord}” szót már megtaláltad ebben a körben.`);
        return;
      }

      if (isValidHungarianWord(normalized, puzzle.lexiconMode)) {
        if (puzzle.lexiconMode === 'standard') {
          addHungarianWord(normalized);
        }
        setTrayTiles([]);
        try {
          if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
            navigator.vibrate(14);
          }
        } catch {
          // Ignore unsupported haptics
        }
        acceptValidWord(rawWord, normalized);
        return;
      }

      // Tájszó módban szigorúan csak a kurált tájszó-gyűjteményt fogadjuk el
      if (puzzle.lexiconMode === 'dialect') {
        soundEngine.playWordRejected();
        setComboCount(0);
        if (clearOnReject) setTrayTiles([]);
        triggerShake(`A(z) „${rawWord}” nem szerepel a tájszó-gyűjteményben.`);
        return;
      }

      if (serverValidatorDisabled) {
        soundEngine.playWordRejected();
        setComboCount(0);
        if (clearOnReject) setTrayTiles([]);
        triggerShake(`A(z) „${rawWord}” nem szerepel az elfogadott szótárban.`);
        return;
      }

      setCheckingWord(true);
      if (clearOnReject) setTrayTiles([]);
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
          try {
            if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
              navigator.vibrate(14);
            }
          } catch {
            // Ignore unsupported haptics
          }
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
    },
    [acceptValidWord, checkingWord, puzzle.lexiconMode, trayTiles, triggerShake],
  );

  const handleSwipeSubmit = useCallback(
    (swipedTiles: LetterTile[]) => {
      void submitWord(swipedTiles, true);
    },
    [submitWord],
  );

  // Direct Hungarian keyboard input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (finishedRef.current || phaseRef.current === 'TIME_UP_PROMPT') return;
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
  const currentNormalized = currentWord.toLocaleLowerCase('hu-HU');
  const currentIsDuplicate =
    currentWord.length >= 3 &&
    solvedWords.some((s) => s.word.toLocaleLowerCase('hu-HU') === currentNormalized);
  const currentPreviewReady =
    currentWord.length >= 3 &&
    isValidHungarianWord(currentWord, puzzle.lexiconMode) &&
    !currentIsDuplicate;

  return (
    <main className="max-w-6xl mx-auto px-3 py-3 sm:px-6 sm:py-8 space-y-3 sm:space-y-6">
      {/* Compact Top HUD */}
      <section className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl px-4 py-3 sm:px-6 sm:py-4 space-y-2.5 sm:space-y-3">
        <div className="flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-3.5 sm:gap-6 tabular-nums min-w-0">
            <div>
              <span className="block text-[11px] sm:text-xs text-[#6E655B]">
                {phase === 'OVERTIME' ? 'Mód' : 'Idő'}
              </span>
              {phase === 'OVERTIME' ? (
                <span className="font-mono text-base sm:text-xl font-semibold text-[#A6755D] whitespace-nowrap">
                  Gyakorlás
                </span>
              ) : (
                <span
                  className={`font-mono text-lg sm:text-2xl font-semibold whitespace-nowrap ${
                    timeLeft <= 15 ? 'text-[#A6755D]' : 'text-[#2E2A25]'
                  }`}
                >
                  {timeLeft} mp
                </span>
              )}
            </div>

            <div className="h-7 sm:h-8 w-px bg-[#EFEAE0] shrink-0" aria-hidden="true" />

            <div>
              <span className="block text-[11px] sm:text-xs text-[#6E655B]">
                {phase === 'OVERTIME' ? 'Verseny pont' : 'Pont'}
              </span>
              <span className="font-mono text-lg sm:text-2xl font-semibold text-[#5D7357] whitespace-nowrap">
                {officialScore}
                <span className="hidden sm:inline"> pt</span>
              </span>
            </div>

            <div className="h-7 sm:h-8 w-px bg-[#EFEAE0] shrink-0" aria-hidden="true" />

            <div>
              <span className="block text-[11px] sm:text-xs text-[#6E655B]">Szavak</span>
              <span className="font-mono text-lg sm:text-2xl font-semibold text-[#2E2A25] whitespace-nowrap">
                {solvedWords.length}/{allRoundWords.length}
              </span>
            </div>

            {phase === 'ACTIVE' && comboCount >= 2 && (
              <>
                <div className="hidden sm:block h-8 w-px bg-[#EFEAE0]" aria-hidden="true" />
                <div className="hidden sm:block">
                  <span className="block text-xs text-[#6E655B]">Sorozat-szorzó</span>
                  <span className="font-mono text-lg font-semibold text-[#A6755D]">
                    ×{Math.min(1.5, 1 + (comboCount - 1) * 0.1).toFixed(1)}
                  </span>
                </div>
              </>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Hangok bekapcsolása' : 'Hangok némítása'}
              className="p-2.5 min-w-[40px] min-h-[40px] flex items-center justify-center text-[#6E655B] hover:text-[#2E2A25] bg-[#EFEAE0] rounded-lg transition-colors cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={finishNow}
              className={`px-3 sm:px-4 py-2 min-h-[40px] text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                phase === 'OVERTIME'
                  ? 'text-[#FCFBF8] bg-[#5D7357] hover:bg-[#465941]'
                  : 'text-[#2E2A25] bg-[#EFEAE0] border border-[#DDD4C6] hover:bg-[#E7E0D3]'
              }`}
            >
              {phase === 'OVERTIME' ? (
                <>
                  <span className="sm:hidden">Összesítő</span>
                  <span className="hidden sm:inline">Befejezés és összesítő</span>
                </>
              ) : (
                <>
                  <span className="sm:hidden">Vége</span>
                  <span className="hidden sm:inline">Kör befejezése</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Word count breakdown by letter length */}
        <div className="border-t border-[#EFEAE0] pt-2 sm:pt-3 flex flex-wrap items-center gap-x-3.5 sm:gap-x-5 gap-y-1 text-[11px] sm:text-xs">
          {puzzle.lexiconMode === 'dialect' && (
            <span className="font-semibold text-[#A6755D] whitespace-nowrap">
              Csak tájszavak ·
            </span>
          )}
          {phase === 'OVERTIME' && (
            <span className="font-medium text-[#A6755D] whitespace-nowrap">
              Versenyen kívüli töprengés ({overtimeSolved.length} plusz) ·
            </span>
          )}
          <span className="text-[#6E655B] font-medium whitespace-nowrap">
            Kirakható ({allRoundWords.length}):
          </span>
          <div className="flex flex-wrap items-center gap-x-3 sm:gap-x-5 gap-y-1 tabular-nums">
            {lengthBreakdown.map((item) => {
              const complete = item.found >= item.total;
              return (
                <span
                  key={item.length}
                  className={`inline-flex items-center gap-1 whitespace-nowrap ${
                    complete ? 'text-[#465941] font-semibold' : 'text-[#2E2A25]'
                  }`}
                >
                  <span className="text-[#6E655B] font-normal">
                    {item.length}
                    <span className="hidden sm:inline"> betűs</span>
                    <span className="sm:hidden">b</span>:
                  </span>
                  <span className="font-mono font-semibold">
                    {item.found}/{item.total}
                  </span>
                  {complete && (
                    <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#5D7357]" aria-label="Mind megtalálva" />
                  )}
                </span>
              );
            })}
            {comboCount >= 2 && (
              <span className="sm:hidden font-mono font-semibold text-[#A6755D]">
                ×{Math.min(1.5, 1 + (comboCount - 1) * 0.1).toFixed(1)}
              </span>
            )}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
        {/* Main Play Area */}
        <section className="lg:col-span-8 bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-3.5 sm:p-8 flex flex-col gap-3 sm:gap-5">
          {/* Play toolbar: title + input mode switch */}
          <div className="flex items-center justify-between gap-3">
            <div className="hidden sm:block space-y-0.5 min-w-0">
              <h1 className="font-display text-2xl font-semibold text-[#2E2A25]">
                {inputMode === 'wheel' ? 'Húzható betűkerék' : 'Betűtálca és szóalkotás'}
              </h1>
              <p className="text-xs text-[#6E655B]">
                {inputMode === 'wheel'
                  ? 'Húzd végig az ujjad a betűkön — elengedéskor azonnal beküldi a szót.'
                  : 'Kattints a betűkre, húzd őket sorrendbe, vagy gépeld be billentyűzettel.'}
              </p>
            </div>

            <span className="sm:hidden text-xs font-mono text-[#6E655B] tabular-nums whitespace-nowrap">
              {trayTiles.length}/8 betű
            </span>

            <div
              role="group"
              aria-label="Beviteli mód"
              className="inline-flex items-center gap-0.5 p-1 bg-[#EFEAE0] border border-[#DDD4C6]/80 rounded-lg shrink-0"
            >
              <button
                type="button"
                onClick={() => changeInputMode('wheel')}
                aria-pressed={inputMode === 'wheel'}
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation ${
                  inputMode === 'wheel'
                    ? 'bg-[#FCFBF8] text-[#2E2A25] shadow-sm'
                    : 'text-[#6E655B] hover:text-[#2E2A25]'
                }`}
              >
                <CircleDot className="w-3.5 h-3.5 shrink-0" />
                <span>Kör</span>
              </button>
              <button
                type="button"
                onClick={() => changeInputMode('rack')}
                aria-pressed={inputMode === 'rack'}
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation ${
                  inputMode === 'rack'
                    ? 'bg-[#FCFBF8] text-[#2E2A25] shadow-sm'
                    : 'text-[#6E655B] hover:text-[#2E2A25]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                <span>Tálca</span>
              </button>
            </div>
          </div>

          {/* Answer Tray */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleTrayContainerDrop}
            className={`order-1 ${
              inputMode === 'wheel' ? 'min-h-[58px] sm:min-h-[84px]' : 'min-h-[68px] sm:min-h-[104px]'
            } rounded-xl border-2 border-dashed p-1.5 sm:p-4 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2.5 transition-colors ${
              currentIsDuplicate
                ? 'border-[#A6755D] bg-[#F3E9E2]/60'
                : currentPreviewReady
                  ? 'border-[#5D7357] bg-[#E8EDE5]/55'
                  : 'border-[#DDD4C6] bg-[#F7F4EE]'
            } ${shakeTray ? 'animate-gentle-shake' : ''}`}
          >
            {trayTiles.length === 0 ? (
              <p className="text-xs sm:text-sm text-[#6E655B] select-none text-center px-2">
                {inputMode === 'wheel' ? (
                  <>
                    <span className="sm:hidden">Húzd az ujjad a betűkön — elengedéskor beküldi</span>
                    <span className="hidden sm:inline">
                      Húzd sorrendben a betűket, vagy kezdj el gépelni...
                    </span>
                  </>
                ) : (
                  <>
                    <span className="sm:hidden">Érintsd meg a lenti betűket...</span>
                    <span className="hidden sm:inline">
                      Válassz betűket alulról vagy kezdj el gépelni...
                    </span>
                  </>
                )}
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
                  className={`animate-tile-pop relative ${
                    inputMode === 'wheel'
                      ? 'w-[34px] h-[44px] sm:w-12 sm:h-14 md:w-14 md:h-16'
                      : 'w-[36px] h-[48px] sm:w-14 sm:h-16 md:w-16 md:h-[70px]'
                  } bg-[#FCFBF8] border border-[#5D7357]/60 rounded-lg sm:rounded-xl shadow-sm hover:-translate-y-0.5 active:scale-95 transition-transform flex flex-col items-center justify-center cursor-pointer sm:cursor-grab sm:active:cursor-grabbing select-none touch-manipulation`}
                >
                  <span className="text-lg sm:text-2xl font-bold text-[#2E2A25] leading-none">
                    {tile.char}
                  </span>
                  <span className="text-[10px] sm:text-[11px] font-mono text-[#6E655B] mt-0.5 sm:mt-1 tabular-nums leading-none">
                    {tile.points}
                  </span>
                </button>
              ))
            )}
          </div>

          {/* Feedback line (non-hue-only text + clear state) */}
          <div className="order-2 min-h-[20px] sm:min-h-[24px] flex items-center justify-center text-center text-xs sm:text-sm">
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
            ) : currentIsDuplicate ? (
              <p className="text-[#A6755D] font-medium">
                Ezt a szót már megtaláltad ebben a körben.
              </p>
            ) : currentPreviewReady ? (
              <p className="text-[#465941] font-medium">
                {inputMode === 'wheel'
                  ? 'Érvényes szó — engedd el a beküldéshez!'
                  : 'Érvényes szó — nyomd meg a Beküldést!'}
              </p>
            ) : (
              <p className="text-xs text-[#6E655B]">
                {inputMode === 'wheel' ? (
                  <span>
                    <span className="sm:hidden">Visszahúzással törölheted az utolsó betűt</span>
                    <span className="hidden sm:inline">
                      Húzás: azonnali beküldés · Visszahúzás: utolsó betű törlése · Szóköz: keverés
                    </span>
                  </span>
                ) : (
                  <span>
                    <span className="sm:hidden">3–8 betű · {trayTiles.length} kijelölve</span>
                    <span className="hidden sm:inline">
                      Enter: beküldés · Backspace: visszatörlés · Szóköz: keverés · Esc: törlés
                    </span>
                  </span>
                )}
              </p>
            )}
          </div>

          {inputMode === 'wheel' ? (
            <>
              {/* Circular Swipe-to-Connect Letter Wheel */}
              <div className="order-3 py-1 sm:py-2 w-full flex justify-center">
                <LetterWheel
                  tiles={rackOrder}
                  trayTiles={trayTiles}
                  isValidPreview={currentPreviewReady}
                  isDuplicatePreview={currentIsDuplicate}
                  disabled={checkingWord || isBoardLocked}
                  onTrayChange={(next) => {
                    setTrayTiles(next);
                    setFeedback(null);
                  }}
                  onSwipeSubmit={handleSwipeSubmit}
                  onShuffle={shuffleRack}
                />
              </div>

              {/* Compact single-row controls beneath wheel so everything fits cleanly above the fold */}
              <div className="order-4 grid grid-cols-4 sm:flex sm:flex-wrap sm:items-center sm:justify-center gap-2 sm:gap-3 pt-1">
                <button
                  type="button"
                  onClick={shuffleRack}
                  className="inline-flex items-center justify-center gap-1.5 px-2 sm:px-4 py-2.5 min-h-[44px] text-xs sm:text-sm font-medium text-[#2E2A25] bg-[#EFEAE0] border border-[#DDD4C6] rounded-xl sm:rounded-lg hover:bg-[#E7E0D3] active:scale-95 transition-all whitespace-nowrap shrink-0 cursor-pointer touch-manipulation"
                >
                  <Shuffle className="w-4 h-4 shrink-0" />
                  <span>Kever</span>
                </button>

                <button
                  type="button"
                  onClick={backspaceLastTile}
                  disabled={trayTiles.length === 0}
                  className="inline-flex items-center justify-center gap-1.5 px-2 sm:px-4 py-2.5 min-h-[44px] text-xs sm:text-sm font-medium text-[#2E2A25] bg-[#EFEAE0] border border-[#DDD4C6] rounded-xl sm:rounded-lg hover:bg-[#E7E0D3] active:scale-95 disabled:opacity-45 disabled:cursor-not-allowed transition-all whitespace-nowrap shrink-0 cursor-pointer touch-manipulation"
                >
                  <Delete className="w-4 h-4 shrink-0" />
                  <span>Vissza</span>
                </button>

                <button
                  type="button"
                  onClick={clearTray}
                  disabled={trayTiles.length === 0}
                  className="inline-flex items-center justify-center gap-1.5 px-2 sm:px-4 py-2.5 min-h-[44px] text-xs sm:text-sm font-medium text-[#2E2A25] bg-[#EFEAE0] border border-[#DDD4C6] rounded-xl sm:rounded-lg hover:bg-[#E7E0D3] active:scale-95 disabled:opacity-45 disabled:cursor-not-allowed transition-all whitespace-nowrap shrink-0 cursor-pointer touch-manipulation"
                >
                  <RotateCcw className="w-4 h-4 shrink-0" />
                  <span>Töröl</span>
                </button>

                <button
                  type="button"
                  onClick={() => void submitWord()}
                  disabled={trayTiles.length < 3 || checkingWord}
                  className="inline-flex items-center justify-center gap-1.5 px-2 sm:px-5 py-2.5 min-h-[44px] text-xs sm:text-sm font-semibold text-[#FCFBF8] bg-[#5D7357] rounded-xl sm:rounded-lg hover:bg-[#465941] active:scale-95 disabled:opacity-45 disabled:cursor-not-allowed transition-all whitespace-nowrap shrink-0 cursor-pointer touch-manipulation"
                >
                  <Check className="w-4 h-4 shrink-0" />
                  <span className="sm:hidden">{checkingWord ? '...' : 'OK'}</span>
                  <span className="hidden sm:inline">
                    {checkingWord ? 'Ellenőrzés...' : 'Beküldés'}
                  </span>
                </button>
              </div>
            </>
          ) : (
            <>
              {/* Available Scrambled Letter Rack: big 4x2 touch grid on mobile, row on desktop */}
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleRackDrop}
                className="order-3 sm:order-4 pt-1 sm:pt-4 sm:border-t sm:border-[#EFEAE0] grid grid-cols-4 gap-2.5 sm:flex sm:flex-wrap sm:items-center sm:justify-center sm:gap-3"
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
                      className={`h-[62px] sm:w-14 sm:h-16 md:w-16 md:h-[70px] rounded-xl border flex flex-col items-center justify-center transition-all select-none touch-manipulation ${
                        isUsed
                          ? 'bg-[#EFEAE0]/50 border-[#DDD4C6]/60 text-[#6E655B]/30 cursor-default scale-95'
                          : 'bg-[#FCFBF8] border-[#DDD4C6] text-[#2E2A25] shadow-sm hover:-translate-y-0.5 hover:border-[#5D7357] active:scale-95 active:bg-[#E8EDE5]/60 cursor-pointer'
                      }`}
                    >
                      <span className="text-2xl font-bold leading-none">{tile.char}</span>
                      <span className="text-[11px] font-mono text-[#6E655B] mt-1 tabular-nums leading-none">
                        {tile.points}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Action Controls: thumb-zone stacked bar on mobile, inline row on desktop */}
              <div className="order-4 sm:order-3 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center sm:justify-center gap-2 sm:gap-3 pt-1 sm:pt-0">
                <div className="grid grid-cols-3 sm:flex items-center gap-2 sm:gap-3">
                  <button
                    type="button"
                    onClick={shuffleRack}
                    className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2.5 min-h-[46px] text-xs sm:text-sm font-medium text-[#2E2A25] bg-[#EFEAE0] border border-[#DDD4C6] rounded-xl sm:rounded-lg hover:bg-[#E7E0D3] active:scale-95 transition-all whitespace-nowrap shrink-0 cursor-pointer touch-manipulation"
                  >
                    <Shuffle className="w-4 h-4 shrink-0" />
                    <span>Kever</span>
                  </button>

                  <button
                    type="button"
                    onClick={backspaceLastTile}
                    disabled={trayTiles.length === 0}
                    className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2.5 min-h-[46px] text-xs sm:text-sm font-medium text-[#2E2A25] bg-[#EFEAE0] border border-[#DDD4C6] rounded-xl sm:rounded-lg hover:bg-[#E7E0D3] active:scale-95 disabled:opacity-45 disabled:cursor-not-allowed transition-all whitespace-nowrap shrink-0 cursor-pointer touch-manipulation"
                  >
                    <Delete className="w-4 h-4 shrink-0" />
                    <span>Vissza</span>
                  </button>

                  <button
                    type="button"
                    onClick={clearTray}
                    disabled={trayTiles.length === 0}
                    className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2.5 min-h-[46px] text-xs sm:text-sm font-medium text-[#2E2A25] bg-[#EFEAE0] border border-[#DDD4C6] rounded-xl sm:rounded-lg hover:bg-[#E7E0D3] active:scale-95 disabled:opacity-45 disabled:cursor-not-allowed transition-all whitespace-nowrap shrink-0 cursor-pointer touch-manipulation"
                  >
                    <RotateCcw className="w-4 h-4 shrink-0" />
                    <span>Töröl</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => void submitWord()}
                  disabled={trayTiles.length < 3 || checkingWord}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 sm:py-2.5 min-h-[52px] sm:min-h-[46px] text-base sm:text-sm font-semibold text-[#FCFBF8] bg-[#5D7357] rounded-xl sm:rounded-lg hover:bg-[#465941] active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed transition-all whitespace-nowrap shrink-0 cursor-pointer touch-manipulation"
                >
                  <Check className="w-5 h-5 sm:w-4 sm:h-4 shrink-0" />
                  {checkingWord ? 'Ellenőrzés...' : 'Beküldés'}
                </button>
              </div>
            </>
          )}
        </section>

        {/* Solved Words Ledger */}
        <aside className="lg:col-span-4 bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-4 sm:p-6 space-y-3 sm:space-y-4">
          <div className="flex items-center justify-between border-b border-[#EFEAE0] pb-2.5 sm:pb-3">
            <h2 className="font-display text-base sm:text-lg font-semibold text-[#2E2A25]">
              Kirakott szavak
            </h2>
            <span className="text-xs font-mono text-[#6E655B] tabular-nums">
              {solvedWords.length} / {allRoundWords.length} db
            </span>
          </div>

          {solvedWords.length === 0 ? (
            <p className="text-xs sm:text-sm text-[#6E655B] py-3 sm:py-6 leading-relaxed">
              Még nincs beküldött szó ebben a körben. A hosszabb és ékezetes szavak extra
              nehézségi pontot érnek.
            </p>
          ) : (
            <ul className="divide-y divide-[#EFEAE0] max-h-[260px] sm:max-h-[380px] overflow-y-auto pr-1">
              {solvedWords.map((item) => (
                <li
                  key={item.word}
                  className="py-2 sm:py-2.5 flex items-center justify-between gap-3 text-sm"
                >
                  <div className="min-w-0">
                    <span className="font-semibold text-[#2E2A25] tracking-wide">
                      {item.word}
                    </span>
                    <span className="block text-xs text-[#6E655B]">
                      {item.difficulty} · {item.word.length} betű
                      {item.overtime ? ' · gyakorlás' : ''}
                    </span>
                  </div>
                  {item.overtime ? (
                    <span className="text-xs font-medium text-[#A6755D] shrink-0">
                      versenyen kívül
                    </span>
                  ) : (
                    <span className="font-mono font-semibold text-[#5D7357] tabular-nums shrink-0">
                      +{item.score}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>

      {/* Time-up Choice Modal: Official results vs Overtime practice (missed words stay hidden!) */}
      {phase === 'TIME_UP_PROMPT' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="time-up-heading"
          className="fixed inset-0 z-50 bg-[#2E2A25]/45 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-[#FCFBF8] border border-[#DDD4C6] rounded-2xl p-6 sm:p-7 space-y-5 shadow-lg">
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[#A6755D]">
                {puzzle.lexiconMode === 'dialect'
                  ? `${roundSeconds} másodperces tájszó-kör`
                  : `${roundSeconds} másodperces versenykör`}
              </p>
              <h2
                id="time-up-heading"
                className="font-display text-2xl font-semibold text-[#2E2A25]"
              >
                Lejárt az idő!
              </h2>
              <p className="text-sm leading-relaxed text-[#6E655B]">
                A hivatalos eredményed lezárult:{' '}
                <strong className="text-[#2E2A25] font-mono tabular-nums">
                  {officialScore} pont
                </strong>{' '}
                ({officialSolved.length} / {allRoundWords.length} szó). Megnézed az összesítőt,
                vagy töprengsz még időkorlát nélkül, versenyen kívül?
              </p>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={finishNow}
                className="w-full py-3 px-5 min-h-[48px] text-sm font-semibold text-[#FCFBF8] bg-[#5D7357] hover:bg-[#465941] rounded-xl transition-colors cursor-pointer"
              >
                Eredmény megtekintése
              </button>
              <button
                type="button"
                onClick={enterOvertime}
                className="w-full py-3 px-5 min-h-[48px] text-sm font-medium text-[#2E2A25] bg-[#EFEAE0] border border-[#DDD4C6] hover:bg-[#E7E0D3] rounded-xl transition-colors cursor-pointer"
              >
                Töprengés tovább (versenyen kívül)
              </button>
            </div>

            <p className="text-[11px] text-[#6E655B] text-center">
              A versenyen kívül talált szavak nem módosítják a hivatalos pontszámot és a toplistát.
            </p>
          </div>
        </div>
      )}
    </main>
  );
}
