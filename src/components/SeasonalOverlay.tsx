import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import type { SeasonTheme } from '../types/game';

interface SeasonalBackdropProps {
  theme: SeasonTheme;
  enabled: boolean;
  /** Strictly false during active gameplay (PLAYING / WORDLE) to guarantee zero distraction and zero perf cost */
  active: boolean;
}

interface ParticleSpec {
  id: number;
  leftPct: number;
  sizePx: number;
  durationSec: number;
  delaySec: number;
  driftPx: number;
  opacity: number;
  variant: 'snow' | 'gold' | 'petal';
}

function buildParticles(count: number, theme: SeasonTheme): ParticleSpec[] {
  const list: ParticleSpec[] = [];
  for (let i = 0; i < count; i++) {
    const seed = (i * 37 + 13) % 97;
    const leftPct = (i * 100) / count + ((seed % 7) - 3) * 0.8;
    const clampedLeft = Math.max(2, Math.min(98, leftPct));
    const sizePx =
      theme === 'christmas'
        ? 4 + (seed % 5) * 1.4
        : theme === 'new_year'
          ? 4 + (seed % 4) * 1.2
          : 6 + (seed % 4) * 1.3;
    const durationSec = 10 + (seed % 9) * 1.45;
    const delaySec = -((i * 1.9 + (seed % 5)) % durationSec);
    const driftPx = (seed % 2 === 0 ? 1 : -1) * (12 + (seed % 20));
    const opacity =
      theme === 'christmas'
        ? 0.45 + (seed % 4) * 0.12
        : 0.4 + (seed % 4) * 0.11;
    const variant: ParticleSpec['variant'] =
      theme === 'new_year'
        ? 'gold'
        : theme === 'easter'
          ? 'petal'
          : i % 5 === 0
            ? 'gold'
            : 'snow';

    list.push({
      id: i,
      leftPct: clampedLeft,
      sizePx,
      durationSec,
      delaySec,
      driftPx,
      opacity,
      variant,
    });
  }
  return list;
}

