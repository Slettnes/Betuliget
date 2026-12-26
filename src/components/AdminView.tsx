import { useEffect, useState, type FormEvent } from 'react';
import { Check, Plus, Shield, Trash2 } from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  PRIMARY_ADMIN_EMAIL,
  addAdminEmail,
  deleteLeaderboardEntry,
  deleteWordSeaLeaderboardEntry,
  fetchLeaderboard,
  fetchWordSeaLeaderboard,
  listAdminEmails,
  removeAdminEmail,
  saveAppSettings,
} from '../firebase';
import type {
  AdminEmailRecord,
  AppSettings,
  LeaderboardEntry,
  SeasonTheme,
  WordSeaLeaderboardEntry,
} from '../types/game';
import { AdminStatsDashboard } from './AdminStatsDashboard';

interface AdminViewProps {
  user: User;
  isAdmin: boolean;
  settings: AppSettings;
  onSettingsSaved: (next: AppSettings) => void;
}

const THEME_OPTIONS: {
  id: SeasonTheme;
  label: string;
  desc: string;
  swatches: [string, string, string];
}[] = [
  {
    id: 'christmas',
    label: 'Karácsony',
    desc: 'Fenyőfüzér, meleg fények, téli hóesés',
    swatches: ['#234737', '#9E342D', '#C69644'],
  },
  {
    id: 'new_year',
    label: 'Újév',
    desc: 'Éjkék pala, pezsgőarany csillagok',
    swatches: ['#263549', '#B0893D', '#E5E8EE'],
  },
  {
    id: 'easter',
    label: 'Húsvét',
    desc: 'Tavaszi zsálya, pasztell virágfüzér',
    swatches: ['#486C4F', '#C27462', '#E9EFE2'],
  },
  {
    id: 'default',
    label: 'Alapértelmezett',
    desc: 'Klasszikus Betűliget földszínek',
    swatches: ['#5D7357', '#A6755D', '#F7F4EE'],
  },
];

const ROUND_PRESETS = [60, 90, 120, 180];
const WORDLE_LIMIT_PRESETS = [0, 1, 3, 5, 10];

