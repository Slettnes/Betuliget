import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Clock,
  Compass,
  Eye,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { getDialectEntry } from '../data/hungarianDialects';
import {
  WORD_SEA_SECONDS,
  WORD_SEA_SIZE,
  extractWordFromCells,
  generateWordSeaPuzzle,
  getDirectionLabelHu,
  getLineCellsBetween,
} from '../data/wordSeaGenerator';
import { recordDailyGameStat, recordWordSeaLeaderboardEntry } from '../firebase';
import type {
  LexiconMode,
  WordSeaCell,
  WordSeaPuzzle,
  WordSeaTargetWord,
} from '../types/game';
import { soundEngine } from '../utils/sound';

interface WordSeaGameProps {
  lexiconMode: LexiconMode;
  onChangeLexiconMode: (mode: LexiconMode) => void;
  enableDialectMode?: boolean;
  enableOvertime?: boolean;
  leaderboardLimit?: number;
  user: User | null;
  muted: boolean;
  onToggleMute: () => void;
  onBackToMenu: () => void;
  onOpenWordSeaLeaderboard: () => void;
}

type WordSeaPhase = 'ACTIVE' | 'TIME_UP_PROMPT' | 'OVERTIME' | 'SUMMARY';

interface WordSeaLocalStats {
  played: number;
  bestScore: number;
  mostWords: number;
}

const LOCAL_STATS_KEY = 'betuliget_wordsea_stats';

function readLocalStats(): WordSeaLocalStats {
  try {
    const raw = window.localStorage.getItem(LOCAL_STATS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<WordSeaLocalStats>;
      return {
        played: Math.max(0, Number(parsed.played ?? 0)),
        bestScore: Math.max(0, Number(parsed.bestScore ?? 0)),
        mostWords: Math.max(0, Number(parsed.mostWords ?? 0)),
      };
    }
  } catch {
    // ignore storage errors
  }
  return { played: 0, bestScore: 0, mostWords: 0 };
}

