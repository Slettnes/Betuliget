import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Shuffle } from 'lucide-react';
import type { LetterTile } from '../types/game';
import { soundEngine } from '../utils/sound';

interface LetterWheelProps {
  tiles: LetterTile[];
  trayTiles: LetterTile[];
  isValidPreview: boolean;
  isDuplicatePreview: boolean;
  disabled?: boolean;
  onTrayChange: (nextTiles: LetterTile[]) => void;
  onSwipeSubmit: (swipedTiles: LetterTile[]) => void;
  onShuffle: () => void;
}

interface WheelPos {
  /** Normalized percent 0..100 inside square container */
  xPct: number;
  yPct: number;
}

/** Compute evenly spaced octagon/circle positions starting symmetrically at top */
function computePositions(count: number, radiusPct = 36.8): WheelPos[] {
  if (count === 0) return [];
  const startAngle = count === 8 ? -Math.PI / 2 - Math.PI / 8 : -Math.PI / 2;
  return Array.from({ length: count }, (_, i) => {
    const angle = startAngle + (i * Math.PI * 2) / count;
    return {
      xPct: 50 + Math.cos(angle) * radiusPct,
      yPct: 50 + Math.sin(angle) * radiusPct,
    };
  });
}

function triggerHaptic(ms: number) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(ms);
    }
  } catch {
    // Ignore unsupported or blocked haptics
  }
}

