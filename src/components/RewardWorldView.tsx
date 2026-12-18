import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Compass, LogOut, Sparkles } from 'lucide-react';
import type { WorldPromptData } from '../types/game';
import {
  startGenieWorld,
  type GenieMoveKey,
  type GenieWorldController,
} from '../utils/genieWorld';

interface RewardWorldViewProps {
  promptData: WorldPromptData;
  solvedWords: string[];
  onExit: () => void;
}

const KEY_MAP: Record<string, GenieMoveKey> = {
  KeyW: 'key_w',
  KeyA: 'key_a',
  KeyS: 'key_s',
  KeyD: 'key_d',
  ArrowUp: 'arrow_up',
  ArrowDown: 'arrow_down',
  ArrowLeft: 'arrow_left',
  ArrowRight: 'arrow_right',
};

const MAX_SESSION_SECONDS = 120;

export function RewardWorldView({
  promptData,
  solvedWords,
  onExit,
}: RewardWorldViewProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const controllerRef = useRef<GenieWorldController | null>(null);
  const activeKeysRef = useRef<Set<GenieMoveKey>>(new Set());

  const [status, setStatus] = useState<'connecting' | 'live' | 'ended' | 'error'>('connecting');
  const [errorText, setErrorText] = useState<string | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(MAX_SESSION_SECONDS);
  const [customSteer, setCustomSteer] = useState('');
  const [steerStatus, setSteerStatus] = useState<string | null>(null);

  const stopSession = useCallback(async () => {
    const ctrl = controllerRef.current;
    controllerRef.current = null;
    if (ctrl) {
      await ctrl.stop();
    }
  }, []);

  useEffect(() => {
    let unmounted = false;

    async function connectWorld() {
      try {
        setStatus('connecting');
        setErrorText(null);

        const res = await fetch('./api/world/session', { method: 'POST' });
        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          throw new Error('A Genie 4 élő jutalomvilág indításához futó Node.js háttérszerver szükséges.');
        }
        const payload = await res.json();
        if (!res.ok) {
          throw new Error(payload.error || 'Nem sikerült elindítani a Genie 4 munkamenetet.');
        }

        if (unmounted || !videoRef.current) return;

        const ctrl = await startGenieWorld(
          videoRef.current,
          payload.interactionId,
          payload.authToken,
          promptData.worldPrompt,
          (errMsg) => {
            if (!unmounted) {
              setErrorText(errMsg);
              setStatus('error');
            }
          },
          () => {
            if (!unmounted) {
              setStatus('ended');
            }
          },
        );

        if (unmounted) {
          await ctrl.stop();
          return;
        }

        controllerRef.current = ctrl;
        setStatus('live');
      } catch (err) {
        if (!unmounted) {
          setErrorText(err instanceof Error ? err.message : String(err));
          setStatus('error');
        }
      }
    }

    connectWorld();

    return () => {
      unmounted = true;
      void stopSession();
    };
  }, [promptData.worldPrompt, stopSession]);

  useEffect(() => {
    if (status !== 'live') return;
    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [status]);

  useEffect(() => {
    if (status !== 'live') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      const mapped = KEY_MAP[e.code];
      if (!mapped || e.repeat) return;
      e.preventDefault();
      if (!activeKeysRef.current.has(mapped)) {
        activeKeysRef.current.add(mapped);
        void controllerRef.current?.sendKey('key_down', mapped);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const mapped = KEY_MAP[e.code];
      if (!mapped) return;
      if (activeKeysRef.current.has(mapped)) {
        activeKeysRef.current.delete(mapped);
        void controllerRef.current?.sendKey('key_up', mapped);
      }
    };

    const handleBlur = () => {
      for (const key of activeKeysRef.current) {
        void controllerRef.current?.sendKey('key_up', key);
      }
      activeKeysRef.current.clear();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [status]);

  const handlePadPress = (key: GenieMoveKey) => {
    if (status !== 'live') return;
    if (!activeKeysRef.current.has(key)) {
      activeKeysRef.current.add(key);
      void controllerRef.current?.sendKey('key_down', key);
    }
  };

  const handlePadRelease = (key: GenieMoveKey) => {
    if (activeKeysRef.current.has(key)) {
      activeKeysRef.current.delete(key);
      void controllerRef.current?.sendKey('key_up', key);
    }
  };

  const triggerSteer = async (label: string, englishPrompt: string) => {
    if (status !== 'live' || !controllerRef.current) return;
    setSteerStatus(`Hangulat módosítása: ${label}`);
    await controllerRef.current.steerWorld(englishPrompt);
    window.setTimeout(() => setSteerStatus(null), 1800);
  };

  const handleCustomSteerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customSteer.trim();
    if (!trimmed || status !== 'live' || !controllerRef.current) return;
    setCustomSteer('');
    await triggerSteer(trimmed, trimmed);
  };

  const handleExit = async () => {
    await stopSession();
    onExit();
  };

  return (
    <main className="max-w-6xl mx-auto px-6 py-8 space-y-6">
      <section className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#6E655B]">
            Jutalompálya · Szavaid: {solvedWords.slice(0, 6).join(', ')}
            {solvedWords.length > 6 ? '...' : ''}
          </p>
          <h1 className="font-display text-2xl font-semibold text-[#2E2A25]">
            {promptData.hungarianThemeTitle}
          </h1>
        </div>

        <div className="flex items-center gap-4">
          <span className="font-mono text-sm text-[#6E655B] tabular-nums">
            {remainingSeconds} mp
          </span>
          <button
            type="button"
            onClick={handleExit}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#FCFBF8] bg-[#A6755D] rounded-lg hover:bg-[#8E614B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Kilépés a világból
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 bg-[#2E2A25] border border-[#DDD4C6] rounded-xl overflow-hidden relative aspect-video flex items-center justify-center">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            className="w-full h-full object-cover"
          />

          {status === 'connecting' && (
            <div className="absolute inset-0 bg-[#2E2A25]/85 flex flex-col items-center justify-center p-8 text-center space-y-3">
              <Compass className="w-8 h-8 text-[#E8EDE5] animate-spin" />
              <p className="font-display text-xl text-[#F7F4EE]">
                A jutalomvilág megnyitása folyamatban...
              </p>
              <p className="text-xs text-[#DDD4C6] max-w-md">
                {promptData.hungarianDescription}
              </p>
            </div>
          )}

          {status === 'error' && (
            <div className="absolute inset-0 bg-[#F7F4EE] flex flex-col items-center justify-center p-8 text-center space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#2E2A25]">
                A Genie 4 élő világ nem indítható el
              </h2>
              <p className="text-sm text-[#6E655B] max-w-lg leading-relaxed">
                {errorText}
              </p>
              <button
                type="button"
                onClick={handleExit}
                className="px-5 py-2.5 text-sm font-semibold text-[#FCFBF8] bg-[#5D7357] rounded-lg hover:bg-[#465941] transition-colors cursor-pointer"
              >
                Vissza az összegzéshez
              </button>
            </div>
          )}

          {status === 'ended' && (
            <div className="absolute inset-0 bg-[#2E2A25]/85 flex flex-col items-center justify-center p-8 text-center space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#F7F4EE]">
                A jutalompálya ideje lejárt
              </h2>
              <p className="text-sm text-[#DDD4C6]">
                A 120 másodperces felfedezés véget ért.
              </p>
              <button
                type="button"
                onClick={handleExit}
                className="px-5 py-2.5 text-sm font-semibold text-[#FCFBF8] bg-[#5D7357] rounded-lg hover:bg-[#465941] transition-colors cursor-pointer"
              >
                Visszatérés az összegzéshez
              </button>
            </div>
          )}
        </section>

        <aside className="lg:col-span-4 bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-6 space-y-6">
          <div className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-[#2E2A25]">
              Mozgás és irányítás
            </h2>
            <p className="text-xs leading-relaxed text-[#6E655B]">
              Használd a <span className="font-mono">WASD</span> billentyűket a sétáláshoz és a
              nyilakat a körülnézéshez, vagy az alábbi gombokat.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 max-w-[180px] mx-auto">
            <div />
            <button
              type="button"
              onPointerDown={() => handlePadPress('key_w')}
              onPointerUp={() => handlePadRelease('key_w')}
              onPointerLeave={() => handlePadRelease('key_w')}
              disabled={status !== 'live'}
              aria-label="Előre"
              className="h-12 bg-[#EFEAE0] border border-[#DDD4C6] rounded-lg flex items-center justify-center hover:bg-[#E7E0D3] disabled:opacity-40 cursor-pointer"
            >
              <ArrowUp className="w-4 h-4 text-[#2E2A25]" />
            </button>
            <div />
            <button
              type="button"
              onPointerDown={() => handlePadPress('key_a')}
              onPointerUp={() => handlePadRelease('key_a')}
              onPointerLeave={() => handlePadRelease('key_a')}
              disabled={status !== 'live'}
              aria-label="Balra"
              className="h-12 bg-[#EFEAE0] border border-[#DDD4C6] rounded-lg flex items-center justify-center hover:bg-[#E7E0D3] disabled:opacity-40 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 text-[#2E2A25]" />
            </button>
            <button
              type="button"
              onPointerDown={() => handlePadPress('key_s')}
              onPointerUp={() => handlePadRelease('key_s')}
              onPointerLeave={() => handlePadRelease('key_s')}
              disabled={status !== 'live'}
              aria-label="Hátra"
              className="h-12 bg-[#EFEAE0] border border-[#DDD4C6] rounded-lg flex items-center justify-center hover:bg-[#E7E0D3] disabled:opacity-40 cursor-pointer"
            >
              <ArrowDown className="w-4 h-4 text-[#2E2A25]" />
            </button>
            <button
              type="button"
              onPointerDown={() => handlePadPress('key_d')}
              onPointerUp={() => handlePadRelease('key_d')}
              onPointerLeave={() => handlePadRelease('key_d')}
              disabled={status !== 'live'}
              aria-label="Jobbra"
              className="h-12 bg-[#EFEAE0] border border-[#DDD4C6] rounded-lg flex items-center justify-center hover:bg-[#E7E0D3] disabled:opacity-40 cursor-pointer"
            >
              <ArrowRight className="w-4 h-4 text-[#2E2A25]" />
            </button>
          </div>

          <div className="space-y-3 border-t border-[#EFEAE0] pt-4">
            <h3 className="text-sm font-semibold text-[#2E2A25]">Tájhangulat finomítása</h3>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                disabled={status !== 'live'}
                onClick={() =>
                  triggerSteer(
                    'Napfényes tisztás',
                    'Sunbeams breaking gently through tall oak canopy onto a warm meadow clearing',
                  )
                }
                className="px-3.5 py-2 text-xs font-medium text-left text-[#2E2A25] bg-[#EFEAE0] rounded-lg hover:bg-[#E7E0D3] disabled:opacity-40 transition-colors cursor-pointer"
              >
                Napfényes tisztás felé
              </button>
              <button
                type="button"
                disabled={status !== 'live'}
                onClick={() =>
                  triggerSteer(
                    'Csendes patakpart',
                    'A calm shallow woodland stream over smooth clay pebbles beside mossy banks',
                  )
                }
                className="px-3.5 py-2 text-xs font-medium text-left text-[#2E2A25] bg-[#EFEAE0] rounded-lg hover:bg-[#E7E0D3] disabled:opacity-40 transition-colors cursor-pointer"
              >
                Csendes patakpart mentén
              </button>
            </div>

            <form onSubmit={handleCustomSteerSubmit} className="flex gap-2 pt-1">
              <input
                type="text"
                value={customSteer}
                onChange={(e) => setCustomSteer(e.target.value)}
                disabled={status !== 'live'}
                placeholder="Pl. aranyló alkonyat..."
                className="flex-1 min-w-0 px-3 py-2 text-xs bg-[#F7F4EE] border border-[#DDD4C6] rounded-lg text-[#2E2A25] placeholder:text-[#6E655B]/70 focus:outline-none focus:border-[#5D7357]"
              />
              <button
                type="submit"
                disabled={status !== 'live' || !customSteer.trim()}
                className="px-3 py-2 text-xs font-medium text-[#FCFBF8] bg-[#5D7357] rounded-lg hover:bg-[#465941] disabled:opacity-40 transition-colors shrink-0 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
              </button>
            </form>

            {steerStatus && <p className="text-xs text-[#5D7357]">{steerStatus}</p>}
          </div>
        </aside>
      </div>
    </main>
  );
}
