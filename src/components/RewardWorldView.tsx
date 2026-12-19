import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Download } from 'lucide-react';
import type { WorldPromptData } from '../types/game';
import {
  analyzeRoundScene,
  downloadPostcardPng,
  renderRewardScene,
  type SceneMood,
} from '../utils/rewardScene';

interface RewardWorldViewProps {
  promptData: WorldPromptData;
  solvedWords: string[];
  score?: number;
  onExit: () => void;
}

const MOOD_OPTIONS: { id: SceneMood; label: string }[] = [
  { id: 'dawn', label: 'Hajnal' },
  { id: 'day', label: 'Nappal' },
  { id: 'golden', label: 'Aranyóra' },
  { id: 'dusk', label: 'Alkony' },
  { id: 'night', label: 'Éjszaka' },
];

export function RewardWorldView({
  promptData,
  solvedWords,
  score = 0,
  onExit,
}: RewardWorldViewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerTargetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const pointerCurrentRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const baseScene = useMemo(() => analyzeRoundScene(solvedWords), [solvedWords]);
  const [activeMood, setActiveMood] = useState<SceneMood>(baseScene.mood);

  const scene = useMemo(() => {
    if (activeMood === baseScene.mood) return baseScene;
    const alt = analyzeRoundScene([
      ...solvedWords,
      activeMood === 'night'
        ? 'hold'
        : activeMood === 'dawn'
          ? 'hajnal'
          : activeMood === 'golden'
            ? 'nap'
            : activeMood === 'dusk'
              ? 'alkony'
              : 'erdő',
    ]);
    return {
      ...baseScene,
      mood: activeMood,
      hasMoon: activeMood === 'night',
      hasFireflies: activeMood === 'night' || activeMood === 'dusk' || baseScene.hasCabin,
      accentPalette: alt.accentPalette,
    };
  }, [activeMood, baseScene, solvedWords]);

  useEffect(() => {
    const canvas = canvasRef.current;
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
      canvas.width = Math.max(320, Math.round(rect.width * dpr));
      canvas.height = Math.max(240, Math.round(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const drawFrame = (now: number) => {
      const rect = canvas.getBoundingClientRect();
      pointerCurrentRef.current.x +=
        (pointerTargetRef.current.x - pointerCurrentRef.current.x) * 0.06;
      pointerCurrentRef.current.y +=
        (pointerTargetRef.current.y - pointerCurrentRef.current.y) * 0.06;

      const t = prefersReduced ? 1.5 : (now - startMs) / 1000;
      renderRewardScene(ctx, rect.width, rect.height, scene, {
        timeSec: t,
        pointerX: pointerCurrentRef.current.x,
        pointerY: pointerCurrentRef.current.y,
      });

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    rafId = window.requestAnimationFrame(drawFrame);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [scene]);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    pointerTargetRef.current = { x: nx, y: ny };
  };

  const handlePointerLeave = () => {
    pointerTargetRef.current = { x: 0, y: 0 };
  };

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-8 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] text-sm font-medium text-[#2E2A25] bg-[#EFEAE0] border border-[#DDD4C6] rounded-lg hover:bg-[#E7E0D3] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Vissza az összesítőhöz
        </button>

        <button
          type="button"
          onClick={() =>
            downloadPostcardPng(scene, { score, wordsCount: solvedWords.length })
          }
          className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] text-sm font-semibold text-[#FCFBF8] bg-[#5D7357] rounded-lg hover:bg-[#465941] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          Képeslap mentése (PNG)
        </button>
      </div>

      <section className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl overflow-hidden">
        <div className="relative w-full aspect-[16/10] sm:aspect-[16/9] bg-[#EFEAE0]">
          <canvas
            ref={canvasRef}
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
            className="w-full h-full block touch-none cursor-grab active:cursor-grabbing"
            aria-label={promptData.hungarianThemeTitle}
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#2E2A25]/70 via-[#2E2A25]/20 to-transparent p-4 sm:p-6">
            <h1 className="font-display text-xl sm:text-3xl font-semibold text-[#FCFBF8]">
              {scene.title}
            </h1>
            <p className="text-xs sm:text-sm text-[#F7F4EE]/90 mt-1 max-w-2xl">
              {scene.description}
            </p>
          </div>
        </div>

        <div className="p-4 sm:p-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#EFEAE0]">
          <div className="space-y-1">
            <span className="block text-xs text-[#6E655B]">
              Húzd az ujjadat vagy az egeret a képen a nézőpont finom mozgatásához.
            </span>
            {solvedWords.length > 0 && (
              <p className="text-xs text-[#2E2A25]">
                Inspiráló szavak: {solvedWords.slice(0, 6).map((w) => w.toLocaleUpperCase('hu-HU')).join(' · ')}
              </p>
            )}
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-[#EFEAE0] rounded-lg overflow-x-auto max-w-full">
            {MOOD_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setActiveMood(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[34px] ${
                  activeMood === opt.id
                    ? 'bg-[#FCFBF8] text-[#2E2A25] shadow-xs'
                    : 'text-[#6E655B] hover:text-[#2E2A25]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