export function LetterWheel({
  tiles,
  trayTiles,
  isValidPreview,
  isDuplicatePreview,
  disabled = false,
  onTrayChange,
  onSwipeSubmit,
  onShuffle,
}: LetterWheelProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isSwiping, setIsSwiping] = useState(false);
  const [pointerPct, setPointerPct] = useState<{ x: number; y: number } | null>(null);

  // Refs prevent stale closures during fast pointermove events
  const activePointerIdRef = useRef<number | null>(null);
  const activePathRef = useRef<LetterTile[]>([]);
  const dragStartedWithTileRef = useRef(false);
  const dragStepsRef = useRef(0);
  const initialTrayLenRef = useRef(0);

  const positions = useMemo(() => computePositions(tiles.length), [tiles.length]);

  const tileById = useMemo(() => {
    const map = new Map<string, { tile: LetterTile; pos: WheelPos }>();
    tiles.forEach((tile, idx) => {
      map.set(tile.id, { tile, pos: positions[idx] });
    });
    return map;
  }, [tiles, positions]);

  const usedIds = useMemo(() => new Set(trayTiles.map((t) => t.id)), [trayTiles]);

  // Reset active gesture if round changes or disabled turns true
  useEffect(() => {
    if (disabled) {
      activePointerIdRef.current = null;
      activePathRef.current = [];
      setIsSwiping(false);
      setPointerPct(null);
    }
  }, [disabled, tiles]);

  const getLocalPct = useCallback((clientX: number, clientY: number) => {
    const el = containerRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: ((clientX - rect.left) / rect.width) * 100,
      y: ((clientY - rect.top) / rect.height) * 100,
      width: rect.width,
    };
  }, []);

  const hitTestTile = useCallback(
    (xPct: number, yPct: number, radiusPct: number): LetterTile | null => {
      let best: LetterTile | null = null;
      let bestDistSq = radiusPct * radiusPct;
      for (let i = 0; i < tiles.length; i++) {
        const pos = positions[i];
        const dx = xPct - pos.xPct;
        const dy = yPct - pos.yPct;
        const distSq = dx * dx + dy * dy;
        if (distSq <= bestDistSq) {
          bestDistSq = distSq;
          best = tiles[i];
        }
      }
      return best;
    },
    [positions, tiles],
  );

  const finishGesture = useCallback(
    (shouldSubmit: boolean) => {
      const path = activePathRef.current;
      const steps = dragStepsRef.current;
      const startedTile = dragStartedWithTileRef.current;
      const startedFromEmpty = initialTrayLenRef.current === 0;

      activePointerIdRef.current = null;
      dragStartedWithTileRef.current = false;
      dragStepsRef.current = 0;
      setIsSwiping(false);
      setPointerPct(null);

      // Submit automatically when the user dragged across at least 2 letters
      // (either fresh swipe of 2+ letters, or continuing a swipe over 2+ tiles).
      // Single taps stay in the tray so tap-to-build users aren't interrupted.
      if (shouldSubmit && startedTile && steps >= 2 && path.length >= 2) {
        onSwipeSubmit([...path]);
      } else if (shouldSubmit && startedTile && !startedFromEmpty && steps >= 1 && path.length >= 3) {
        // User tapped letters first, then dragged to add another letter — don't surprise-submit on a single tap
        // (steps only increments when moving onto a new tile or backtracking)
      }

      activePathRef.current = [];
    },
    [onSwipeSubmit],
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    // Allow only primary button / touch
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    const pt = getLocalPct(e.clientX, e.clientY);
    if (!pt) return;

    // Ignore clicks on the center shuffle button while idle
    const distFromCenterSq = (pt.x - 50) ** 2 + (pt.y - 50) ** 2;
    if (distFromCenterSq < 11 * 11) {
      return;
    }

    // Generous hit radius for starting a swipe/tap (~10.5% of wheel width, ~32px on a 305px wheel)
    const hit = hitTestTile(pt.x, pt.y, 11.2);
    if (!hit) return;

    // If the user starts dragging on a fresh tile after tapping letters, keep them
    // If they start dragging on an already-used tile, ignore (or let tap remove via tray)
    const alreadyInTray = trayTiles.some((t) => t.id === hit.id);
    if (alreadyInTray) return;

    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture failure on synthetic pointers
    }

    activePointerIdRef.current = e.pointerId;
    initialTrayLenRef.current = trayTiles.length;
    dragStartedWithTileRef.current = true;
    dragStepsRef.current = 1;

    const nextPath = [...trayTiles, hit];
    activePathRef.current = nextPath;
    setIsSwiping(true);
    setPointerPct({ x: pt.x, y: pt.y });

    soundEngine.playTileSelect();
    triggerHaptic(7);
    onTrayChange(nextPath);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;

    const pt = getLocalPct(e.clientX, e.clientY);
    if (!pt) return;

    setPointerPct({ x: pt.x, y: pt.y });

    // Tighter move-over hit radius (~8.6% of width, ~26px on 305px wheel)
    // so diagonal swipes across the open center don't accidentally snag neighbors.
    const hit = hitTestTile(pt.x, pt.y, 8.6);
    if (!hit) return;

    const current = activePathRef.current;
    const last = current[current.length - 1];
    if (last && last.id === hit.id) return;

    // Backtrack: sliding back onto the previous tile smoothly removes the last letter
    if (current.length >= 2 && current[current.length - 2].id === hit.id) {
      // Don't erase letters that were already tapped before this drag started
      if (current.length - 1 > initialTrayLenRef.current) {
        const nextPath = current.slice(0, -1);
        activePathRef.current = nextPath;
        soundEngine.playTileRemove();
        triggerHaptic(5);
        onTrayChange(nextPath);
      }
      return;
    }

    // Add newly visited tile if not yet selected
    if (current.some((t) => t.id === hit.id)) return;

    const nextPath = [...current, hit];
    activePathRef.current = nextPath;
    dragStepsRef.current += 1;
    soundEngine.playTileSelect();
    triggerHaptic(7);
    onTrayChange(nextPath);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if not captured
    }
    finishGesture(true);
  };

  const handlePointerCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    finishGesture(false);
  };

  // Build SVG connecting line coordinates in 0..100 viewBox space
  const pathPoints = useMemo(() => {
    return trayTiles
      .map((t) => tileById.get(t.id)?.pos)
      .filter((p): p is WheelPos => Boolean(p));
  }, [tileById, trayTiles]);

  const strokeColor = isDuplicatePreview
    ? '#A6755D'
    : isValidPreview
      ? '#465941'
      : '#5D7357';

  const polylineStr = pathPoints.map((p) => `${p.xPct},${p.yPct}`).join(' ');
  const lastPoint = pathPoints[pathPoints.length - 1];

  return (
    <div className="w-full flex flex-col items-center gap-2 select-none">
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        role="application"
        aria-label="Húzható betűkerék — húzd az ujjad a betűkön a szó kirakásához, elengedéskor beküldi"
        className="relative w-[min(292px,calc(100vw-3rem))] h-[min(292px,calc(100vw-3rem))] sm:w-[332px] sm:h-[332px] shrink-0 aspect-square rounded-full bg-[#EFEAE0]/75 border border-[#DDD4C6] shadow-[inset_0_2px_10px_rgba(46,42,37,0.06)] touch-none cursor-pointer"
      >
        {/* Subtle inner ring guide showing clear swipe highway */}
        <div
          aria-hidden="true"
          className="absolute inset-[13%] rounded-full border border-dashed border-[#DDD4C6]/80 pointer-events-none"
        />

        {/* Connecting path SVG behind tiles */}
        <svg
          viewBox="0 0 100 100"
          className="absolute inset-0 w-full h-full pointer-events-none z-10 overflow-visible"
          aria-hidden="true"
        >
          {pathPoints.length >= 2 && (
            <polyline
              points={polylineStr}
              fill="none"
              stroke={strokeColor}
              strokeWidth="3.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeOpacity={isValidPreview ? 0.88 : 0.68}
            />
          )}
          {isSwiping && lastPoint && pointerPct && (
            <line
              x1={lastPoint.xPct}
              y1={lastPoint.yPct}
              x2={pointerPct.x}
              y2={pointerPct.y}
              stroke={strokeColor}
              strokeWidth="3"
              strokeLinecap="round"
              strokeOpacity="0.52"
            />
          )}
          {/* Active finger anchor dot while swiping */}
          {isSwiping && pointerPct && (
            <circle
              cx={pointerPct.x}
              cy={pointerPct.y}
              r="2.4"
              fill={strokeColor}
              fillOpacity="0.45"
            />
          )}
        </svg>

        {/* Center Shuffle button — fades & disables pointer events during swipe so crossing center is unobstructed */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onShuffle();
          }}
          aria-label="Betűk összekeverése"
          title="Keverés"
          className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#FCFBF8]/95 border border-[#DDD4C6] text-[#6E655B] hover:text-[#2E2A25] hover:border-[#5D7357] active:scale-95 shadow-sm flex items-center justify-center transition-all cursor-pointer touch-manipulation ${
            isSwiping ? 'opacity-20 scale-90 pointer-events-none' : 'opacity-100 scale-100'
          }`}
        >
          <Shuffle className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>

        {/* Circular arranged letter nodes */}
        {tiles.map((tile, idx) => {
          const pos = positions[idx];
          const orderIndex = trayTiles.findIndex((t) => t.id === tile.id);
          const isSelected = usedIds.has(tile.id);

          return (
            <div
              key={tile.id}
              style={{
                left: `${pos.xPct}%`,
                top: `${pos.yPct}%`,
              }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 z-20 w-[56px] h-[56px] sm:w-[62px] sm:h-[62px] rounded-full border-2 flex flex-col items-center justify-center pointer-events-none transition-transform duration-150 ${
                isSelected
                  ? isDuplicatePreview
                    ? 'bg-[#A6755D] border-[#8D5E47] text-[#FCFBF8] scale-110 shadow-md'
                    : isValidPreview
                      ? 'bg-[#465941] border-[#364632] text-[#FCFBF8] scale-110 shadow-md'
                      : 'bg-[#5D7357] border-[#465941] text-[#FCFBF8] scale-110 shadow-md'
                  : 'bg-[#FCFBF8] border-[#DDD4C6] text-[#2E2A25] shadow-sm scale-100'
              }`}
            >
              <span className="text-[22px] sm:text-2xl font-bold leading-none">
                {tile.char}
              </span>
              <span
                className={`text-[9px] sm:text-[10px] font-mono mt-0.5 tabular-nums leading-none ${
                  isSelected ? 'text-[#FCFBF8]/80' : 'text-[#6E655B]'
                }`}
              >
                {tile.points}
              </span>

              {isSelected && (
                <span
                  aria-hidden="true"
                  className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#FCFBF8] border border-[#DDD4C6] text-[9px] font-mono font-bold text-[#2E2A25] flex items-center justify-center tabular-nums shadow-sm"
                >
                  {orderIndex + 1}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