export function SeasonalBackdrop({ theme, enabled, active }: SeasonalBackdropProps) {
  const [isHiddenTab, setIsHiddenTab] = useState(
    () => typeof document !== 'undefined' && document.hidden,
  );
  const [reducedMotion, setReducedMotion] = useState(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [isCompactViewport, setIsCompactViewport] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false,
  );

  useEffect(() => {
    const onVisibility = () => setIsHiddenTab(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const onResize = () => setIsCompactViewport(window.innerWidth < 768);
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const count = isCompactViewport ? 12 : 24;
  const particles = useMemo(() => buildParticles(count, theme), [count, theme]);

  if (theme === 'default' || !enabled || !active || isHiddenTab || reducedMotion) {
    return null;
  }

  return (
    <div
      className="seasonal-backdrop-layer fixed inset-0 z-0 pointer-events-none select-none overflow-hidden"
      style={{ contain: 'layout style paint' }}
      aria-hidden="true"
    >
      {particles.map((p) => {
        const style: CSSProperties = {
          left: `${p.leftPct}%`,
          top: 0,
          width: `${p.sizePx}px`,
          height: p.variant === 'petal' ? `${p.sizePx * 0.65}px` : `${p.sizePx}px`,
          animationDuration: `${p.durationSec}s`,
          animationDelay: `${p.delaySec}s`,
          ['--flake-drift' as string]: `${p.driftPx}px`,
          ['--flake-opacity' as string]: String(p.opacity),
        };

        if (p.variant === 'snow') {
          return (
            <span
              key={p.id}
              className="seasonal-particle absolute rounded-full bg-white border border-[#D4C5B0]/55"
              style={style}
            />
          );
        }
        if (p.variant === 'gold') {
          return (
            <span
              key={p.id}
              className="seasonal-particle absolute rounded-full"
              style={{
                ...style,
                backgroundColor: theme === 'new_year' ? '#C29A48' : '#C69644',
              }}
            />
          );
        }
        return (
          <span
            key={p.id}
            className="seasonal-particle-petal absolute rounded-full"
            style={{
              ...style,
              backgroundColor: p.id % 2 === 0 ? '#E4B8AC' : '#FCF7F0',
              border: '1px solid rgba(194, 116, 98, 0.35)',
            }}
          />
        );
      })}
    </div>
  );
}

interface SeasonalGarlandProps {
  theme: SeasonTheme;
  animateLights?: boolean;
}

/**
 * Slim decorative garland tucked cleanly under the header bottom edge.
 * Uses pointer-events-none and zero extra layout height so mobile viewports stay roomy.
 */
export function SeasonalGarland({ theme, animateLights = true }: SeasonalGarlandProps) {
  if (theme === 'default') return null;

  if (theme === 'christmas') {
    const lights = [48, 128, 212, 298, 384, 472, 558, 646, 732, 820, 906, 994, 1082, 1164];
    const berries = [88, 255, 428, 602, 776, 950, 1122];

    return (
      <div
        className="w-full h-[18px] -mb-[18px] pointer-events-none select-none overflow-hidden relative z-20"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 1200 22"
          preserveAspectRatio="xMidYMin slice"
          className="w-full h-full"
        >
          {/* Evergreen garland swags */}
          <path
            d="M0 2 Q100 16 200 3 T400 3 T600 3 T800 3 T1000 3 T1200 2"
            stroke="#234737"
            strokeWidth="6.5"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M0 2 Q100 14 200 2 T400 2 T600 2 T800 2 T1000 2 T1200 2"
            stroke="#36624E"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeDasharray="6 7"
            fill="none"
          />
          {/* Subtle gold ribbon thread */}
          <path
            d="M0 4 Q100 17 200 4 T400 4 T600 4 T800 4 T1000 4 T1200 4"
            stroke="#C69644"
            strokeWidth="1.2"
            opacity="0.7"
            fill="none"
          />
          {/* Warm cranberry holly berries */}
          {berries.map((x) => (
            <g key={x}>
              <circle cx={x - 3} cy="9.5" r="2.7" fill="#9E342D" />
              <circle cx={x + 3} cy="10.2" r="2.5" fill="#B54138" />
            </g>
          ))}
          {/* Warm glowing candle-gold fairy bulbs */}
          {lights.map((x, idx) => (
            <g
              key={x}
              className={animateLights ? 'fairy-light-pulse' : undefined}
              style={animateLights ? { animationDelay: `${(idx % 5) * 0.55}s` } : undefined}
            >
              <circle cx={x} cy={idx % 2 === 0 ? 11.5 : 8.5} r="5.2" fill="#E8C272" opacity="0.28" />
              <circle cx={x} cy={idx % 2 === 0 ? 11.5 : 8.5} r="2.6" fill="#F8E3A3" />
              <circle cx={x} cy={idx % 2 === 0 ? 11.5 : 8.5} r="1.4" fill="#FFFDF5" />
            </g>
          ))}
        </svg>
      </div>
    );
  }

  if (theme === 'new_year') {
    const stars = [60, 180, 300, 420, 540, 660, 780, 900, 1020, 1140];
    return (
      <div
        className="w-full h-[16px] -mb-[16px] pointer-events-none select-none overflow-hidden relative z-20"
        aria-hidden="true"
      >
        <svg viewBox="0 0 1200 20" preserveAspectRatio="xMidYMin slice" className="w-full h-full">
          <path
            d="M0 2 Q150 15 300 2 T600 2 T900 2 T1200 2"
            stroke="#C29A48"
            strokeWidth="1.8"
            opacity="0.72"
            fill="none"
          />
          {stars.map((x, idx) => (
            <path
              key={x}
              d={`M${x} ${idx % 2 === 0 ? 4 : 6}l1.3 3.6 3.6 1.3-3.6 1.3-1.3 3.6-1.3-3.6-3.6-1.3 3.6-1.3z`}
              fill={idx % 2 === 0 ? '#C29A48' : '#263549'}
              opacity="0.8"
              className={animateLights ? 'fairy-light-pulse' : undefined}
              style={animateLights ? { animationDelay: `${(idx % 4) * 0.7}s` } : undefined}
            />
          ))}
        </svg>
      </div>
    );
  }

  // Easter pastel spring garland
  const blossoms = [72, 192, 312, 432, 552, 672, 792, 912, 1032, 1148];
  return (
    <div
      className="w-full h-[16px] -mb-[16px] pointer-events-none select-none overflow-hidden relative z-20"
      aria-hidden="true"
    >
      <svg viewBox="0 0 1200 20" preserveAspectRatio="xMidYMin slice" className="w-full h-full">
        <path
          d="M0 2 Q120 14 240 2 T480 2 T720 2 T960 2 T1200 2"
          stroke="#486C4F"
          strokeWidth="2.4"
          opacity="0.75"
          fill="none"
        />
        {blossoms.map((x, idx) => (
          <g key={x}>
            <circle cx={x} cy={idx % 2 === 0 ? 9 : 7} r="3.4" fill={idx % 2 === 0 ? '#E8B8AC' : '#F4E3B4'} />
            <circle cx={x} cy={idx % 2 === 0 ? 9 : 7} r="1.4" fill="#FCFDF9" />
          </g>
        ))}
      </svg>
    </div>
  );
}
