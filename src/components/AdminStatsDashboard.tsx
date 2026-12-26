import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, RotateCw } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { fetchDailyStats, getLocalDayString } from '../firebase';
import type { DailyStatsRecord } from '../types/game';

type StatsRange = '7d' | '30d' | 'monthly';

interface AggregatedRow {
  key: string;
  label: string;
  fullLabel: string;
  builderCount: number;
  builderScoreSum: number;
  builderAvg: number | null;
  wordleCount: number;
  wordleWins: number;
  wordleWinRate: number | null;
  wordSeaCount: number;
  wordSeaScoreSum: number;
  wordSeaAvg: number | null;
  guestCount: number;
  totalCount: number;
  guestRate: number;
}

const COLORS = {
  builder: '#5D7357',
  wordle: '#A6755D',
  wordsea: '#4B6478',
  grid: '#E6DFD3',
  axis: '#6E655B',
};

const HU_MONTHS = [
  'jan.',
  'feb.',
  'márc.',
  'ápr.',
  'máj.',
  'jún.',
  'júl.',
  'aug.',
  'szept.',
  'okt.',
  'nov.',
  'dec.',
];

function formatShortDay(dayKey: string): string {
  const parts = dayKey.split('-');
  if (parts.length !== 3) return dayKey;
  const m = Number(parts[1]);
  const d = Number(parts[2]);
  return `${m}.${String(d).padStart(2, '0')}.`;
}

function formatMonthLabel(monthKey: string): string {
  const parts = monthKey.split('-');
  if (parts.length !== 2) return monthKey;
  const mIdx = Number(parts[1]) - 1;
  return `${parts[0]} ${HU_MONTHS[mIdx] ?? parts[1]}`;
}

function formatShortMonth(monthKey: string): string {
  const parts = monthKey.split('-');
  if (parts.length !== 2) return monthKey;
  const mIdx = Number(parts[1]) - 1;
  return `${parts[0].slice(2)}. ${HU_MONTHS[mIdx] ?? parts[1]}`;
}

function buildEmptyDay(day: string): DailyStatsRecord {
  return {
    day,
    month: day.slice(0, 7),
    builderCount: 0,
    builderScoreSum: 0,
    wordleCount: 0,
    wordleWins: 0,
    wordSeaCount: 0,
    wordSeaScoreSum: 0,
    guestCount: 0,
  };
}

function toAggregatedRow(
  key: string,
  label: string,
  fullLabel: string,
  rec: Omit<DailyStatsRecord, 'day' | 'month'>,
): AggregatedRow {
  const totalCount = rec.builderCount + rec.wordleCount + rec.wordSeaCount;
  return {
    key,
    label,
    fullLabel,
    builderCount: rec.builderCount,
    builderScoreSum: rec.builderScoreSum,
    builderAvg: rec.builderCount > 0 ? Math.round(rec.builderScoreSum / rec.builderCount) : null,
    wordleCount: rec.wordleCount,
    wordleWins: rec.wordleWins,
    wordleWinRate: rec.wordleCount > 0 ? Math.round((rec.wordleWins / rec.wordleCount) * 100) : null,
    wordSeaCount: rec.wordSeaCount,
    wordSeaScoreSum: rec.wordSeaScoreSum,
    wordSeaAvg: rec.wordSeaCount > 0 ? Math.round(rec.wordSeaScoreSum / rec.wordSeaCount) : null,
    guestCount: rec.guestCount,
    totalCount,
    guestRate: totalCount > 0 ? Math.round((rec.guestCount / totalCount) * 100) : 0,
  };
}

