import React, { useMemo } from 'react';
import {
  Banknote,
  BarChart3,
  CheckCircle2,
  History,
  Hourglass,
  X,
} from 'lucide-react';
import { DayStatus } from '../types';
import { SirajStore } from '../hooks/useSirajStore';
import {
  formatDzd,
  formatMonthShortName,
  formatMonthTitle,
  formatTimestamp,
} from '../lib/wageCalculator';

interface StatsScreenProps {
  store: SirajStore;
}

export const StatsScreen: React.FC<StatsScreenProps> = ({ store }) => {
  const { monthSummary: current, allTimeSummary: allTime, workDays, strings, isArabic } = store;
  const monthTitle = formatMonthTitle(current.year, current.monthZeroBased, isArabic);

  const recentLogs = useMemo(
    () =>
      [...workDays]
        .sort((a, b) => b.recordedAtMillis - a.recordedAtMillis)
        .slice(0, 15),
    [workDays]
  );

  const totalLogged = current.workedDays + current.offDays;
  const workedRatio = totalLogged > 0 ? current.workedDays / totalLogged : 0;
  const ringRadius = 56;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - workedRatio);

  const chartItems = useMemo(
    () => [...allTime.monthlySummaries].slice(0, 6).reverse(),
    [allTime.monthlySummaries]
  );
  const maxWage = useMemo(
    () => Math.max(1, ...chartItems.map((i) => i.totalWageDzd)),
    [chartItems]
  );

  return (
    <div className="mx-auto flex w-full max-w-[780px] flex-col gap-3.5 px-4 py-4 pb-8">
      <header>
        <h1 className="font-display text-2xl font-bold leading-tight">{strings.statsTitle}</h1>
        <p className="text-sm" style={{ color: 'var(--color-on-surface-muted)' }}>
          {monthTitle}
        </p>
      </header>

      {/* Key Stat Cards Grid */}
      <div className="grid grid-cols-2 gap-2.5">
        <MetricTile
          icon={<CheckCircle2 className="h-[22px] w-[22px]" style={{ color: '#138A58' }} />}
          label={strings.workedDaysLabel}
          value={String(current.workedDays)}
        />
        <MetricTile
          icon={<X className="h-[22px] w-[22px]" style={{ color: 'var(--color-status-absent)' }} />}
          label={strings.offDaysLabel}
          value={String(current.offDays)}
        />
        <MetricTile
          icon={<Banknote className="h-[22px] w-[22px]" style={{ color: 'var(--color-secondary)' }} />}
          label={strings.dailyWageTitle}
          value={formatDzd(current.dailyWageDzd, isArabic)}
        />
        <MetricTile
          icon={<BarChart3 className="h-[22px] w-[22px]" style={{ color: 'var(--color-primary)' }} />}
          label={strings.monthlyTotalTitle}
          value={formatDzd(current.totalWageDzd, isArabic)}
        />
      </div>

      {/* All-Time Banner */}
      <section
        className="flex items-center justify-between gap-3 rounded-[20px] p-4"
        style={{
          backgroundColor: 'var(--color-primary-container)',
          color: 'var(--color-on-primary-container)',
        }}
      >
        <div className="flex min-w-0 items-center gap-3">
          <div
            className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-full"
            style={{ backgroundColor: 'rgba(11, 108, 73, 0.14)' }}
          >
            <Hourglass className="h-6 w-6" style={{ color: 'var(--color-primary)' }} />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-base font-semibold leading-snug">
              {strings.allTimeWorkedDaysLabel}
            </h2>
            <p className="text-xs tabular-nums opacity-80">
              {strings.allTimeEarningsLabel}: {formatDzd(allTime.totalEarningsDzd, isArabic)}
            </p>
          </div>
        </div>
        <span
          className="font-display text-3xl font-bold tabular-nums shrink-0"
          style={{ color: 'var(--color-primary)' }}
        >
          {allTime.totalWorkedDays}
        </span>
      </section>

      {/* Attendance Ratio Ring */}
      <section
        className="rounded-[20px] p-4 shadow-xs"
        style={{ backgroundColor: 'var(--color-surface)' }}
      >
        <h2 className="mb-3.5 font-display text-base font-semibold">{strings.ratioTitle}</h2>
        <div className="flex justify-center">
          <div className="relative h-[136px] w-[136px]">
            <svg viewBox="0 0 136 136" className="h-full w-full -rotate-90" aria-hidden="true">
              <circle
                cx="68"
                cy="68"
                r={ringRadius}
                fill="none"
                strokeWidth="16"
                style={{
                  stroke:
                    totalLogged > 0 ? 'rgba(201, 59, 59, 0.28)' : 'var(--color-surface-variant)',
                }}
              />
              {workedRatio > 0 && (
                <circle
                  cx="68"
                  cy="68"
                  r={ringRadius}
                  fill="none"
                  stroke="#138A58"
                  strokeWidth="16"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-all duration-300"
                />
              )}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-display text-xl font-bold tabular-nums">
                {Math.round(workedRatio * 100)}%
              </span>
              <span
                className="text-xs font-medium tabular-nums"
                style={{ color: 'var(--color-on-surface-muted)' }}
              >
                {current.workedDays}/{totalLogged}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Monthly Earnings Comparison Bar Chart */}
      {chartItems.length > 0 && (
        <section
          className="rounded-[20px] p-4 shadow-xs"
          style={{ backgroundColor: 'var(--color-surface)' }}
        >
          <h2 className="mb-3.5 font-display text-base font-semibold">
            {strings.monthlyComparisonTitle}
          </h2>
          <div className="flex h-[140px] items-end gap-2">
            {chartItems.map((item) => {
              const fraction = Math.min(1, Math.max(0, item.totalWageDzd / maxWage));
              const isSelected = item.monthKey === current.monthKey;
              return (
                <div
                  key={item.monthKey}
                  className="flex h-full flex-1 flex-col items-center justify-end"
                  title={`${formatMonthTitle(item.year, item.monthZeroBased, isArabic)}: ${formatDzd(item.totalWageDzd, isArabic)}`}
                >
                  <div
                    className="relative h-full w-full max-w-[48px] overflow-hidden rounded-[10px]"
                    style={{ backgroundColor: 'var(--color-surface-variant)' }}
                  >
                    {fraction > 0 && (
                      <div
                        className="absolute inset-x-0 bottom-0 rounded-[10px] transition-all duration-300"
                        style={{
                          height: `${fraction * 100}%`,
                          backgroundColor: isSelected
                            ? 'var(--color-primary)'
                            : 'var(--color-secondary)',
                        }}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex gap-2">
            {chartItems.map((item) => {
              const isSelected = item.monthKey === current.monthKey;
              return (
                <span
                  key={item.monthKey}
                  className="flex-1 truncate text-center text-[11px]"
                  style={{
                    color: isSelected ? 'var(--color-primary)' : 'var(--color-on-surface-muted)',
                    fontWeight: isSelected ? 700 : 400,
                  }}
                >
                  {formatMonthShortName(item.monthZeroBased, isArabic)}
                </span>
              );
            })}
          </div>
        </section>
      )}

      {/* Recent Timestamped Activity Log */}
      <section className="flex flex-col gap-2.5">
        <div className="flex items-center gap-2 pt-1">
          <History className="h-5 w-5" style={{ color: 'var(--color-primary)' }} />
          <h2 className="font-display text-base font-semibold">{strings.recentLogTitle}</h2>
        </div>

        {recentLogs.length === 0 ? (
          <div
            className="rounded-[18px] p-6 text-center shadow-xs"
            style={{ backgroundColor: 'var(--color-surface)' }}
          >
            <h3 className="font-display text-base font-semibold">{strings.noActivityTitle}</h3>
            <p className="mt-1 text-sm" style={{ color: 'var(--color-on-surface-muted)' }}>
              {strings.noActivitySubtitle}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {recentLogs.map((log) => {
              const isWorked = log.status === DayStatus.WORKED;
              const tint = isWorked ? '#138A58' : 'var(--color-status-absent)';
              const label = isWorked ? `✓ ${strings.statusWorked}` : `✕ ${strings.statusOff}`;
              return (
                <div
                  key={log.dateKey}
                  className="rounded-[14px] px-3.5 py-3 shadow-xs"
                  style={{ backgroundColor: 'var(--color-surface)' }}
                >
                  <p className="text-sm font-bold tabular-nums" style={{ color: tint }}>
                    {log.dateKey} · {label}
                  </p>
                  <p
                    className="mt-0.5 text-[11px] tabular-nums"
                    style={{ color: 'var(--color-on-surface-muted)' }}
                  >
                    {formatTimestamp(log.recordedAtMillis)}
                  </p>
                  {log.note.trim() && (
                    <p className="mt-1 text-xs" style={{ color: 'var(--color-on-surface)' }}>
                      {log.note}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

interface MetricTileProps {
  icon: React.ReactNode;
  label: string;
  value: string;
}

const MetricTile: React.FC<MetricTileProps> = ({ icon, label, value }) => (
  <div
    className="rounded-[18px] p-3.5 shadow-xs"
    style={{ backgroundColor: 'var(--color-surface)' }}
  >
    <div>{icon}</div>
    <div className="mt-2 truncate font-display text-lg font-bold tabular-nums">{value}</div>
    <div className="mt-0.5 text-[11px] font-medium" style={{ color: 'var(--color-on-surface-muted)' }}>
      {label}
    </div>
  </div>
);
