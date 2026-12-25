import { useEffect, useState, type FormEvent } from 'react';
import { Check, LogOut, Trash2 } from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  deleteUserAccountCompletely,
  fetchUserLeaderboardEntries,
  formatFirebaseAuthError,
  updateUserNickname,
} from '../firebase';
import type { LeaderboardEntry, UserProfile } from '../types/game';

interface AccountViewProps {
  user: User;
  profile: UserProfile | null;
  roundSeconds: number;
  isAdmin: boolean;
  onProfileUpdated: (profile: UserProfile) => void;
  onOpenAdmin: () => void;
  onSignOut: () => void;
  onAccountDeleted: () => void;
}

interface WordleLocalStats {
  played: number;
  won: number;
  streak: number;
  maxStreak: number;
}

function readWordleLocalStats(): WordleLocalStats {
  try {
    const raw = window.localStorage.getItem('betuliget_wordle_stats');
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<WordleLocalStats>;
      return {
        played: Number(parsed.played ?? 0),
        won: Number(parsed.won ?? 0),
        streak: Number(parsed.streak ?? 0),
        maxStreak: Number(parsed.maxStreak ?? 0),
      };
    }
  } catch {
    // ignore storage errors
  }
  return { played: 0, won: 0, streak: 0, maxStreak: 0 };
}