export function AdminView({ user, isAdmin, settings, onSettingsSaved }: AdminViewProps) {
  const [adminTab, setAdminTab] = useState<'stats' | 'settings'>('stats');
  const [draft, setDraft] = useState<AppSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const [admins, setAdmins] = useState<AdminEmailRecord[]>([]);
  const [loadingAdmins, setLoadingAdmins] = useState(true);
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [adminBusy, setAdminBusy] = useState(false);
  const [adminFeedback, setAdminFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loadingEntries, setLoadingEntries] = useState(true);
  const [wordSeaEntries, setWordSeaEntries] = useState<WordSeaLeaderboardEntry[]>([]);
  const [loadingWordSeaEntries, setLoadingWordSeaEntries] = useState(true);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    setLoadingAdmins(true);
    listAdminEmails()
      .then((rows) => {
        if (active) setAdmins(rows);
      })
      .catch(() => {
        if (active) setAdmins([]);
      })
      .finally(() => {
        if (active) setLoadingAdmins(false);
      });

    setLoadingEntries(true);
    fetchLeaderboard(10)
      .then((rows) => {
        if (active) setEntries(rows);
      })
      .catch(() => {
        if (active) setEntries([]);
      })
      .finally(() => {
        if (active) setLoadingEntries(false);
      });

    setLoadingWordSeaEntries(true);
    fetchWordSeaLeaderboard(10)
      .then((rows) => {
        if (active) setWordSeaEntries(rows);
      })
      .catch(() => {
        if (active) setWordSeaEntries([]);
      })
      .finally(() => {
        if (active) setLoadingWordSeaEntries(false);
      });

    return () => {
      active = false;
    };
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-12 relative z-10">
        <div className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-8 text-center space-y-2">
          <h1 className="font-display text-2xl font-semibold text-[#2E2A25]">
            Nincs adminisztrátori jogosultság
          </h1>
          <p className="text-sm text-[#6E655B]">
            Ez a felület csak a főadmin és a felkért, igazolt e-mail-című adminisztrátorok számára
            érhető el.
          </p>
        </div>
      </main>
    );
  }

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveFeedback(null);
    try {
      await saveAppSettings(user, draft);
      onSettingsSaved(draft);
      setSaveFeedback({ kind: 'ok', text: 'Beállítások elmentve és azonnal érvényesítve.' });
    } catch (err) {
      setSaveFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Nem sikerült menteni a beállításokat.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAddAdmin = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = newAdminEmail.trim().toLowerCase();
    if (!cleaned) return;
    setAdminBusy(true);
    setAdminFeedback(null);
    try {
      const added = await addAdminEmail(user, cleaned);
      setAdmins((prev) =>
        [...prev.filter((a) => a.email !== added.email), added].sort((a, b) =>
          a.email.localeCompare(b.email),
        ),
      );
      setNewAdminEmail('');
      setAdminFeedback({
        kind: 'ok',
        text: `${added.email} hozzáadva. Igazolt e-mail-címmel vagy Google-belépéssel automatikusan aktív.`,
      });
    } catch (err) {
      setAdminFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Nem sikerült hozzáadni az admint.',
      });
    } finally {
      setAdminBusy(false);
    }
  };

  const handleRemoveAdmin = async (email: string) => {
    setAdminBusy(true);
    setAdminFeedback(null);
    try {
      await removeAdminEmail(email);
      setAdmins((prev) => prev.filter((a) => a.email !== email));
      setAdminFeedback({ kind: 'ok', text: `${email} jogosultsága eltávolítva.` });
    } catch (err) {
      setAdminFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Nem sikerült eltávolítani az admint.',
      });
    } finally {
      setAdminBusy(false);
    }
  };

  const handleDeleteEntry = async (entryId: string) => {
    try {
      await deleteLeaderboardEntry(entryId);
      setEntries((prev) => prev.filter((row) => row.id !== entryId));
    } catch {
      // ignore silently here or show notice
    }
  };

  const handleDeleteWordSeaEntry = async (entryId: string) => {
    try {
      await deleteWordSeaLeaderboardEntry(entryId);
      setWordSeaEntries((prev) => prev.filter((row) => row.id !== entryId));
    } catch {
      // ignore silently here or show notice
    }
  };

  const currentUserEmail = user.email?.trim().toLowerCase() ?? '';

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6 sm:space-y-8 relative z-10">
      <div className="border-b border-[#DDD4C6] pb-5 flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#2E2A25]">
            Adminisztráció
          </h1>
          <p className="text-sm text-[#6E655B]">
            Napi és havi statisztikák, szezonális arculat, játékparaméterek és jogosultságok kezelése.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Admin nézetek"
          className="inline-flex items-center gap-0.5 p-1 bg-[#EFEAE0] border border-[#DDD4C6] rounded-lg"
        >
          <button
            type="button"
            role="tab"
            aria-selected={adminTab === 'stats'}
            onClick={() => setAdminTab('stats')}
            className={`px-4 py-2 min-h-[38px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              adminTab === 'stats'
                ? 'bg-[#FCFBF8] text-[#2E2A25] shadow-xs'
                : 'text-[#6E655B] hover:text-[#2E2A25]'
            }`}
          >
            Statisztika
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={adminTab === 'settings'}
            onClick={() => setAdminTab('settings')}
            className={`px-4 py-2 min-h-[38px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              adminTab === 'settings'
                ? 'bg-[#FCFBF8] text-[#2E2A25] shadow-xs'
                : 'text-[#6E655B] hover:text-[#2E2A25]'
            }`}
          >
            Beállítások és moderáció
          </button>
        </div>
      </div>

      {adminTab === 'stats' ? (
        <AdminStatsDashboard />
      ) : (
        <div className="space-y-6 sm:space-y-8">
      <form onSubmit={handleSaveSettings} className="space-y-6">
        {/* Szezonális arculat */}
        <section className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-5 sm:p-6 space-y-5">
          <div className="space-y-1">
            <h2 className="font-display text-xl font-semibold text-[#2E2A25]">
              Szezonális arculat
            </h2>
            <p className="text-sm text-[#6E655B]">
              A választott téma azonnal frissül minden játékosnál. A mozgó díszítő effektek aktív
              játék közben (Szókirakó, Szókitaláló, Szótenger) automatikusan szünetelnek minden platformon.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {THEME_OPTIONS.map((opt) => {
              const selected = draft.theme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, theme: opt.id }))}
                  aria-pressed={selected}
                  className={`text-left p-4 rounded-xl border transition-all cursor-pointer space-y-2.5 ${
                    selected
                      ? 'border-[#5D7357] bg-[#E8EDE5]/70 ring-1 ring-[#5D7357]/40'
                      : 'border-[#DDD4C6] bg-white hover:bg-[#EFEAE0]/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {opt.swatches.map((hex) => (
                        <span
                          key={hex}
                          className="w-4 h-4 rounded-full border border-black/15"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                    {selected && <Check className="w-4 h-4 text-[#5D7357] shrink-0" />}
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-[#2E2A25]">{opt.label}</div>
                    <div className="text-xs text-[#6E655B] mt-0.5">{opt.desc}</div>
                  </div>
                </button>
              );
            })}
          </div>

          <label className="flex items-start justify-between gap-4 border-t border-[#EFEAE0] pt-4 cursor-pointer">
            <div className="space-y-0.5">
              <span className="block text-sm font-medium text-[#2E2A25]">
                Ünnepi mozgó effektek (hóesés / konfetti / szirmok)
              </span>
              <span className="block text-xs text-[#6E655B]">
                Kizárólag a nyugalmi nézeteken jelenik meg; aktív körben mindig leáll.
              </span>
            </div>
            <input
              type="checkbox"
              checked={draft.effectsEnabled}
              onChange={(e) => setDraft((prev) => ({ ...prev, effectsEnabled: e.target.checked }))}
              className="mt-1 w-5 h-5 accent-[#5D7357] shrink-0 cursor-pointer"
            />
          </label>
        </section>

        {/* Játékparaméterek és módok */}
        <section className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-5 sm:p-6 space-y-5">
          <h2 className="font-display text-xl font-semibold text-[#2E2A25]">
            Játékparaméterek és módok
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-2">
              <label htmlFor="admin-round-seconds" className="block text-xs font-medium text-[#6E655B]">
                Szókirakó köridő (30–300 mp)
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  id="admin-round-seconds"
                  type="number"
                  min={30}
                  max={300}
                  value={draft.roundSeconds}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      roundSeconds: Math.max(30, Math.min(300, Number(e.target.value) || 90)),
                    }))
                  }
                  className="w-24 px-3 py-2 min-h-[40px] text-sm font-mono tabular-nums bg-white border border-[#DDD4C6] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#5D7357]/35"
                />
                {ROUND_PRESETS.map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, roundSeconds: sec }))}
                    className={`px-3 py-2 min-h-[40px] text-xs font-mono rounded-lg border cursor-pointer transition-colors ${
                      draft.roundSeconds === sec
                        ? 'bg-[#5D7357] text-[#FCFBF8] border-[#5D7357]'
                        : 'bg-white text-[#2E2A25] border-[#DDD4C6] hover:bg-[#EFEAE0]'
                    }`}
                  >
                    {sec} mp
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="admin-lb-limit" className="block text-xs font-medium text-[#6E655B]">
                Toplista elemszáma (3–10)
              </label>
              <input
                id="admin-lb-limit"
                type="number"
                min={3}
                max={10}
                value={draft.leaderboardLimit}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    leaderboardLimit: Math.max(3, Math.min(10, Number(e.target.value) || 10)),
                  }))
                }
                className="w-24 px-3 py-2 min-h-[40px] text-sm font-mono tabular-nums bg-white border border-[#DDD4C6] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#5D7357]/35"
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <label htmlFor="admin-wordle-limit" className="block text-xs font-medium text-[#6E655B]">
                Szókitaláló napi limit (0 = korlátlan, 1–50 kör/nap)
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  id="admin-wordle-limit"
                  type="number"
                  min={0}
                  max={50}
                  value={draft.wordleDailyLimit}
                  onChange={(e) => {
                    const parsed = Number(e.target.value);
                    setDraft((prev) => ({
                      ...prev,
                      wordleDailyLimit: Number.isFinite(parsed)
                        ? Math.max(0, Math.min(50, Math.round(parsed)))
                        : 0,
                    }));
                  }}
                  className="w-24 px-3 py-2 min-h-[40px] text-sm font-mono tabular-nums bg-white border border-[#DDD4C6] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#5D7357]/35"
                />
                {WORDLE_LIMIT_PRESETS.map((limitVal) => (
                  <button
                    key={limitVal}
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, wordleDailyLimit: limitVal }))}
                    className={`px-3 py-2 min-h-[40px] text-xs font-mono rounded-lg border cursor-pointer transition-colors ${
                      draft.wordleDailyLimit === limitVal
                        ? 'bg-[#5D7357] text-[#FCFBF8] border-[#5D7357]'
                        : 'bg-white text-[#2E2A25] border-[#DDD4C6] hover:bg-[#EFEAE0]'
                    }`}
                  >
                    {limitVal === 0 ? 'Korlátlan' : `${limitVal}/nap`}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-[#6E655B]">
                A napi számláló éjfélkor automatikusan nullázódik. Egy kör a befejezéskor (találat vagy 6. tipp után) számítódik be.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-[#EFEAE0] pt-4">
            <label className="flex items-start justify-between gap-3 cursor-pointer">
              <div>
                <span className="block text-sm font-medium text-[#2E2A25]">Szókirakó mód</span>
                <span className="block text-xs text-[#6E655B]">8 betűs időmért játék</span>
              </div>
              <input
                type="checkbox"
                checked={draft.enableWordBuilder}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, enableWordBuilder: e.target.checked }))
                }
                className="mt-1 w-5 h-5 accent-[#5D7357] cursor-pointer"
              />
            </label>

            <label className="flex items-start justify-between gap-3 cursor-pointer">
              <div>
                <span className="block text-sm font-medium text-[#2E2A25]">5 betűs Szókitaláló</span>
                <span className="block text-xs text-[#6E655B]">6 körös magyar Wordle kettős betűkkel</span>
              </div>
              <input
                type="checkbox"
                checked={draft.enableWordle}
                onChange={(e) => setDraft((prev) => ({ ...prev, enableWordle: e.target.checked }))}
                className="mt-1 w-5 h-5 accent-[#5D7357] cursor-pointer"
              />
            </label>

            <label className="flex items-start justify-between gap-3 cursor-pointer">
              <div>
                <span className="block text-sm font-medium text-[#2E2A25]">Szótenger (7×7)</span>
                <span className="block text-xs text-[#6E655B]">150 mp-es, max. 20 szavas szókereső</span>
              </div>
              <input
                type="checkbox"
                checked={draft.enableWordSea}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, enableWordSea: e.target.checked }))
                }
                className="mt-1 w-5 h-5 accent-[#5D7357] cursor-pointer"
              />
            </label>

            <label className="flex items-start justify-between gap-3 cursor-pointer">
              <div>
                <span className="block text-sm font-medium text-[#2E2A25]">Csak tájszavak mód</span>
                <span className="block text-xs text-[#6E655B]">Tájszavas feladványok és jelentések</span>
              </div>
              <input
                type="checkbox"
                checked={draft.enableDialectMode}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, enableDialectMode: e.target.checked }))
                }
                className="mt-1 w-5 h-5 accent-[#5D7357] cursor-pointer"
              />
            </label>

            <label className="flex items-start justify-between gap-3 cursor-pointer">
              <div>
                <span className="block text-sm font-medium text-[#2E2A25]">Idő utáni töprengés</span>
                <span className="block text-xs text-[#6E655B]">Versenyen kívüli ráadás gyakorlás</span>
              </div>
              <input
                type="checkbox"
                checked={draft.enableOvertime}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, enableOvertime: e.target.checked }))
                }
                className="mt-1 w-5 h-5 accent-[#5D7357] cursor-pointer"
              />
            </label>
          </div>
        </section>

        {/* Üzenetsáv és karbantartás */}
        <section className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-5 sm:p-6 space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#2E2A25]">
            Üzenetsáv és karbantartás
          </h2>

          <label className="flex items-start justify-between gap-4 cursor-pointer">
            <div>
              <span className="block text-sm font-medium text-[#2E2A25]">Felső üzenetsáv megjelenítése</span>
              <span className="block text-xs text-[#6E655B]">
                Rövid ünnepi köszöntő vagy frissítési közlemény minden oldalon.
              </span>
            </div>
            <input
              type="checkbox"
              checked={draft.announcementEnabled}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, announcementEnabled: e.target.checked }))
              }
              className="mt-1 w-5 h-5 accent-[#5D7357] cursor-pointer"
            />
          </label>

          <div className="space-y-1.5">
            <label htmlFor="admin-announcement" className="block text-xs font-medium text-[#6E655B]">
              Üzenet szövege ({draft.announcementText.length}/200)
            </label>
            <input
              id="admin-announcement"
              type="text"
              maxLength={200}
              value={draft.announcementText}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, announcementText: e.target.value }))
              }
              placeholder="Pl. Kellemes ünnepeket és jó szójátékot kívánunk!"
              className="w-full px-3.5 py-2.5 min-h-[44px] text-sm text-[#2E2A25] bg-white border border-[#DDD4C6] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#5D7357]/35"
            />
          </div>

          <label className="flex items-start justify-between gap-4 border-t border-[#EFEAE0] pt-4 cursor-pointer">
            <div>
              <span className="block text-sm font-medium text-[#2E2A25]">Karbantartás mód</span>
              <span className="block text-xs text-[#6E655B]">
                Bekapcsolva a játékosok karbantartási üzenetet látnak; adminként továbbra is játszhatsz.
              </span>
            </div>
            <input
              type="checkbox"
              checked={draft.maintenanceMode}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, maintenanceMode: e.target.checked }))
              }
              className="mt-1 w-5 h-5 accent-[#A6755D] cursor-pointer"
            />
          </label>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] text-sm font-semibold text-[#FCFBF8] bg-[#5D7357] rounded-lg hover:bg-[#465941] disabled:opacity-60 transition-colors cursor-pointer"
            >
              <Check className="w-4 h-4" />
              {saving ? 'Mentés...' : 'Beállítások mentése'}
            </button>
            {saveFeedback && (
              <span
                className={`text-xs ${
                  saveFeedback.kind === 'ok' ? 'text-[#5D7357]' : 'text-[#A6755D]'
                }`}
              >
                {saveFeedback.text}
              </span>
            )}
          </div>
        </section>
      </form>

      {/* Adminisztrátorok kezelése */}
      <section className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-5 sm:p-6 space-y-5">
        <div className="space-y-1">
          <h2 className="font-display text-xl font-semibold text-[#2E2A25] inline-flex items-center gap-2">
            <Shield className="w-5 h-5 text-[#5D7357]" />
            Adminisztrátorok kezelése
          </h2>
          <p className="text-sm text-[#6E655B]">
            Add meg az új adminisztrátor e-mail-címét. A jogosultság megerősített e-mail-címmel vagy
            Google-bejelentkezéssel automatikusan aktiválódik.
          </p>
        </div>

        <form onSubmit={handleAddAdmin} className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
          <div className="flex-1 space-y-1.5">
            <label htmlFor="new-admin-email" className="block text-xs font-medium text-[#6E655B]">
              Új admin e-mail-címe
            </label>
            <input
              id="new-admin-email"
              type="email"
              required
              value={newAdminEmail}
              onChange={(e) => setNewAdminEmail(e.target.value)}
              placeholder="pelda@domain.hu"
              className="w-full px-3.5 py-2.5 min-h-[44px] text-sm text-[#2E2A25] bg-white border border-[#DDD4C6] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#5D7357]/35"
            />
          </div>
          <button
            type="submit"
            disabled={adminBusy}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] text-sm font-semibold text-[#FCFBF8] bg-[#5D7357] rounded-lg hover:bg-[#465941] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Hozzáadás
          </button>
        </form>

        {adminFeedback && (
          <p
            className={`text-xs ${
              adminFeedback.kind === 'ok' ? 'text-[#5D7357]' : 'text-[#A6755D]'
            }`}
          >
            {adminFeedback.text}
          </p>
        )}

        <ul className="divide-y divide-[#EFEAE0] border-t border-[#EFEAE0]">
          <li className="py-3 flex items-center justify-between gap-3 text-sm">
            <div>
              <span className="font-medium text-[#2E2A25]">{PRIMARY_ADMIN_EMAIL}</span>
              <span className="ml-2 text-xs text-[#6E655B]">Főadmin (nem törölhető)</span>
            </div>
          </li>

          {loadingAdmins ? (
            <li className="py-3 text-xs text-[#6E655B]">További adminok betöltése...</li>
          ) : (
            admins.map((row) => {
              const isSelf = row.email === currentUserEmail;
              return (
                <li key={row.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                  <div>
                    <span className="font-medium text-[#2E2A25]">{row.email}</span>
                    {isSelf && <span className="ml-2 text-xs text-[#5D7357]">(Te)</span>}
                  </div>
                  <button
                    type="button"
                    disabled={adminBusy || isSelf}
                    onClick={() => handleRemoveAdmin(row.email)}
                    title={isSelf ? 'Saját magadat nem távolíthatod el' : 'Jogosultság eltávolítása'}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#A6755D] hover:bg-[#F3E9E2] disabled:opacity-40 rounded-lg cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Eltávolítás
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </section>

      {/* Toplista moderáció */}
      <section className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-[#EFEAE0]">
          <h2 className="font-display text-lg font-semibold text-[#2E2A25]">
            Szókirakó toplista moderáció (Top 10)
          </h2>
        </div>
        {loadingEntries ? (
          <p className="p-6 text-sm text-[#6E655B] text-center">Betöltés...</p>
        ) : entries.length === 0 ? (
          <p className="p-6 text-sm text-[#6E655B] text-center">Nincs bejegyzés a toplistán.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse tabular-nums">
              <thead>
                <tr className="border-b border-[#DDD4C6] bg-[#EFEAE0]/50 text-xs font-medium text-[#6E655B]">
                  <th className="py-2.5 px-5">Hely</th>
                  <th className="py-2.5 px-4">Játékos</th>
                  <th className="py-2.5 px-4 text-right">Pontszám</th>
                  <th className="py-2.5 px-5 text-right">Művelet</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAE0]">
                {entries.map((row, idx) => (
                  <tr key={row.id}>
                    <td className="py-3 px-5 font-mono text-xs text-[#6E655B]">{idx + 1}.</td>
                    <td className="py-3 px-4 font-medium text-[#2E2A25]">{row.displayName}</td>
                    <td className="py-3 px-4 text-right font-mono text-[#5D7357]">{row.score} pt</td>
                    <td className="py-3 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteEntry(row.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs text-[#A6755D] hover:bg-[#F3E9E2] rounded-md cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Törlés
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Szótenger toplista moderáció */}
      <section className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-[#EFEAE0]">
          <h2 className="font-display text-lg font-semibold text-[#2E2A25]">
            Szótenger toplista moderáció (Top 10)
          </h2>
        </div>
        {loadingWordSeaEntries ? (
          <p className="p-6 text-sm text-[#6E655B] text-center">Betöltés...</p>
        ) : wordSeaEntries.length === 0 ? (
          <p className="p-6 text-sm text-[#6E655B] text-center">
            Nincs bejegyzés a Szótenger toplistán.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse tabular-nums">
              <thead>
                <tr className="border-b border-[#DDD4C6] bg-[#EFEAE0]/50 text-xs font-medium text-[#6E655B]">
                  <th className="py-2.5 px-5">Hely</th>
                  <th className="py-2.5 px-4">Játékos</th>
                  <th className="py-2.5 px-4">Szótár</th>
                  <th className="py-2.5 px-4 text-right">Pontszám</th>
                  <th className="py-2.5 px-5 text-right">Művelet</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAE0]">
                {wordSeaEntries.map((row, idx) => (
                  <tr key={row.id}>
                    <td className="py-3 px-5 font-mono text-xs text-[#6E655B]">{idx + 1}.</td>
                    <td className="py-3 px-4 font-medium text-[#2E2A25]">{row.displayName}</td>
                    <td className="py-3 px-4 text-xs">
                      <span
                        className={
                          row.lexiconMode === 'dialect'
                            ? 'font-semibold text-[#A6755D]'
                            : 'text-[#6E655B]'
                        }
                      >
                        {row.lexiconMode === 'dialect' ? 'Tájszavak' : 'Köznyelvi'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-[#5D7357]">{row.score} pt</td>
                    <td className="py-3 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteWordSeaEntry(row.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs text-[#A6755D] hover:bg-[#F3E9E2] rounded-md cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Törlés
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
        </div>
      )}
    </main>
  );
}