function csvCell(val: string | number | null): string {
  if (val === null) return '';
  const str = String(val);
  if (str.includes(';') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function AdminStatsDashboard() {
  const [range, setRange] = useState<StatsRange>('7d');
  const [records, setRecords] = useState<DailyStatsRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const rows = await fetchDailyStats(366);
      setRecords(rows);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Nem sikerült betölteni a statisztikai adatokat.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  const seriesRows = useMemo<AggregatedRow[]>(() => {
    const byDay = new Map<string, DailyStatsRecord>();
    for (const r of records) {
      byDay.set(r.day, r);
    }

    if (range === '7d' || range === '30d') {
      const daysCount = range === '7d' ? 7 : 30;
      const list: AggregatedRow[] = [];
      const now = new Date();
      for (let i = daysCount - 1; i >= 0; i--) {
        const dt = new Date(now);
        dt.setDate(now.getDate() - i);
        const dayKey = getLocalDayString(dt);
        const rec = byDay.get(dayKey) ?? buildEmptyDay(dayKey);
        list.push(toAggregatedRow(dayKey, formatShortDay(dayKey), dayKey, rec));
      }
      return list;
    }

    // Monthly rollup across the last 12 calendar months
    const monthBuckets = new Map<string, Omit<DailyStatsRecord, 'day' | 'month'>>();
    const now = new Date();
    for (let i = 11; i >= 0; i--) {
      const dt = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const mKey = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      monthBuckets.set(mKey, {
        builderCount: 0,
        builderScoreSum: 0,
        wordleCount: 0,
        wordleWins: 0,
        wordSeaCount: 0,
        wordSeaScoreSum: 0,
        guestCount: 0,
      });
    }

    for (const r of records) {
      const existing = monthBuckets.get(r.month) ?? {
        builderCount: 0,
        builderScoreSum: 0,
        wordleCount: 0,
        wordleWins: 0,
        wordSeaCount: 0,
        wordSeaScoreSum: 0,
        guestCount: 0,
      };
      existing.builderCount += r.builderCount;
      existing.builderScoreSum += r.builderScoreSum;
      existing.wordleCount += r.wordleCount;
      existing.wordleWins += r.wordleWins;
      existing.wordSeaCount += r.wordSeaCount;
      existing.wordSeaScoreSum += r.wordSeaScoreSum;
      existing.guestCount += r.guestCount;
      monthBuckets.set(r.month, existing);
    }

    return Array.from(monthBuckets.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([mKey, totals]) =>
        toAggregatedRow(mKey, formatShortMonth(mKey), formatMonthLabel(mKey), totals),
      );
  }, [range, records]);

  const summary = useMemo(() => {
    const totals = seriesRows.reduce(
      (acc, r) => ({
        builderCount: acc.builderCount + r.builderCount,
        builderScoreSum: acc.builderScoreSum + r.builderScoreSum,
        wordleCount: acc.wordleCount + r.wordleCount,
        wordleWins: acc.wordleWins + r.wordleWins,
        wordSeaCount: acc.wordSeaCount + r.wordSeaCount,
        wordSeaScoreSum: acc.wordSeaScoreSum + r.wordSeaScoreSum,
        guestCount: acc.guestCount + r.guestCount,
      }),
      {
        builderCount: 0,
        builderScoreSum: 0,
        wordleCount: 0,
        wordleWins: 0,
        wordSeaCount: 0,
        wordSeaScoreSum: 0,
        guestCount: 0,
      },
    );
    const totalRounds = totals.builderCount + totals.wordleCount + totals.wordSeaCount;
    return {
      ...totals,
      totalRounds,
      signedInCount: Math.max(0, totalRounds - totals.guestCount),
      guestRate: totalRounds > 0 ? Math.round((totals.guestCount / totalRounds) * 100) : 0,
      builderAvg:
        totals.builderCount > 0 ? Math.round(totals.builderScoreSum / totals.builderCount) : 0,
      wordSeaAvg:
        totals.wordSeaCount > 0 ? Math.round(totals.wordSeaScoreSum / totals.wordSeaCount) : 0,
      wordleWinRate:
        totals.wordleCount > 0 ? Math.round((totals.wordleWins / totals.wordleCount) * 100) : 0,
    };
  }, [seriesRows]);

  const pieData = useMemo(
    () =>
      [
        { name: 'Szókirakó', value: summary.builderCount, color: COLORS.builder },
        { name: 'Szókitaláló', value: summary.wordleCount, color: COLORS.wordle },
        { name: 'Szótenger', value: summary.wordSeaCount, color: COLORS.wordsea },
      ].filter((d) => d.value > 0),
    [summary.builderCount, summary.wordSeaCount, summary.wordleCount],
  );

  const tableRows = useMemo(() => [...seriesRows].reverse(), [seriesRows]);

  const handleExportCsv = () => {
    const header = [
      range === 'monthly' ? 'Hónap' : 'Dátum',
      'Összes kör',
      'Szókirakó körök',
      'Szókirakó átlagpont',
      'Szókitaláló körök',
      'Szókitaláló megfejtve',
      'Szókitaláló siker (%)',
      'Szótenger körök',
      'Szótenger átlagpont',
      'Vendég körök',
      'Vendég arány (%)',
    ];
    const lines = [
      header.map(csvCell).join(';'),
      ...tableRows.map((r) =>
        [
          r.fullLabel,
          r.totalCount,
          r.builderCount,
          r.builderCount > 0 ? r.builderAvg : '',
          r.wordleCount,
          r.wordleWins,
          r.wordleCount > 0 ? r.wordleWinRate : '',
          r.wordSeaCount,
          r.wordSeaCount > 0 ? r.wordSeaAvg : '',
          r.guestCount,
          r.totalCount > 0 ? r.guestRate : '',
        ]
          .map(csvCell)
          .join(';'),
      ),
    ];
    const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const rangeTag = range === '7d' ? '7nap' : range === '30d' ? '30nap' : 'havi';
    link.download = `betuliget-statisztika-${rangeTag}-${getLocalDayString()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const periodLabel =
    range === '7d' ? 'Az elmúlt 7 nap' : range === '30d' ? 'Az elmúlt 30 nap' : 'Az elmúlt 12 hónap';

  return (
    <div className="space-y-6">
      {/* Toolbar: timeframe segmented switch + refresh + CSV export */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Időszak választás"
          className="inline-flex items-center gap-0.5 p-1 bg-[#EFEAE0] border border-[#DDD4C6] rounded-lg"
        >
          {(
            [
              { id: '7d', label: 'Utolsó 7 nap' },
              { id: '30d', label: 'Utolsó 30 nap' },
              { id: 'monthly', label: 'Havi bontás' },
            ] as const
          ).map((item) => {
            const active = range === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setRange(item.id)}
                aria-pressed={active}
                className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#FCFBF8] text-[#2E2A25] shadow-xs'
                    : 'text-[#6E655B] hover:text-[#2E2A25]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void loadStats()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-medium text-[#2E2A25] bg-[#FCFBF8] border border-[#DDD4C6] rounded-lg hover:bg-[#EFEAE0] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Frissítés</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={loading || summary.totalRounds === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-[#FCFBF8] bg-[#5D7357] rounded-lg hover:bg-[#465941] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV letöltés</span>
          </button>
        </div>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="space-y-6" aria-busy="true">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-24 bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl animate-pulse"
              />
            ))}
          </div>
          <div className="h-72 bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl animate-pulse" />
        </div>
      )}

      {/* Error State */}
      {!loading && error && (
        <section className="bg-[#F3E9E2] border border-[#A6755D]/40 rounded-xl p-6 space-y-3">
          <h2 className="font-display text-lg font-semibold text-[#2E2A25]">
            Nem sikerült betölteni a statisztikát
          </h2>
          <p className="text-sm text-[#6E655B] break-words">
            Ellenőrizd, hogy a Firestore biztonsági szabályok frissítve vannak-e a{' '}
            <span className="font-mono text-xs">daily_stats</span> gyűjteményre, majd próbáld újra.
          </p>
          <button
            type="button"
            onClick={() => void loadStats()}
            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] text-xs font-semibold text-[#FCFBF8] bg-[#5D7357] rounded-lg hover:bg-[#465941] cursor-pointer"
          >
            Újrapróbálom
          </button>
        </section>
      )}

      {/* KPI Strip */}
      {!loading && !error && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-4 sm:p-5 space-y-1">
              <p className="text-xs text-[#6E655B]">Összes befejezett kör</p>
              <p className="font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-[#2E2A25]">
                {summary.totalRounds}
              </p>
              <p className="text-[11px] text-[#6E655B] tabular-nums">
                {summary.signedInCount} belépett · {summary.guestCount} vendég ({summary.guestRate}%)
              </p>
            </div>

            <div className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-4 sm:p-5 space-y-1">
              <p className="text-xs text-[#6E655B]">Szókirakó átlagpont</p>
              <p className="font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-[#5D7357]">
                {summary.builderCount > 0 ? `${summary.builderAvg} pt` : '—'}
              </p>
              <p className="text-[11px] text-[#6E655B] tabular-nums">
                {summary.builderCount} befejezett kör
              </p>
            </div>

            <div className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-4 sm:p-5 space-y-1">
              <p className="text-xs text-[#6E655B]">Szótenger átlagpont</p>
              <p className="font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-[#4B6478]">
                {summary.wordSeaCount > 0 ? `${summary.wordSeaAvg} pt` : '—'}
              </p>
              <p className="text-[11px] text-[#6E655B] tabular-nums">
                {summary.wordSeaCount} befejezett kör
              </p>
            </div>

            <div className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-4 sm:p-5 space-y-1">
              <p className="text-xs text-[#6E655B]">Szókitaláló sikerarány</p>
              <p className="font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-[#A6755D]">
                {summary.wordleCount > 0 ? `${summary.wordleWinRate}%` : '—'}
              </p>
              <p className="text-[11px] text-[#6E655B] tabular-nums">
                {summary.wordleWins} / {summary.wordleCount} megfejtve
              </p>
            </div>
          </div>

          {summary.totalRounds === 0 ? (
            <section className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-8 text-center space-y-2">
              <h2 className="font-display text-xl font-semibold text-[#2E2A25]">
                Még nincs rögzített kör ebben az időszakban
              </h2>
              <p className="text-sm text-[#6E655B] max-w-md mx-auto">
                {periodLabel} alatt még nem zárult le játék az új statisztika aktiválása óta. Amint
                egy játékos (vagy vendég) befejez egy kört, itt azonnal megjelenik a grafikon és a
                táblázat.
              </p>
            </section>
          ) : (
            <>
              {/* Main Time-Series Stacked Bar Chart */}
              <section className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h2 className="font-display text-xl font-semibold text-[#2E2A25]">
                      Befejezett körök játékonként
                    </h2>
                    <p className="text-xs text-[#6E655B] mt-0.5">
                      {periodLabel} · bejelentkezett és vendég játékok összesen
                    </p>
                  </div>
                </div>

                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={seriesRows}
                      margin={{ top: 8, right: 12, left: -12, bottom: 4 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke={COLORS.grid} vertical={false} />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 11, fill: COLORS.axis }}
                        axisLine={{ stroke: COLORS.grid }}
                        tickLine={false}
                        minTickGap={range === '30d' ? 14 : 4}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 11, fill: COLORS.axis }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#FCFBF8',
                          borderColor: '#DDD4C6',
                          borderRadius: '10px',
                          fontSize: '12px',
                          color: '#2E2A25',
                        }}
                        labelFormatter={(_label, payload) =>
                          payload?.[0]?.payload?.fullLabel ?? String(_label)
                        }
                      />
                      <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                      <Bar
                        dataKey="builderCount"
                        name="Szókirakó"
                        stackId="games"
                        fill={COLORS.builder}
                        radius={[0, 0, 0, 0]}
                      />
                      <Bar
                        dataKey="wordleCount"
                        name="Szókitaláló"
                        stackId="games"
                        fill={COLORS.wordle}
                        radius={[0, 0, 0, 0]}
                      />
                      <Bar
                        dataKey="wordSeaCount"
                        name="Szótenger"
                        stackId="games"
                        fill={COLORS.wordsea}
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>

              {/* Second Row: Distribution Donut + Avg Score & Win Rate Trend */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
                <section className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-5 sm:p-6 space-y-4 flex flex-col">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-[#2E2A25]">
                      Játékmód megoszlás
                    </h2>
                    <p className="text-xs text-[#6E655B] mt-0.5">{periodLabel} arányai</p>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center gap-4 flex-1">
                    <div className="h-52 w-full sm:w-52 shrink-0">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={pieData}
                            dataKey="value"
                            nameKey="name"
                            innerRadius={48}
                            outerRadius={78}
                            paddingAngle={2}
                          >
                            {pieData.map((entry) => (
                              <Cell key={entry.name} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip
                            formatter={(val: unknown, name: unknown) => [
                              `${String(val)} kör`,
                              String(name),
                            ]}
                            contentStyle={{
                              backgroundColor: '#FCFBF8',
                              borderColor: '#DDD4C6',
                              borderRadius: '10px',
                              fontSize: '12px',
                            }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>

                    <ul className="space-y-3 flex-1 w-full text-sm tabular-nums">
                      {[
                        { label: 'Szókirakó', count: summary.builderCount, color: COLORS.builder },
                        { label: 'Szókitaláló', count: summary.wordleCount, color: COLORS.wordle },
                        { label: 'Szótenger', count: summary.wordSeaCount, color: COLORS.wordsea },
                      ].map((row) => {
                        const pct =
                          summary.totalRounds > 0
                            ? Math.round((row.count / summary.totalRounds) * 100)
                            : 0;
                        return (
                          <li
                            key={row.label}
                            className="flex items-center justify-between gap-3 border-b border-[#EFEAE0] pb-2 last:border-b-0 last:pb-0"
                          >
                            <span className="inline-flex items-center gap-2 text-[#2E2A25]">
                              <span
                                className="w-3 h-3 rounded-xs shrink-0"
                                style={{ backgroundColor: row.color }}
                                aria-hidden="true"
                              />
                              {row.label}
                            </span>
                            <span className="font-mono text-xs text-[#6E655B]">
                              <strong className="text-[#2E2A25]">{row.count}</strong> kör · {pct}%
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </section>

                <section className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-5 sm:p-6 space-y-4 flex flex-col">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-[#2E2A25]">
                      Átlagpontszám és sikerarány
                    </h2>
                    <p className="text-xs text-[#6E655B] mt-0.5">
                      Bal tengely: pont (pt) · jobb tengely: Szókitaláló siker (%)
                    </p>
                  </div>

                  <div className="h-56 w-full flex-1">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={seriesRows}
                        margin={{ top: 8, right: 4, left: -12, bottom: 4 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke={COLORS.grid} vertical={false} />
                        <XAxis
                          dataKey="label"
                          tick={{ fontSize: 11, fill: COLORS.axis }}
                          axisLine={{ stroke: COLORS.grid }}
                          tickLine={false}
                          minTickGap={range === '30d' ? 14 : 4}
                        />
                        <YAxis
                          yAxisId="score"
                          tick={{ fontSize: 11, fill: COLORS.axis }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          yAxisId="pct"
                          orientation="right"
                          domain={[0, 100]}
                          tickFormatter={(v: number) => `${v}%`}
                          tick={{ fontSize: 11, fill: COLORS.axis }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#FCFBF8',
                            borderColor: '#DDD4C6',
                            borderRadius: '10px',
                            fontSize: '12px',
                          }}
                          labelFormatter={(_label, payload) =>
                            payload?.[0]?.payload?.fullLabel ?? String(_label)
                          }
                        />
                        <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '6px' }} />
                        <Line
                          yAxisId="score"
                          type="monotone"
                          dataKey="builderAvg"
                          name="Szókirakó átlag (pt)"
                          stroke={COLORS.builder}
                          strokeWidth={2}
                          connectNulls
                          dot={{ r: 3 }}
                          activeDot={{ r: 4.5 }}
                        />
                        <Line
                          yAxisId="score"
                          type="monotone"
                          dataKey="wordSeaAvg"
                          name="Szótenger átlag (pt)"
                          stroke={COLORS.wordsea}
                          strokeWidth={2}
                          connectNulls
                          dot={{ r: 3 }}
                          activeDot={{ r: 4.5 }}
                        />
                        <Line
                          yAxisId="pct"
                          type="monotone"
                          dataKey="wordleWinRate"
                          name="Szókitaláló siker (%)"
                          stroke={COLORS.wordle}
                          strokeWidth={2}
                          strokeDasharray="4 3"
                          connectNulls
                          dot={{ r: 3 }}
                          activeDot={{ r: 4.5 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </section>
              </div>
            </>
          )}

          {/* Detailed Table */}
          <section className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl overflow-hidden">
            <div className="px-5 sm:px-6 py-4 border-b border-[#EFEAE0] flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-[#2E2A25]">
                {range === 'monthly' ? 'Havi részletes bontás' : 'Napi részletes bontás'}
              </h2>
              <span className="text-xs text-[#6E655B] tabular-nums">
                {tableRows.length} időszak megjelenítve
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm border-collapse tabular-nums">
                <thead>
                  <tr className="border-b border-[#DDD4C6] bg-[#EFEAE0]/50 text-[11px] sm:text-xs font-medium text-[#6E655B]">
                    <th className="py-2.5 px-4 whitespace-nowrap">
                      {range === 'monthly' ? 'Hónap' : 'Dátum'}
                    </th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">Összes</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">Szókirakó</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">Átlag (pt)</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">Szókitaláló</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">Siker (%)</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">Szótenger</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">Átlag (pt)</th>
                    <th className="py-2.5 px-4 text-right whitespace-nowrap">Vendég (%)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEAE0]">
                  {tableRows.map((row) => (
                    <tr key={row.key} className="hover:bg-[#EFEAE0]/35 transition-colors">
                      <td className="py-2.5 px-4 font-mono text-xs text-[#2E2A25] whitespace-nowrap">
                        {row.fullLabel}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-semibold text-[#2E2A25]">
                        {row.totalCount}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-[#5D7357]">
                        {row.builderCount}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-[#6E655B]">
                        {row.builderCount > 0 ? row.builderAvg : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-[#A6755D]">
                        {row.wordleCount}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-[#6E655B]">
                        {row.wordleCount > 0 ? `${row.wordleWinRate}%` : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-[#4B6478]">
                        {row.wordSeaCount}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-[#6E655B]">
                        {row.wordSeaCount > 0 ? row.wordSeaAvg : '—'}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-[#6E655B]">
                        {row.totalCount > 0 ? `${row.guestRate}%` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