export function AccountView({
  user,
  profile,
  roundSeconds,
  isAdmin,
  onProfileUpdated,
  onOpenAdmin,
  onSignOut,
  onAccountDeleted,
}: AccountViewProps) {
  const initialName = profile?.displayName || user.displayName || user.email?.split('@')[0] || 'Játékos';
  const [nickname, setNickname] = useState(initialName);
  const [savingName, setSavingName] = useState(false);
  const [nameFeedback, setNameFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const [myEntries, setMyEntries] = useState<LeaderboardEntry[]>([]);
  const [loadingEntries, setLoadingEntries] = useState(true);
  const [wordleStats] = useState<WordleLocalStats>(() => readWordleLocalStats());

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [confirmWord, setConfirmWord] = useState('');
  const [reauthPassword, setReauthPassword] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const hasPasswordProvider = user.providerData.some((p) => p.providerId === 'password');
  const hasGoogleProvider = user.providerData.some((p) => p.providerId === 'google.com');
  const providerLabel = hasGoogleProvider && hasPasswordProvider
    ? 'Google és e-mail / jelszó'
    : hasGoogleProvider
      ? 'Google-fiók'
      : 'E-mail és jelszó';

  useEffect(() => {
    setNickname(profile?.displayName || user.displayName || user.email?.split('@')[0] || 'Játékos');
  }, [profile?.displayName, user.displayName, user.email]);

  useEffect(() => {
    let active = true;
    setLoadingEntries(true);
    fetchUserLeaderboardEntries(user.uid, 10)
      .then((rows) => {
        if (active) setMyEntries(rows);
      })
      .catch(() => {
        if (active) setMyEntries([]);
      })
      .finally(() => {
        if (active) setLoadingEntries(false);
      });
    return () => {
      active = false;
    };
  }, [user.uid]);

  const handleSaveNickname = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = nickname.trim();
    if (trimmed.length < 1) {
      setNameFeedback({ kind: 'err', text: 'A becenév nem lehet üres.' });
      return;
    }
    if (trimmed.length > 80) {
      setNameFeedback({ kind: 'err', text: 'A becenév legfeljebb 80 karakter hosszú lehet.' });
      return;
    }

    setSavingName(true);
    setNameFeedback(null);
    try {
      const updated = await updateUserNickname(user, trimmed);
      onProfileUpdated(updated);
      setMyEntries((prev) => prev.map((row) => ({ ...row, displayName: updated.displayName })));
      setNameFeedback({
        kind: 'ok',
        text: 'Becenév elmentve — a korábbi toplista-bejegyzéseiden is frissült.',
      });
    } catch (err) {
      setNameFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Nem sikerült menteni a becenevet.',
      });
    } finally {
      setSavingName(false);
    }
  };

  const handleConfirmDelete = async (e: FormEvent) => {
    e.preventDefault();
    if (confirmWord.trim().toLocaleUpperCase('hu-HU') !== 'TÖRLÉS') {
      setDeleteError('A folytatáshoz írd be pontosan: TÖRLÉS');
      return;
    }
    if (hasPasswordProvider && !hasGoogleProvider && !reauthPassword) {
      setDeleteError('Biztonsági okokból add meg a jelenlegi jelszavadat.');
      return;
    }

    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteUserAccountCompletely(
        user,
        hasPasswordProvider && !hasGoogleProvider ? reauthPassword : undefined,
      );
      onAccountDeleted();
    } catch (err) {
      setDeleteError(formatFirebaseAuthError(err));
    } finally {
      setDeleting(false);
    }
  };

  const winRate =
    wordleStats.played > 0 ? Math.round((wordleStats.won / wordleStats.played) * 100) : 0;

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6 sm:space-y-8 relative z-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#DDD4C6] pb-5">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#2E2A25]">
            Fiókom
          </h1>
          <p className="text-sm text-[#6E655B]">
            {user.email || 'Bejelentkezett játékos'}
            <span aria-hidden="true"> · </span>
            <span>{providerLabel}</span>
            {isAdmin && (
              <>
                <span aria-hidden="true"> · </span>
                <span className="text-[#5D7357] font-medium">Adminisztrátor</span>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="px-4 py-2 min-h-[42px] text-xs font-medium text-[#2E2A25] bg-[#EFEAE0] border border-[#DDD4C6] rounded-lg hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              Admin felület
            </button>
          )}
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[42px] text-xs font-medium text-[#2E2A25] bg-[#FCFBF8] border border-[#DDD4C6] rounded-lg hover:bg-[#EFEAE0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Kilépés
          </button>
        </div>
      </div>

      {/* Becenév módosítása */}
      <section className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-5 sm:p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="font-display text-xl font-semibold text-[#2E2A25]">
            Megjelenített becenév
          </h2>
          <p className="text-sm text-[#6E655B]">
            Ez a név jelenik meg a játékban és a Top 10 toplistán. E-mail-címed mások számára rejtve marad.
          </p>
        </div>

        <form onSubmit={handleSaveNickname} className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
          <div className="flex-1 space-y-1.5">
            <label htmlFor="account-nickname" className="block text-xs font-medium text-[#6E655B]">
              Becenév
            </label>
            <input
              id="account-nickname"
              type="text"
              maxLength={80}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              className="w-full px-3.5 py-2.5 min-h-[44px] text-sm text-[#2E2A25] bg-white border border-[#DDD4C6] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#5D7357]/35"
              placeholder="Pl. KőrisLiget"
            />
          </div>
          <button
            type="submit"
            disabled={savingName}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] text-sm font-semibold text-[#FCFBF8] bg-[#5D7357] rounded-lg hover:bg-[#465941] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Check className="w-4 h-4" />
            {savingName ? 'Mentés...' : 'Név mentése'}
          </button>
        </form>

        {nameFeedback && (
          <p
            className={`text-xs ${
              nameFeedback.kind === 'ok' ? 'text-[#5D7357]' : 'text-[#A6755D]'
            }`}
          >
            {nameFeedback.text}
          </p>
        )}
      </section>

      {/* Mini statisztika */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-5 sm:p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#2E2A25]">
            Szókirakó ({roundSeconds} mp)
          </h2>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-4 text-sm tabular-nums">
            <div>
              <dt className="text-xs text-[#6E655B]">Lejátszott körök</dt>
              <dd className="font-mono text-xl font-semibold text-[#2E2A25] mt-0.5">
                {profile?.totalGames ?? 0}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#6E655B]">Egyéni rekord</dt>
              <dd className="font-mono text-xl font-semibold text-[#5D7357] mt-0.5">
                {profile?.bestScore ?? 0} pt
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#6E655B]">Napi sorozat</dt>
              <dd className="font-mono text-xl font-semibold text-[#A6755D] mt-0.5">
                {profile?.currentStreak ?? 0} nap
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#6E655B]">Leghosszabb sorozat</dt>
              <dd className="font-mono text-xl font-semibold text-[#2E2A25] mt-0.5">
                {profile?.longestStreak ?? 0} nap
              </dd>
            </div>
          </dl>
          {profile?.lastPlayedDay && (
            <p className="text-xs text-[#6E655B] border-t border-[#EFEAE0] pt-3 tabular-nums">
              Utolsó aktív nap: <span className="font-mono text-[#2E2A25]">{profile.lastPlayedDay}</span>
            </p>
          )}
        </div>

        <div className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-5 sm:p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#2E2A25]">
            5 betűs Szókitaláló
          </h2>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-4 text-sm tabular-nums">
            <div>
              <dt className="text-xs text-[#6E655B]">Lejátszott</dt>
              <dd className="font-mono text-xl font-semibold text-[#2E2A25] mt-0.5">
                {wordleStats.played}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#6E655B]">Nyerési arány</dt>
              <dd className="font-mono text-xl font-semibold text-[#5D7357] mt-0.5">
                {winRate}%
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#6E655B]">Aktuális sorozat</dt>
              <dd className="font-mono text-xl font-semibold text-[#A6755D] mt-0.5">
                {wordleStats.streak}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#6E655B]">Max. sorozat</dt>
              <dd className="font-mono text-xl font-semibold text-[#2E2A25] mt-0.5">
                {wordleStats.maxStreak}
              </dd>
            </div>
          </dl>
          <p className="text-xs text-[#6E655B] border-t border-[#EFEAE0] pt-3">
            A Szókitaláló statisztika ezen az eszközön tárolódik.
          </p>
        </div>
      </section>

      {/* Saját legjobb beküldött eredmények */}
      <section className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-[#EFEAE0]">
          <h2 className="font-display text-lg font-semibold text-[#2E2A25]">
            Saját beküldött eredményeim
          </h2>
        </div>
        {loadingEntries ? (
          <p className="p-6 text-sm text-[#6E655B] text-center">Betöltés...</p>
        ) : myEntries.length === 0 ? (
          <p className="p-6 text-sm text-[#6E655B] text-center">
            Még nincs mentett köznyelvi köreredményed.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse tabular-nums">
              <thead>
                <tr className="border-b border-[#DDD4C6] bg-[#EFEAE0]/50 text-xs font-medium text-[#6E655B]">
                  <th className="py-2.5 px-5">Pontszám</th>
                  <th className="py-2.5 px-4">Szavak</th>
                  <th className="py-2.5 px-4">Leghosszabb szó</th>
                  <th className="py-2.5 px-5 text-right">Dátum</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAE0]">
                {myEntries.slice(0, 6).map((row) => (
                  <tr key={row.id}>
                    <td className="py-3 px-5 font-mono font-semibold text-[#5D7357]">
                      {row.score} pt
                    </td>
                    <td className="py-3 px-4 font-mono text-[#6E655B]">{row.wordsCount} db</td>
                    <td className="py-3 px-4 text-[#2E2A25]">{row.longestWord}</td>
                    <td className="py-3 px-5 text-right text-xs text-[#6E655B] font-mono">
                      {new Date(row.createdAtMs).toLocaleDateString('hu-HU')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Veszélyzóna: teljes fióktörlés */}
      <section className="bg-[#FCFBF8] border border-[#A6755D]/45 rounded-xl p-5 sm:p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="font-display text-lg font-semibold text-[#2E2A25]">
            Fiók végleges törlése
          </h2>
          <p className="text-sm text-[#6E655B]">
            A törlés visszavonhatatlan: eltávolítja a bejelentkezési fiókodat, a mentett profilodat, a
            helyi statisztikáidat és az összes korábbi toplista-bejegyzésedet.
          </p>
        </div>

        {!deleteDialogOpen ? (
          <button
            type="button"
            onClick={() => {
              setDeleteDialogOpen(true);
              setDeleteError(null);
              setConfirmWord('');
              setReauthPassword('');
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-medium text-[#A6755D] bg-[#F3E9E2] border border-[#A6755D]/40 rounded-lg hover:opacity-90 transition-opacity cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            Fiókom törlése
          </button>
        ) : (
          <form onSubmit={handleConfirmDelete} className="space-y-4 border-t border-[#EFEAE0] pt-4">
            <div className="space-y-1.5">
              <label htmlFor="delete-confirm" className="block text-xs font-medium text-[#2E2A25]">
                Megerősítéshez írd be nagybetűvel: <span className="font-mono">TÖRLÉS</span>
              </label>
              <input
                id="delete-confirm"
                type="text"
                value={confirmWord}
                onChange={(e) => setConfirmWord(e.target.value)}
                placeholder="TÖRLÉS"
                className="w-full sm:max-w-xs px-3.5 py-2.5 min-h-[44px] text-sm text-[#2E2A25] bg-white border border-[#DDD4C6] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#A6755D]/40"
              />
            </div>

            {hasPasswordProvider && !hasGoogleProvider && (
              <div className="space-y-1.5">
                <label htmlFor="delete-password" className="block text-xs font-medium text-[#2E2A25]">
                  Jelenlegi jelszó (biztonsági újraazonosítás)
                </label>
                <input
                  id="delete-password"
                  type="password"
                  autoComplete="current-password"
                  value={reauthPassword}
                  onChange={(e) => setReauthPassword(e.target.value)}
                  className="w-full sm:max-w-xs px-3.5 py-2.5 min-h-[44px] text-sm text-[#2E2A25] bg-white border border-[#DDD4C6] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#A6755D]/40"
                />
              </div>
            )}

            {hasGoogleProvider && (
              <p className="text-xs text-[#6E655B]">
                A megerősítés után felugrik a Google újraazonosítási ablaka — csak sikeres belépés
                után törlődnek az adataid.
              </p>
            )}

            {deleteError && <p className="text-xs text-[#A6755D]">{deleteError}</p>}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={deleting}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-[#A6755D] rounded-lg hover:opacity-90 disabled:opacity-60 transition-opacity cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                {deleting ? 'Törlés folyamatban...' : 'Végleges törlés megerősítése'}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => {
                  setDeleteDialogOpen(false);
                  setDeleteError(null);
                }}
                className="px-4 py-2.5 min-h-[44px] text-sm font-medium text-[#6E655B] hover:text-[#2E2A25] cursor-pointer"
              >
                Mégse
              </button>
            </div>
          </form>
        )}
      </section>
    </main>
  );
}
