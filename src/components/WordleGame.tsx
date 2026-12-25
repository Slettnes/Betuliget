import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, Delete, RotateCw, Volume2, VolumeX } from 'lucide-react';
import { getDialectEntry } from '../data/hungarianDialects';
import {
  evaluateWordleGuess,
  isValidSixLetterGuess,
  pickSixLetterTarget,
} from '../data/hungarianLexicon';
import type { LexiconMode, WordleLetterState } from '../types/game';
import { soundEngine } from '../utils/sound';

interface WordleGameProps {
  lexiconMode: LexiconMode;
  onChangeLexiconMode: (mode: LexiconMode) => void;
  enableDialectMode?: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onBackToMenu: () => void;
}

interface WordleRow {
  guess: string;
  states: WordleLetterState[];
}

interface WordleStats {
  played: number;
  won: number;
  streak: number;
  maxStreak: number;
}

const WORD_LENGTH = 6;
const MAX_ATTEMPTS = 6;
const STATS_STORAGE_KEY = 'betuliget_wordle_stats';

const KEYBOARD_ROWS: string[][] = [
  ['Á', 'É', 'Í', 'Ó', 'Ö', 'Ő', 'Ú', 'Ü', 'Ű'],
  ['Q', 'W', 'E', 'R', 'T', 'Z', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['ENTER', 'Y', 'X', 'C', 'V', 'B', 'N', 'M', 'BACK'],
];

const VALID_HU_LETTER = /^[A-ZÁÉÍÓÖŐÚÜŰ]$/;

const STATE_PRIORITY: Record<WordleLetterState, number> = {
  absent: 1,
  present: 2,
  correct: 3,
};

function readWordleStats(): WordleStats {
  try {
    const raw = window.localStorage.getItem(STATS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<WordleStats>;
      return {
        played: Number(parsed.played ?? 0),
        won: Number(parsed.won ?? 0),
        streak: Number(parsed.streak ?? 0),
        maxStreak: Number(parsed.maxStreak ?? 0),
      };
    }
  } catch {
    // Ignore storage errors
  }
  return { played: 0, won: 0, streak: 0, maxStreak: 0 };
}

function recordWordleStats(won: boolean): WordleStats {
  const cur = readWordleStats();
  const nextStreak = won ? cur.streak + 1 : 0;
  const next: WordleStats = {
    played: cur.played + 1,
    won: cur.won + (won ? 1 : 0),
    streak: nextStreak,
    maxStreak: Math.max(cur.maxStreak, nextStreak),
  };
  try {
    window.localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function WordleGame({
  lexiconMode,
  onChangeLexiconMode,
  enableDialectMode = true,
  muted,
  onToggleMute,
  onBackToMenu,
}: WordleGameProps) {
  const recentTargetsRef = useRef<string[]>([]);
  const [target, setTarget] = useState<string>(() => pickSixLetterTarget(lexiconMode, []));
  const [rows, setRows] = useState<WordleRow[]>([]);
  const [currentGuess, setCurrentGuess] = useState<string>('');
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');
  const [message, setMessage] = useState<string | null>(null);
  const [shakeActiveRow, setShakeActiveRow] = useState(false);
  const [stats, setStats] = useState<WordleStats>(() => readWordleStats());

  const startFreshWord = useCallback((mode: LexiconMode) => {
    const next = pickSixLetterTarget(mode, recentTargetsRef.current);
    recentTargetsRef.current = [next, ...recentTargetsRef.current.slice(0, 18)];
    setTarget(next);
    setRows([]);
    setCurrentGuess('');
    setStatus('playing');
    setMessage(null);
    setShakeActiveRow(false);
  }, []);

  // Restart puzzle automatically when switching lexicon mode
  const prevModeRef = useRef<LexiconMode>(lexiconMode);
  useEffect(() => {
    if (prevModeRef.current !== lexiconMode) {
      prevModeRef.current = lexiconMode;
      startFreshWord(lexiconMode);
    }
  }, [lexiconMode, startFreshWord]);

  const triggerRowShake = useCallback((text: string) => {
    setMessage(text);
    setShakeActiveRow(true);
    window.setTimeout(() => setShakeActiveRow(false), 360);
  }, []);

  const letterStates = useMemo(() => {
    const map = new Map<string, WordleLetterState>();
    for (const row of rows) {
      const chars = Array.from(row.guess.toLocaleUpperCase('hu-HU'));
      chars.forEach((ch, idx) => {
        const st = row.states[idx];
        const prev = map.get(ch);
        if (!prev || STATE_PRIORITY[st] > STATE_PRIORITY[prev]) {
          map.set(ch, st);
        }
      });
    }
    return map;
  }, [rows]);

  const handleLetter = useCallback(
    (char: string) => {
      if (status !== 'playing') return;
      const upper = char.toLocaleUpperCase('hu-HU');
      if (!VALID_HU_LETTER.test(upper)) return;
      setCurrentGuess((prev) => {
        const arr = Array.from(prev);
        if (arr.length >= WORD_LENGTH) return prev;
        soundEngine.playTileSelect();
        return prev + upper;
      });
      setMessage(null);
    },
    [status],
  );

  const handleBackspace = useCallback(() => {
    if (status !== 'playing') return;
    setCurrentGuess((prev) => {
      const arr = Array.from(prev);
      if (arr.length === 0) return prev;
      soundEngine.playTileRemove();
      return arr.slice(0, -1).join('');
    });
    setMessage(null);
  }, [status]);

  const handleSubmit = useCallback(() => {
    if (status !== 'playing') return;
    const chars = Array.from(currentGuess);
    if (chars.length < WORD_LENGTH) {
      soundEngine.playWordRejected();
      triggerRowShake('Mind a 6 betűt add meg a beküldéshez.');
      return;
    }

    const normalized = currentGuess.toLocaleLowerCase('hu-HU');
    if (rows.some((r) => r.guess.toLocaleLowerCase('hu-HU') === normalized)) {
      soundEngine.playWordRejected();
      triggerRowShake('Ezt a szót már tippelted ebben a körben.');
      return;
    }

    if (!isValidSixLetterGuess(normalized, lexiconMode)) {
      soundEngine.playWordRejected();
      triggerRowShake(`A(z) „${currentGuess}” nem szerepel a 6 betűs magyar szótárban.`);
      return;
    }

    const states = evaluateWordleGuess(normalized, target);
    const nextRows: WordleRow[] = [...rows, { guess: currentGuess, states }];
    setRows(nextRows);
    setCurrentGuess('');
    setMessage(null);

    const won = states.every((s) => s === 'correct');
    if (won) {
      soundEngine.playWordAccepted(8);
      setStatus('won');
      setStats(recordWordleStats(true));
      return;
    }

    if (nextRows.length >= MAX_ATTEMPTS) {
      soundEngine.playRoundEnd();
      setStatus('lost');
      setStats(recordWordleStats(false));
      return;
    }

    soundEngine.playWordAccepted(4);
  }, [currentGuess, lexiconMode, rows, status, target, triggerRowShake]);

  // Physical Hungarian keyboard support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA')) return;

      if (e.key === 'Enter') {
        e.preventDefault();
        if (status !== 'playing') {
          startFreshWord(lexiconMode);
        } else {
          handleSubmit();
        }
        return;
      }
      if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
        return;
      }
      if (e.key.length === 1) {
        const upper = e.key.toLocaleUpperCase('hu-HU');
        if (VALID_HU_LETTER.test(upper)) {
          e.preventDefault();
          handleLetter(upper);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleBackspace, handleLetter, handleSubmit, lexiconMode, startFreshWord, status]);

  const targetUpper = target.toLocaleUpperCase('hu-HU');
  const dialectInfo = useMemo(() => getDialectEntry(target), [target]);
  const currentChars = Array.from(currentGuess);

  return (
    <main className="max-w-3xl mx-auto px-3 py-3 sm:px-6 sm:py-8 space-y-4 sm:space-y-6">
      {/* Compact HUD */}
      <section className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl px-4 py-3 sm:px-6 sm:py-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-2 text-xs text-[#6E655B]">
              <span>6 betűs Szókitaláló</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-[#2E2A25] font-medium">
                {rows.length}/{MAX_ATTEMPTS} kör
              </span>
              {stats.played > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    Sorozat: <strong className="text-[#5D7357]">{stats.streak}</strong>
                  </span>
                </>
              )}
            </div>
            <h1 className="font-display text-lg sm:text-2xl font-semibold text-[#2E2A25]">
              {lexiconMode === 'dialect' ? 'Tájszó-kitaláló (6 betű)' : 'Találd ki a 6 betűs szót'}
            </h1>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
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
              onClick={() => startFreshWord(lexiconMode)}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-medium text-[#2E2A25] bg-[#EFEAE0] border border-[#DDD4C6] rounded-lg hover:bg-[#E7E0D3] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>Új szó</span>
            </button>
            <button
              type="button"
              onClick={onBackToMenu}
              aria-label="Vissza a főoldalra"
              className="inline-flex items-center gap-1 px-3 py-2 min-h-[40px] text-xs font-medium text-[#6E655B] hover:text-[#2E2A25] bg-[#EFEAE0] border border-[#DDD4C6] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Főoldal</span>
            </button>
          </div>
        </div>

        {/* Lexicon Mode Segmented Control + Compact Legend */}
        <div className="border-t border-[#EFEAE0] pt-3 flex flex-wrap items-center justify-between gap-3">
          {enableDialectMode ? (
            <div
              role="group"
              aria-label="Szótár mód"
              className="inline-flex items-center gap-0.5 p-1 bg-[#EFEAE0] border border-[#DDD4C6]/80 rounded-lg"
            >
              <button
                type="button"
                onClick={() => onChangeLexiconMode('standard')}
                aria-pressed={lexiconMode === 'standard'}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  lexiconMode === 'dialect'
                    ? 'bg-[#FCFBF8] text-[#2E2A25] shadow-xs'
                    : 'text-[#6E655B] hover:text-[#2E2A25]'
                }`}
              >
                Csak tájszavak
              </button>
            </div>
          ) : (
            <span className="text-xs text-[#6E655B]">Köznyelvi (ÉKsz.) szótár</span>
          )}

          <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#6E655B]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-[#5D7357] inline-flex items-center justify-center text-[#FCFBF8]">
                <Check className="w-2.5 h-2.5 stroke-[3]" />
              </span>
              Jó helyen
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-[#A6755D] inline-flex items-center justify-center">
                <span className="w-1.5 h-1.5 rounded-full border border-[#FCFBF8]" />
              </span>
              Más helyen
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-[#DDD4C6] inline-block" />
              Nincs benne
            </span>
          </div>
        </div>
      </section>

      {/* Main Board & Keyboard */}
      <section className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-3.5 sm:p-6 space-y-4">
        {/* 6x6 Grid */}
        <div
          className="grid grid-rows-6 gap-1.5 sm:gap-2 max-w-[368px] mx-auto"
          role="grid"
          aria-label="6 betűs szókitaláló tábla"
        >
          {Array.from({ length: MAX_ATTEMPTS }).map((_, rowIdx) => {
            const submittedRow = rows[rowIdx];
            const isActiveRow = status === 'playing' && rowIdx === rows.length;
            const rowChars = submittedRow
              ? Array.from(submittedRow.guess.toLocaleUpperCase('hu-HU'))
              : isActiveRow
                ? currentChars
                : [];

            return (
              <div
                key={rowIdx}
                role="row"
                className={`grid grid-cols-6 gap-1.5 sm:gap-2 ${
                  isActiveRow && shakeActiveRow ? 'animate-gentle-shake' : ''
                }`}
              >
                {Array.from({ length: WORD_LENGTH }).map((__, colIdx) => {
                  const char = rowChars[colIdx] ?? '';
                  const cellState = submittedRow?.states[colIdx];

                  let tileClasses =
                    'bg-[#F7F4EE] border-[#DDD4C6] text-[#2E2A25]';
                  if (cellState === 'correct') {
                    tileClasses = 'bg-[#5D7357] border-[#465941] text-[#FCFBF8]';
                  } else if (cellState === 'present') {
                    tileClasses = 'bg-[#A6755D] border-[#8D614B] text-[#FCFBF8]';
                  } else if (cellState === 'absent') {
                    tileClasses = 'bg-[#DDD4C6] border-[#CEC3B2] text-[#6E655B]';
                  } else if (char) {
                    tileClasses =
                      'bg-[#FCFBF8] border-[#5D7357]/70 text-[#2E2A25] animate-tile-pop';
                  }

                  return (
                    <div
                      key={colIdx}
                      role="gridcell"
                      aria-label={
                        char
                          ? `${char}${
                              cellState === 'correct'
                                ? ' – jó helyen'
                                : cellState === 'present'
                                  ? ' – szerepel, de máshol'
                                  : cellState === 'absent'
                                    ? ' – nincs a szóban'
                                    : ''
                            }`
                          : 'üres mező'
                      }
                      className={`relative aspect-square min-h-[44px] rounded-lg border-2 flex items-center justify-center font-display text-xl sm:text-2xl font-bold select-none transition-colors ${tileClasses}`}
                    >
                      <span>{char}</span>
                      {cellState === 'correct' && (
                        <Check
                          className="w-2.5 h-2.5 sm:w-3 sm:h-3 absolute top-1 right-1 text-[#FCFBF8]/90 stroke-[3]"
                          aria-hidden="true"
                        />
                      )}
                      {cellState === 'present' && (
                        <span
                          className="w-2 h-2 rounded-full border-[1.5px] border-[#FCFBF8]/90 absolute top-1 right-1"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>

        {/* Status / Feedback line */}
        <div className="min-h-[24px] flex items-center justify-center text-center">
          {message ? (
            <p className="text-xs sm:text-sm font-medium text-[#A6755D]">{message}</p>
          ) : status === 'playing' ? (
            <p className="text-xs text-[#6E655B]">
              {lexiconMode === 'dialect'
                ? 'A keresett szó hiteles magyar tájszó — tippelni köznyelvi 6 betűs szavakkal is ér.'
                : 'Tippelj egy 6 betűs magyar szót! A színek és sarokjelek mutatják a találatokat.'}
            </p>
          ) : null}
        </div>

        {/* Win / Loss Result Card */}
        {status !== 'playing' && (
          <div
            className={`relative rounded-xl border p-4 sm:p-5 space-y-3 ${
              status === 'won'
                ? 'bg-[#E8EDE5]/70 border-[#5D7357]/40'
                : 'bg-[#F3E9E2]/70 border-[#A6755D]/40'
            }`}
          >
            {/* Subtle, playfully hidden 4-point winter star accent on victory */}
            {status === 'won' && (
              <svg
                viewBox="0 0 36 36"
                className="w-6 h-6 absolute top-3.5 right-3.5 text-[#A6755D]/45 pointer-events-none"
                aria-hidden="true"
              >
                <path
                  d="M18 3l2.2 10.8L31 16l-10.8 2.2L18 29l-2.2-10.8L5 16l10.8-2.2L18 3z"
                  fill="currentColor"
                />
                <circle cx="29" cy="8" r="1.4" fill="#5D7357" opacity="0.6" />
              </svg>
            )}

            <div className="space-y-1 pr-8">
              <p className="text-xs font-medium text-[#6E655B]">
                {status === 'won'
                  ? `Kitaláltad ${rows.length} próbálkozásból!`
                  : 'Elfogytak a próbálkozások'}
              </p>
              <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#2E2A25]">
                A megfejtés: <span className="tracking-wider text-[#465941]">{targetUpper}</span>
              </h2>
            </div>

            {dialectInfo && (
              <div className="bg-[#FCFBF8]/90 border border-[#DDD4C6] rounded-lg px-3.5 py-2.5 space-y-0.5 text-sm">
                <p className="text-[#2E2A25]">
                  <span className="text-xs font-medium text-[#6E655B] mr-1.5">Jelentése:</span>
                  {dialectInfo.meaning}
                </p>
                <p className="text-xs text-[#6E655B]">Tájegység: {dialectInfo.region}</p>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="text-xs text-[#6E655B] tabular-nums">
                Játékok: <strong className="text-[#2E2A25]">{stats.played}</strong> · Siker:{' '}
                <strong className="text-[#2E2A25]">
                  {stats.played > 0 ? Math.round((stats.won / stats.played) * 100) : 0}%
                </strong>{' '}
                · Legjobb sorozat: <strong className="text-[#2E2A25]">{stats.maxStreak}</strong>
              </div>
              <button
                type="button"
                onClick={() => startFreshWord(lexiconMode)}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] text-sm font-semibold text-[#FCFBF8] bg-[#5D7357] rounded-lg hover:bg-[#465941] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCw className="w-4 h-4" />
                Új 6 betűs szó
              </button>
            </div>
          </div>
        )}

        {/* Full Hungarian On-Screen Keyboard */}
        <div className="space-y-1.5 pt-1 select-none" aria-label="Magyar billentyűzet">
          {KEYBOARD_ROWS.map((row, rowIndex) => (
            <div key={rowIndex} className="flex items-center justify-center gap-1 sm:gap-1.5">
              {row.map((keyVal) => {
                if (keyVal === 'ENTER') {
                  return (
                    <button
                      key="ENTER"
                      type="button"
                      onClick={handleSubmit}
                      disabled={status !== 'playing' || currentChars.length < WORD_LENGTH}
                      className="px-2.5 sm:px-4 h-[44px] sm:h-[48px] text-[11px] sm:text-xs font-semibold text-[#FCFBF8] bg-[#5D7357] hover:bg-[#465941] disabled:opacity-45 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation"
                    >
                      Beküld
                    </button>
                  );
                }
                if (keyVal === 'BACK') {
                  return (
                    <button
                      key="BACK"
                      type="button"
                      onClick={handleBackspace}
                      disabled={status !== 'playing' || currentChars.length === 0}
                      aria-label="Utolsó betű törlése"
                      className="px-2.5 sm:px-3.5 h-[44px] sm:h-[48px] inline-flex items-center justify-center text-[#2E2A25] bg-[#EFEAE0] border border-[#DDD4C6] hover:bg-[#E7E0D3] disabled:opacity-45 disabled:cursor-not-allowed rounded-lg transition-colors shrink-0 cursor-pointer touch-manipulation"
                    >
                      <Delete className="w-4 h-4" />
                    </button>
                  );
                }

                const state = letterStates.get(keyVal);
                let keyClasses =
                  'bg-[#EFEAE0] border-[#DDD4C6] text-[#2E2A25] hover:bg-[#E7E0D3]';
                if (state === 'correct') {
                  keyClasses = 'bg-[#5D7357] border-[#465941] text-[#FCFBF8]';
                } else if (state === 'present') {
                  keyClasses = 'bg-[#A6755D] border-[#8D614B] text-[#FCFBF8]';
                } else if (state === 'absent') {
                  keyClasses = 'bg-[#DDD4C6]/80 border-[#CFC4B3] text-[#6E655B]/75';
                }

                return (
                  <button
                    key={keyVal}
                    type="button"
                    disabled={status !== 'playing'}
                    onClick={() => handleLetter(keyVal)}
                    className={`flex-1 max-w-[44px] h-[44px] sm:h-[48px] rounded-lg border text-sm sm:text-base font-semibold flex items-center justify-center active:scale-95 transition-all cursor-pointer touch-manipulation disabled:cursor-default ${keyClasses}`}
                  >
                    {keyVal}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