function saveLocalStats(score: number, wordsCount: number): WordSeaLocalStats {
  const cur = readLocalStats();
  const next: WordSeaLocalStats = {
    played: cur.played + 1,
    bestScore: Math.max(cur.bestScore, score),
    mostWords: Math.max(cur.mostWords, wordsCount),
  };
  try {
    window.localStorage.setItem(LOCAL_STATS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

function cellKey(row: number, col: number): string {
  return `${row},${col}`;
}

function formatClock(totalSeconds: number): string {
  const clamped = Math.max(0, totalSeconds);
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

function getCellFromPoint(clientX: number, clientY: number): WordSeaCell | null {
  const el = document.elementFromPoint(clientX, clientY);
  if (!(el instanceof Element)) return null;
  const cellEl = el.closest('[data-ws-row][data-ws-col]');
  if (!cellEl) return null;
  const row = Number(cellEl.getAttribute('data-ws-row'));
  const col = Number(cellEl.getAttribute('data-ws-col'));
  if (!Number.isInteger(row) || !Number.isInteger(col)) return null;
  if (row < 0 || row >= WORD_SEA_SIZE || col < 0 || col >= WORD_SEA_SIZE) return null;
  return { row, col };
}

function cellCenterPercent(cell: WordSeaCell): { x: number; y: number } {
  const step = 100 / WORD_SEA_SIZE;
  return {
    x: cell.col * step + step / 2,
    y: cell.row * step + step / 2,
  };
}

export function WordSeaGame({
  lexiconMode,
  onChangeLexiconMode,
  enableDialectMode = true,
  enableOvertime = true,
  leaderboardLimit = 10,
  user,
  muted,
  onToggleMute,
  onBackToMenu,
  onOpenWordSeaLeaderboard,
}: WordSeaGameProps) {
  const effectiveMode: LexiconMode = enableDialectMode ? lexiconMode : 'standard';

  const [puzzle, setPuzzle] = useState<WordSeaPuzzle>(() =>
    generateWordSeaPuzzle(effectiveMode),
  );
  const [phase, setPhase] = useState<WordSeaPhase>('ACTIVE');
  const [secondsLeft, setSecondsLeft] = useState(WORD_SEA_SECONDS);
  const [officialWords, setOfficialWords] = useState<WordSeaTargetWord[]>([]);
  const [overtimeWords, setOvertimeWords] = useState<WordSeaTargetWord[]>([]);

  const [dragStart, setDragStart] = useState<WordSeaCell | null>(null);
  const [tapAnchor, setTapAnchor] = useState<WordSeaCell | null>(null);
  const [previewCells, setPreviewCells] = useState<WordSeaCell[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  const [feedback, setFeedback] = useState<{
    kind: 'ok' | 'dup' | 'err';
    text: string;
  } | null>(null);
  const [highlightedWord, setHighlightedWord] = useState<WordSeaTargetWord | null>(null);

  const [savingResult, setSavingResult] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [localStats, setLocalStats] = useState<WordSeaLocalStats>(() => readLocalStats());

  const resultSubmittedRef = useRef(false);
  const feedbackTimerRef = useRef<number | null>(null);
  const pointerMovedRef = useRef(false);
  const dragStartRef = useRef<WordSeaCell | null>(null);
  const previewCellsRef = useRef<WordSeaCell[]>([]);
  const isDraggingRef = useRef(false);
  const activeModeRef = useRef<LexiconMode>(effectiveMode);

  // Lookup map for all valid words on the current grid
  const targetWordMap = useMemo(() => {
    const map = new Map<string, WordSeaTargetWord>();
    for (const item of puzzle.words) {
      map.set(item.word, item);
    }
    return map;
  }, [puzzle.words]);

  const officialWordSet = useMemo(
    () => new Set(officialWords.map((w) => w.word)),
    [officialWords],
  );
  const overtimeWordSet = useMemo(
    () => new Set(overtimeWords.map((w) => w.word)),
    [overtimeWords],
  );
  const allFoundSet = useMemo(() => {
    const set = new Set<string>(officialWordSet);
    for (const w of overtimeWordSet) set.add(w);
    return set;
  }, [officialWordSet, overtimeWordSet]);

  const foundCellKeys = useMemo(() => {
    const keys = new Set<string>();
    for (const w of officialWords) {
      for (const c of w.cells) keys.add(cellKey(c.row, c.col));
    }
    for (const w of overtimeWords) {
      for (const c of w.cells) keys.add(cellKey(c.row, c.col));
    }
    return keys;
  }, [officialWords, overtimeWords]);

  const previewCellKeys = useMemo(
    () => new Set(previewCells.map((c) => cellKey(c.row, c.col))),
    [previewCells],
  );

  const highlightCellKeys = useMemo(() => {
    if (!highlightedWord) return new Set<string>();
    return new Set(highlightedWord.cells.map((c) => cellKey(c.row, c.col)));
  }, [highlightedWord]);

  const officialScore = useMemo(
    () => officialWords.reduce((sum, w) => sum + w.score, 0),
    [officialWords],
  );

  const showFeedback = useCallback(
    (kind: 'ok' | 'dup' | 'err', text: string) => {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
      setFeedback({ kind, text });
      feedbackTimerRef.current = window.setTimeout(() => {
        setFeedback(null);
        feedbackTimerRef.current = null;
      }, 2200);
    },
    [],
  );

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  const finalizeAndRecordResult = useCallback(
    async (
      finalOfficialWords: WordSeaTargetWord[],
      finishedMode: LexiconMode,
    ) => {
      if (resultSubmittedRef.current) return;
      resultSubmittedRef.current = true;

      const score = finalOfficialWords.reduce((sum, w) => sum + w.score, 0);
      const wordsCount = finalOfficialWords.length;
      const updatedLocal = saveLocalStats(score, wordsCount);
      setLocalStats(updatedLocal);

      void recordDailyGameStat({
        game: 'wordsea',
        score,
        isGuest: !user,
      });

      if (!user) {
        setSaveMessage(null);
        return;
      }

      if (wordsCount < 1 || score < 1) {
        setSaveMessage(
          'Legalább 1 versenyidőben megtalált szó szükséges a Szótenger toplistára kerüléshez.',
        );
        return;
      }

      const longest = [...finalOfficialWords].sort(
        (a, b) => b.word.length - a.word.length || b.score - a.score,
      )[0];

      setSavingResult(true);
      setSaveMessage(null);
      try {
        const saved = await recordWordSeaLeaderboardEntry(user, {
          score,
          wordsCount,
          longestWord: longest.word,
          lexiconMode: finishedMode,
        });
        setSaveMessage(
          saved
            ? `Hivatalos 150 mp-es eredmény rögzítve a Szótenger Top ${leaderboardLimit} toplistára (${finishedMode === 'dialect' ? 'Tájszavak' : 'Köznyelvi'}).`
            : 'Az eredmény nem felelt meg a toplista-feltételeknek.',
        );
      } catch (err) {
        setSaveMessage(
          err instanceof Error
            ? `Mentési hiba: ${err.message}`
            : 'Nem sikerült menteni a Szótenger eredményt.',
        );
      } finally {
        setSavingResult(false);
      }
    },
    [leaderboardLimit, user],
  );

  const startNewGame = useCallback(
    (modeToUse: LexiconMode) => {
      activeModeRef.current = modeToUse;
      resultSubmittedRef.current = false;
      setPuzzle(generateWordSeaPuzzle(modeToUse));
      setPhase('ACTIVE');
      setSecondsLeft(WORD_SEA_SECONDS);
      setOfficialWords([]);
      setOvertimeWords([]);
      setDragStart(null);
      setTapAnchor(null);
      setPreviewCells([]);
      setIsDragging(false);
      dragStartRef.current = null;
      previewCellsRef.current = [];
      isDraggingRef.current = false;
      setFeedback(null);
      setHighlightedWord(null);
      setSaveMessage(null);
      setSavingResult(false);
    },
    [],
  );

  // If lexiconMode changes externally (or via the toggle), start a fresh grid
  useEffect(() => {
    if (effectiveMode !== activeModeRef.current) {
      startNewGame(effectiveMode);
    }
  }, [effectiveMode, startNewGame]);

  // Official 150-second countdown timer
  useEffect(() => {
    if (phase !== 'ACTIVE') return;
    const timerId = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timerId);
          soundEngine.playRoundEnd();
          if (enableOvertime) {
            setPhase('TIME_UP_PROMPT');
          } else {
            setPhase('SUMMARY');
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timerId);
  }, [enableOvertime, phase]);

  // Save official 120s score whenever we enter SUMMARY
  useEffect(() => {
    if (phase === 'SUMMARY') {
      void finalizeAndRecordResult(officialWords, puzzle.lexiconMode);
    }
  }, [finalizeAndRecordResult, officialWords, phase, puzzle.lexiconMode]);

  const submitCells = useCallback(
    (cells: WordSeaCell[]) => {
      if (phase !== 'ACTIVE' && phase !== 'OVERTIME') return;
      if (cells.length < 3) return;

      const forwardWord = extractWordFromCells(puzzle.grid, cells);
      const reversedWord = Array.from(forwardWord).reverse().join('');

      const matched = targetWordMap.get(forwardWord) ?? targetWordMap.get(reversedWord);
      if (!matched) {
        soundEngine.playWordRejected();
        showFeedback(
          'err',
          `Nem szerepel a szótárban: „${forwardWord.toLocaleUpperCase('hu-HU')}”`,
        );
        return;
      }

      if (allFoundSet.has(matched.word)) {
        soundEngine.playWordRejected();
        showFeedback(
          'dup',
          `Már megtaláltad: ${matched.word.toLocaleUpperCase('hu-HU')}`,
        );
        return;
      }

      soundEngine.playWordAccepted(matched.word.length);
      const isOvertime = phase === 'OVERTIME';
      if (isOvertime) {
        setOvertimeWords((prev) => [matched, ...prev]);
        showFeedback(
          'ok',
          `Ráadás találat: ${matched.word.toLocaleUpperCase('hu-HU')} (versenyen kívül)`,
        );
      } else {
        setOfficialWords((prev) => {
          const next = [matched, ...prev];
          if (next.length >= puzzle.words.length) {
            soundEngine.playRoundEnd();
            window.setTimeout(() => setPhase('SUMMARY'), 250);
          }
          return next;
        });
        showFeedback(
          'ok',
          `+${matched.score} pt — ${matched.word.toLocaleUpperCase('hu-HU')}`,
        );
      }
    },
    [allFoundSet, phase, puzzle.grid, puzzle.words.length, showFeedback, targetWordMap],
  );

  // Release pointer globally so dragging off the grid still cleanly resolves
  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (!isDraggingRef.current || !dragStartRef.current) return;
      const cell = getCellFromPoint(e.clientX, e.clientY);
      if (!cell) return;
      if (
        cell.row !== dragStartRef.current.row ||
        cell.col !== dragStartRef.current.col
      ) {
        pointerMovedRef.current = true;
      }
      const line = getLineCellsBetween(dragStartRef.current, cell);
      previewCellsRef.current = line;
      setPreviewCells(line);
    };

    const handlePointerUp = () => {
      if (!isDraggingRef.current) return;
      const start = dragStartRef.current;
      const line = previewCellsRef.current;
      const moved = pointerMovedRef.current;

      isDraggingRef.current = false;
      setIsDragging(false);
      dragStartRef.current = null;
      setDragStart(null);

      if (moved && line.length >= 3) {
        setTapAnchor(null);
        previewCellsRef.current = [];
        setPreviewCells([]);
        submitCells(line);
      } else if (moved && line.length === 2) {
        setTapAnchor(null);
        previewCellsRef.current = [];
        setPreviewCells([]);
        showFeedback('err', 'Legalább 3 betűs szót jelölj ki.');
      } else if (!moved && start) {
        // Single tap -> two-tap selection mode
        setTapAnchor((prev) => {
          if (!prev) {
            previewCellsRef.current = [start];
            setPreviewCells([start]);
            return start;
          }
          if (prev.row === start.row && prev.col === start.col) {
            previewCellsRef.current = [];
            setPreviewCells([]);
            return null;
          }
          const twoTapLine = getLineCellsBetween(prev, start);
          previewCellsRef.current = [];
          setPreviewCells([]);
          if (twoTapLine.length >= 3) {
            submitCells(twoTapLine);
          } else {
            showFeedback('err', 'Legalább 3 betűs szót jelölj ki.');
          }
          return null;
        });
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [showFeedback, submitCells]);

  const handleCellPointerDown = (cell: WordSeaCell, e: React.PointerEvent) => {
    if (phase !== 'ACTIVE' && phase !== 'OVERTIME') return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    soundEngine.playTileSelect();

    isDraggingRef.current = true;
    pointerMovedRef.current = false;
    dragStartRef.current = cell;
    setIsDragging(true);
    setDragStart(cell);

    if (tapAnchor && (tapAnchor.row !== cell.row || tapAnchor.col !== cell.col)) {
      const line = getLineCellsBetween(tapAnchor, cell);
      previewCellsRef.current = line;
      setPreviewCells(line);
    } else {
      previewCellsRef.current = [cell];
      setPreviewCells([cell]);
    }
  };

  const handleCellPointerEnter = (cell: WordSeaCell) => {
    if (isDraggingRef.current || !tapAnchor) return;
    if (phase !== 'ACTIVE' && phase !== 'OVERTIME') return;
    const line = getLineCellsBetween(tapAnchor, cell);
    previewCellsRef.current = line;
    setPreviewCells(line);
  };

  const previewWord =
    previewCells.length > 0 ? extractWordFromCells(puzzle.grid, previewCells) : '';

  const missedWords = useMemo(
    () => puzzle.words.filter((w) => !allFoundSet.has(w.word)),
    [allFoundSet, puzzle.words],
  );

  const directionBreakdown = useMemo(() => {
    const counts = { horizontal: 0, vertical: 0, diagonal: 0 };
    for (const w of officialWords) {
      counts[w.direction] += 1;
    }
    return counts;
  }, [officialWords]);

  const activeLineCells =
    phase === 'SUMMARY' ? (highlightedWord?.cells ?? []) : previewCells;
  const lineStart = activeLineCells.length >= 2 ? cellCenterPercent(activeLineCells[0]) : null;
  const lineEnd =
    activeLineCells.length >= 2
      ? cellCenterPercent(activeLineCells[activeLineCells.length - 1])
      : null;

  const isLowTime = phase === 'ACTIVE' && secondsLeft <= 20;

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-8 space-y-5 relative z-10">
      {/* Top control strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DDD4C6] pb-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToMenu}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-medium text-[#6E655B] hover:text-[#2E2A25] bg-[#EFEAE0] border border-[#DDD4C6] rounded-lg cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Vissza
          </button>
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-semibold text-[#2E2A25] leading-tight">
              Szótenger (7×7)
            </h1>
            <p className="text-xs text-[#6E655B]">
              8 irányban, egyenes vonalban ·{' '}
              {puzzle.lexiconMode === 'dialect' ? 'Csak tájszavak' : 'Köznyelvi (ÉKsz.)'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {enableDialectMode && (
            <div
              role="group"
              aria-label="Szótenger szótár mód"
              className="inline-flex items-center gap-0.5 p-1 bg-[#EFEAE0] border border-[#DDD4C6]/80 rounded-lg"
            >
              <button
                type="button"
                onClick={() => onChangeLexiconMode('standard')}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  effectiveMode === 'standard'
                    ? 'bg-[#FCFBF8] text-[#2E2A25] shadow-xs'
                    : 'text-[#6E655B] hover:text-[#2E2A25]'
                }`}
              >
                Köznyelvi
              </button>
              <button
                type="button"
                onClick={() => onChangeLexiconMode('dialect')}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  effectiveMode === 'dialect'
                    ? 'bg-[#FCFBF8] text-[#2E2A25] shadow-xs'
                    : 'text-[#6E655B] hover:text-[#2E2A25]'
                }`}
              >
                Tájszavak
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Hang bekapcsolása' : 'Hang némítása'}
            className="p-2.5 min-h-[40px] min-w-[40px] flex items-center justify-center text-[#6E655B] hover:text-[#2E2A25] bg-[#EFEAE0] border border-[#DDD4C6] rounded-lg cursor-pointer transition-colors"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => startNewGame(effectiveMode)}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-medium text-[#2E2A25] bg-[#EFEAE0] border border-[#DDD4C6] rounded-lg hover:bg-[#E7E0D3] cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Új tábla
          </button>
        </div>
      </div>

      {/* Main layout: 7x7 Grid + Side panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
        {/* Left: Status + 7x7 Board */}
        <section className="lg:col-span-7 space-y-3">
          {/* Status bar */}
          <div className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 tabular-nums">
            <div className="flex items-center gap-2">
              <Clock
                className={`w-4 h-4 ${isLowTime ? 'text-[#A6755D]' : 'text-[#5D7357]'}`}
              />
              <span
                className={`font-mono text-lg font-semibold ${
                  isLowTime ? 'text-[#A6755D]' : 'text-[#2E2A25]'
                }`}
              >
                {phase === 'ACTIVE'
                  ? formatClock(secondsLeft)
                  : phase === 'OVERTIME'
                    ? 'Ráadás'
                    : '0:00'}
              </span>
              <span className="text-xs text-[#6E655B]">
                {phase === 'OVERTIME'
                  ? 'versenyen kívül'
                  : phase === 'SUMMARY'
                    ? 'lezárult'
                    : 'hivatalos idő'}
              </span>
            </div>

            <div className="flex items-center gap-4 text-sm">
              <span className="text-[#6E655B]">
                Pont:{' '}
                <strong className="font-mono font-semibold text-[#5D7357]">
                  {officialScore} pt
                </strong>
              </span>
              <span className="text-[#6E655B]">
                Találat:{' '}
                <strong className="font-mono font-semibold text-[#2E2A25]">
                  {officialWords.length + overtimeWords.length} / {puzzle.words.length}
                </strong>
              </span>
            </div>
          </div>

          {/* Live selection preview / feedback line */}
          <div className="min-h-[38px] bg-[#EFEAE0]/70 border border-[#DDD4C6]/80 rounded-lg px-4 py-2 flex items-center justify-between gap-3 text-sm">
            {phase === 'SUMMARY' ? (
              highlightedWord ? (
                <div className="flex flex-wrap items-center gap-2 text-[#2E2A25]">
                  <Eye className="w-4 h-4 text-[#A6755D] shrink-0" />
                  <span className="font-semibold tracking-wider">
                    {highlightedWord.word.toLocaleUpperCase('hu-HU')}
                  </span>
                  <span className="text-xs text-[#6E655B]">
                    · {getDirectionLabelHu(highlightedWord.direction, highlightedWord.reversed)} · +
                    {highlightedWord.score} pt
                  </span>
                </div>
              ) : (
                <span className="text-xs text-[#6E655B]">
                  Kattints bármelyik szóra a listában, és megmutatjuk a helyét a táblán.
                </span>
              )
            ) : feedback ? (
              <span
                className={`text-xs sm:text-sm font-medium ${
                  feedback.kind === 'ok'
                    ? 'text-[#5D7357]'
                    : feedback.kind === 'dup'
                      ? 'text-[#6E655B]'
                      : 'text-[#A6755D]'
                }`}
              >
                {feedback.text}
              </span>
            ) : previewWord ? (
              <div className="flex items-center justify-between w-full gap-2">
                <span className="font-display text-base font-semibold tracking-[0.18em] text-[#2E2A25]">
                  {previewWord.toLocaleUpperCase('hu-HU')}
                </span>
                <span className="text-xs text-[#6E655B]">
                  {previewCells.length} betű
                  {tapAnchor && !isDragging ? ' · kattints a végére' : ''}
                </span>
              </div>
            ) : (
              <span className="text-xs text-[#6E655B] inline-flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-[#5D7357] shrink-0" />
                Húzd végig az ujjad vagy kattints a szó első és utolsó betűjére (8 irányban).
              </span>
            )}
          </div>

          {/* 7x7 Grid */}
          <div className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-2xl p-3 sm:p-5 shadow-xs">
            <div
              className="relative aspect-square max-w-[460px] mx-auto w-full touch-none select-none"
              role="grid"
              aria-label="7x7-es Szótenger betűnégyzet"
            >
              {/* Straight-line SVG ray overlay */}
              {lineStart && lineEnd && (
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="absolute inset-0 w-full h-full pointer-events-none z-20"
                  aria-hidden="true"
                >
                  <line
                    x1={lineStart.x}
                    y1={lineStart.y}
                    x2={lineEnd.x}
                    y2={lineEnd.y}
                    stroke={
                      phase === 'SUMMARY' && highlightedWord && !allFoundSet.has(highlightedWord.word)
                        ? '#A6755D'
                        : '#5D7357'
                    }
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeOpacity="0.45"
                  />
                </svg>
              )}

              <div className="grid grid-cols-7 grid-rows-7 gap-1.5 sm:gap-2 w-full h-full relative z-10">
                {puzzle.grid.map((rowArr, r) =>
                  rowArr.map((char, c) => {
                    const key = cellKey(r, c);
                    const isPreview = phase !== 'SUMMARY' && previewCellKeys.has(key);
                    const isAnchor =
                      phase !== 'SUMMARY' &&
                      ((dragStart && dragStart.row === r && dragStart.col === c) ||
                        (tapAnchor && tapAnchor.row === r && tapAnchor.col === c));
                    const isFound = foundCellKeys.has(key);
                    const isHighlighted = phase === 'SUMMARY' && highlightCellKeys.has(key);
                    const isMissedHighlight =
                      isHighlighted &&
                      highlightedWord !== null &&
                      !allFoundSet.has(highlightedWord.word);

                    let cellClass =
                      'bg-[#EFEAE0] text-[#2E2A25] border-[#DDD4C6] hover:bg-[#E7E0D3]';
                    if (phase === 'SUMMARY') {
                      if (isMissedHighlight) {
                        cellClass =
                          'bg-[#A6755D] text-[#FCFBF8] border-[#8E5F49] scale-[1.03] shadow-xs';
                      } else if (isHighlighted) {
                        cellClass =
                          'bg-[#5D7357] text-[#FCFBF8] border-[#465941] scale-[1.03] shadow-xs';
                      } else if (isFound) {
                        cellClass = 'bg-[#E8EDE5] text-[#2E2A25] border-[#5D7357]/45';
                      } else {
                        cellClass = 'bg-[#F7F4EE] text-[#6E655B] border-[#DDD4C6]/70';
                      }
                    } else if (isPreview || isAnchor) {
                      cellClass =
                        'bg-[#5D7357] text-[#FCFBF8] border-[#465941] scale-[1.04] shadow-sm';
                    } else if (isFound) {
                      cellClass =
                        'bg-[#E8EDE5] text-[#2E2A25] border-[#5D7357]/45 font-bold';
                    }

                    return (
                      <button
                        key={key}
                        type="button"
                        data-ws-row={r}
                        data-ws-col={c}
                        onPointerDown={(e) => handleCellPointerDown({ row: r, col: c }, e)}
                        onPointerEnter={() => handleCellPointerEnter({ row: r, col: c })}
                        aria-label={`${r + 1}. sor, ${c + 1}. oszlop: ${char.toLocaleUpperCase('hu-HU')}`}
                        className={`relative flex items-center justify-center rounded-lg border font-display text-lg sm:text-2xl font-semibold transition-all duration-100 cursor-pointer touch-none select-none ${cellClass}`}
                      >
                        <span className="pointer-events-none leading-none">
                          {char.toLocaleUpperCase('hu-HU')}
                        </span>
                        {isFound && !isPreview && !isHighlighted && (
                          <span
                            className="absolute bottom-1 right-1 w-1.5 h-1.5 rounded-full bg-[#5D7357]/75 pointer-events-none"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    );
                  }),
                )}
              </div>
            </div>

            {phase === 'OVERTIME' && (
              <div className="mt-4 pt-4 border-t border-[#EFEAE0] flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[#6E655B]">
                  Versenyen kívüli ráadás: a most megtalált szavak már nem számítanak bele a
                  hivatalos pontszámba.
                </p>
                <button
                  type="button"
                  onClick={() => setPhase('SUMMARY')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] text-xs font-semibold text-[#FCFBF8] bg-[#5D7357] rounded-lg hover:bg-[#465941] cursor-pointer transition-colors"
                >
                  <Check className="w-3.5 h-3.5" />
                  Eredmény megtekintése
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Right: Active found list OR Full Summary */}
        <section className="lg:col-span-5 space-y-4">
          {phase !== 'SUMMARY' ? (
            <div className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-[#EFEAE0] pb-3">
                <h2 className="font-display text-lg font-semibold text-[#2E2A25]">
                  Megtalált szavak
                </h2>
                <span className="text-xs font-mono text-[#6E655B] tabular-nums">
                  {officialWords.length + overtimeWords.length} / {puzzle.words.length} db
                </span>
              </div>

              {officialWords.length === 0 && overtimeWords.length === 0 ? (
                <p className="text-sm text-[#6E655B] leading-relaxed py-4">
                  Még nem találtál szót. A táblán összesen{' '}
                  <strong className="text-[#2E2A25]">{puzzle.words.length}</strong> érvényes{' '}
                  {puzzle.lexiconMode === 'dialect' ? 'tájszó' : 'magyar szó'} rejtőzik vízszintesen,
                  függőlegesen és átlósan (visszafelé is).
                </p>
              ) : (
                <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                  {officialWords.length > 0 && (
                    <ul className="divide-y divide-[#EFEAE0]">
                      {officialWords.map((w) => (
                        <li
                          key={w.word}
                          className="py-2 flex items-center justify-between gap-2 text-sm"
                        >
                          <div>
                            <span className="font-medium text-[#2E2A25]">
                              {w.word.toLocaleUpperCase('hu-HU')}
                            </span>
                            <span className="ml-2 text-xs text-[#6E655B]">
                              {getDirectionLabelHu(w.direction, w.reversed)}
                            </span>
                          </div>
                          <span className="font-mono text-xs font-semibold text-[#5D7357] tabular-nums">
                            +{w.score} pt
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {overtimeWords.length > 0 && (
                    <div className="pt-2 border-t border-[#DDD4C6] space-y-2">
                      <p className="text-xs font-medium text-[#6E655B]">
                        Ráadás (versenyen kívül)
                      </p>
                      <ul className="divide-y divide-[#EFEAE0]">
                        {overtimeWords.map((w) => (
                          <li
                            key={w.word}
                            className="py-1.5 flex items-center justify-between gap-2 text-sm text-[#6E655B]"
                          >
                            <span>{w.word.toLocaleUpperCase('hu-HU')}</span>
                            <span className="text-xs">
                              {getDirectionLabelHu(w.direction, w.reversed)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              <div className="pt-3 border-t border-[#EFEAE0] flex items-center justify-between gap-2 text-xs text-[#6E655B] tabular-nums">
                <span>
                  Eddigi körök: <strong className="text-[#2E2A25]">{localStats.played}</strong> ·
                  Egyéni csúcs: <strong className="text-[#2E2A25]">{localStats.bestScore} pt</strong>
                </span>
                <button
                  type="button"
                  onClick={onOpenWordSeaLeaderboard}
                  className="text-[#5D7357] hover:underline font-medium cursor-pointer whitespace-nowrap"
                >
                  Szótenger Top {leaderboardLimit}
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-5 space-y-5">
              <div className="space-y-2 border-b border-[#EFEAE0] pb-4">
                <h2 className="font-display text-2xl font-semibold text-[#2E2A25]">
                  Kör összegzése
                </h2>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm tabular-nums">
                  <span className="text-[#6E655B]">
                    Hivatalos 150 mp:{' '}
                    <strong className="font-mono text-[#5D7357]">{officialScore} pt</strong>
                  </span>
                  <span className="text-[#6E655B]">
                    Találat:{' '}
                    <strong className="font-mono text-[#2E2A25]">
                      {officialWords.length} / {puzzle.words.length}
                    </strong>
                  </span>
                  {overtimeWords.length > 0 && (
                    <span className="text-[#6E655B]">
                      Ráadás:{' '}
                      <strong className="font-mono text-[#2E2A25]">+{overtimeWords.length}</strong>
                    </span>
                  )}
                </div>

                <p className="text-xs text-[#6E655B]">
                  Irányok: {directionBreakdown.horizontal} vízszintes ·{' '}
                  {directionBreakdown.vertical} függőleges · {directionBreakdown.diagonal} átlós
                </p>

                {savingResult && (
                  <p className="text-xs text-[#6E655B]">Eredmény mentése a toplistára...</p>
                )}
                {!savingResult && saveMessage && (
                  <p className="text-xs text-[#5D7357]">{saveMessage}</p>
                )}
                {!user && (
                  <p className="text-xs text-[#6E655B]">
                    Jelentkezz be, hogy a hivatalos 150 mp-es Szótenger eredményed felkerüljön a
                    külön Top {leaderboardLimit} toplistára.
                  </p>
                )}
              </div>

              <div className="space-y-4 max-h-[380px] overflow-y-auto pr-1">
                {/* Found words */}
                {officialWords.length > 0 && (
                  <div className="space-y-1.5">
                    <h3 className="text-xs font-semibold tracking-wide text-[#5D7357]">
                      Hivatalos találatok ({officialWords.length})
                    </h3>
                    <ul className="divide-y divide-[#EFEAE0]">
                      {officialWords.map((w) => {
                        const dialectInfo =
                          puzzle.lexiconMode === 'dialect' ? getDialectEntry(w.word) : undefined;
                        const active = highlightedWord?.word === w.word;
                        return (
                          <li key={w.word}>
                            <button
                              type="button"
                              onClick={() => setHighlightedWord(active ? null : w)}
                              className={`w-full text-left py-2 px-2 rounded-lg transition-colors cursor-pointer ${
                                active ? 'bg-[#E8EDE5]' : 'hover:bg-[#F7F4EE]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 text-sm">
                                <span>
                                  <strong className="text-[#2E2A25]">
                                    {w.word.toLocaleUpperCase('hu-HU')}
                                  </strong>
                                  <span className="ml-2 text-xs text-[#6E655B]">
                                    {getDirectionLabelHu(w.direction, w.reversed)}
                                  </span>
                                </span>
                                <span className="font-mono text-xs text-[#5D7357] tabular-nums">
                                  +{w.score} pt
                                </span>
                              </div>
                              {dialectInfo && (
                                <p className="text-xs text-[#6E655B] mt-0.5 leading-snug">
                                  {dialectInfo.meaning} · <em>{dialectInfo.region}</em>
                                </p>
                              )}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}

                {/* Overtime words */}
                {overtimeWords.length > 0 && (
                  <div className="space-y-1.5">
                    <h3 className="text-xs font-semibold tracking-wide text-[#6E655B]">
                      Ráadás találatok ({overtimeWords.length}, versenyen kívül)
                    </h3>
                    <ul className="divide-y divide-[#EFEAE0]">
                      {overtimeWords.map((w) => {
                        const dialectInfo =
                          puzzle.lexiconMode === 'dialect' ? getDialectEntry(w.word) : undefined;
                        const active = highlightedWord?.word === w.word;
                        return (
                          <li key={w.word}>
                            <button
                              type="button"
                              onClick={() => setHighlightedWord(active ? null : w)}
                              className={`w-full text-left py-2 px-2 rounded-lg transition-colors cursor-pointer ${
                                active ? 'bg-[#E8EDE5]' : 'hover:bg-[#F7F4EE]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 text-sm">
                                <span className="font-medium text-[#2E2A25]">
                                  {w.word.toLocaleUpperCase('hu-HU')}
                                </span>
                                <span className="text-xs text-[#6E655B]">Mutasd a táblán</span>
                              </div>
                              {dialectInfo && (
                                <p className="text-xs text-[#6E655B] mt-0.5 leading-snug">
                                  {dialectInfo.meaning} · <em>{dialectInfo.region}</em>
                                </p>
                              )}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}

                {/* Missed words */}
                {missedWords.length > 0 && (
                  <div className="space-y-1.5">
                    <h3 className="text-xs font-semibold tracking-wide text-[#A6755D]">
                      Kimaradt szavak ({missedWords.length}) — kattints a kiemeléshez
                    </h3>
                    <ul className="divide-y divide-[#EFEAE0]">
                      {missedWords.map((w) => {
                        const dialectInfo =
                          puzzle.lexiconMode === 'dialect' ? getDialectEntry(w.word) : undefined;
                        const active = highlightedWord?.word === w.word;
                        return (
                          <li key={w.word}>
                            <button
                              type="button"
                              onClick={() => setHighlightedWord(active ? null : w)}
                              className={`w-full text-left py-2 px-2 rounded-lg transition-colors cursor-pointer ${
                                active ? 'bg-[#F3E9E2]' : 'hover:bg-[#F7F4EE]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 text-sm">
                                <span>
                                  <span className="font-medium text-[#2E2A25]">
                                    {w.word.toLocaleUpperCase('hu-HU')}
                                  </span>
                                  <span className="ml-2 text-xs text-[#6E655B]">
                                    {getDirectionLabelHu(w.direction, w.reversed)}
                                  </span>
                                </span>
                                <span className="text-xs text-[#A6755D]">Mutasd</span>
                              </div>
                              {dialectInfo && (
                                <p className="text-xs text-[#6E655B] mt-0.5 leading-snug">
                                  {dialectInfo.meaning} · <em>{dialectInfo.region}</em>
                                </p>
                              )}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-[#EFEAE0] flex flex-col sm:flex-row flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => startNewGame(effectiveMode)}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-semibold text-[#FCFBF8] bg-[#5D7357] rounded-lg hover:bg-[#465941] cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                  Új Szótenger kör
                </button>
                <button
                  type="button"
                  onClick={onOpenWordSeaLeaderboard}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-medium text-[#2E2A25] bg-[#EFEAE0] border border-[#DDD4C6] rounded-lg hover:bg-[#E7E0D3] cursor-pointer transition-colors"
                >
                  <Trophy className="w-4 h-4 text-[#A6755D]" />
                  Szótenger Top {leaderboardLimit}
                </button>
                <button
                  type="button"
                  onClick={onBackToMenu}
                  className="w-full sm:w-auto px-4 py-2.5 min-h-[44px] text-sm font-medium text-[#6E655B] hover:text-[#2E2A25] bg-[#FCFBF8] border border-[#DDD4C6] rounded-lg hover:bg-[#EFEAE0] cursor-pointer transition-colors"
                >
                  Főoldal
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Time-up choice modal (never spoils unfound words) */}
      {phase === 'TIME_UP_PROMPT' && (
        <div
          className="fixed inset-0 z-50 bg-[#2E2A25]/45 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ws-timeup-title"
        >
          <div className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-2xl max-w-md w-full p-6 sm:p-7 space-y-5 shadow-lg">
            <div className="space-y-2">
              <h2
                id="ws-timeup-title"
                className="font-display text-2xl font-semibold text-[#2E2A25]"
              >
                Lejárt a 150 másodperc!
              </h2>
              <p className="text-sm leading-relaxed text-[#6E655B]">
                A hivatalos eredményed lezárult:{' '}
                <strong className="text-[#5D7357] font-mono">{officialScore} pont</strong> (
                <strong className="text-[#2E2A25] font-mono">{officialWords.length}</strong> szó).
                Még {missedWords.length} szó rejtőzik a táblán — folytathatod versenyen kívül,
                anélkül, hogy felfednénk őket.
              </p>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => setPhase('SUMMARY')}
                className="w-full px-5 py-3 min-h-[46px] text-sm font-semibold text-[#FCFBF8] bg-[#5D7357] rounded-lg hover:bg-[#465941] cursor-pointer transition-colors"
              >
                Eredmény megtekintése
              </button>
              <button
                type="button"
                onClick={() => setPhase('OVERTIME')}
                className="w-full px-5 py-3 min-h-[46px] text-sm font-medium text-[#2E2A25] bg-[#EFEAE0] border border-[#DDD4C6] rounded-lg hover:bg-[#E7E0D3] cursor-pointer transition-colors"
              >
                Töprengés tovább (versenyen kívül)
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
