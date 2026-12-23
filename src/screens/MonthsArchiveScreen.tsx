import React, { useState } from 'react';
import { CalendarDays, Plus } from 'lucide-react';
import { SirajStore } from '../hooks/useSirajStore';
import {
  formatDzd,
  formatMonthKey,
  formatMonthTitle,
  nextYearMonth,
} from '../lib/wageCalculator';
import { CreateMonthDialog } from '../components/CreateMonthDialog';

interface MonthsArchiveScreenProps {
  store: SirajStore;
  onMonthOpened: () => void;
}

export const MonthsArchiveScreen: React.FC<MonthsArchiveScreenProps> = ({
  store,
  onMonthOpened,
}) => {
  const {
    selectedMonth,
    allTimeSummary,
    monthSummary,
    settings,
    strings,
    isArabic,
    openMonth,
    createNewMonth,
  } = store;

  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const selectedKey = formatMonthKey(selectedMonth.year, selectedMonth.monthZeroBased);
  const summaries = allTimeSummary.monthlySummaries;
  const nextMonth = nextYearMonth(selectedMonth);

  return (
    <div className="relative mx-auto flex w-full max-w-[780px] flex-col gap-3 px-4 py-4 pb-24">
      <header className="flex items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold leading-tight">
          {strings.monthsArchiveTitle}
        </h1>
        <button
          type="button"
          onClick={() => setShowCreateDialog(true)}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-2xl px-4 py-2 text-sm font-bold shadow-sm transition-transform active:scale-[0.98] whitespace-nowrap"
          style={{
            backgroundColor: 'var(--color-primary)',
            color: 'var(--color-on-primary)',
          }}
        >
          <Plus className="h-5 w-5 shrink-0" />
          <span>{strings.createNewMonth}</span>
        </button>
      </header>

      {/* All-Time Overview Strip */}
      <section
        className="grid grid-cols-3 gap-2 rounded-[18px] p-4 text-center"
        style={{
          backgroundColor: 'var(--color-primary-container)',
          color: 'var(--color-on-primary-container)',
        }}
      >
        <div>
          <div className="font-display text-base font-bold tabular-nums">
            {allTimeSummary.totalMonthsCount}
          </div>
          <div className="mt-0.5 text-[11px] opacity-80">{strings.totalMonthsLabel}</div>
        </div>
        <div>
          <div className="font-display text-base font-bold tabular-nums">
            {allTimeSummary.totalWorkedDays}
          </div>
          <div className="mt-0.5 text-[11px] opacity-80">{strings.allTimeWorkedDaysLabel}</div>
        </div>
        <div>
          <div className="font-display text-base font-bold tabular-nums">
            {formatDzd(allTimeSummary.totalEarningsDzd, isArabic)}
          </div>
          <div className="mt-0.5 text-[11px] opacity-80">{strings.allTimeEarningsLabel}</div>
        </div>
      </section>

      {summaries.length === 0 ? (
        <div
          className="flex flex-col items-center rounded-[20px] p-7 text-center shadow-xs"
          style={{ backgroundColor: 'var(--color-surface)' }}
        >
          <CalendarDays
            className="mb-2.5 h-12 w-12 opacity-65"
            style={{ color: 'var(--color-primary)' }}
          />
          <h2 className="font-display text-base font-semibold">{strings.monthsEmptyTitle}</h2>
          <p className="mt-1 text-sm" style={{ color: 'var(--color-on-surface-muted)' }}>
            {strings.monthsEmptySubtitle}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {summaries.map((summary) => {
            const isCurrent = summary.monthKey === selectedKey;
            const title = formatMonthTitle(summary.year, summary.monthZeroBased, isArabic);
            return (
              <button
                key={summary.monthKey}
                type="button"
                onClick={() => {
                  openMonth(summary.year, summary.monthZeroBased);
                  onMonthOpened();
                }}
                className="w-full rounded-[18px] p-4 text-start shadow-xs transition-transform active:scale-[0.99]"
                style={{
                  backgroundColor: isCurrent
                    ? 'var(--color-primary-container)'
                    : 'var(--color-surface)',
                  color: isCurrent
                    ? 'var(--color-on-primary-container)'
                    : 'var(--color-on-surface)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="truncate font-display text-lg font-bold">{title}</span>
                    {isCurrent && (
                      <span
                        className="text-xs font-bold whitespace-nowrap"
                        style={{ color: 'var(--color-primary)' }}
                      >
                        · {strings.currentMonthChip}
                      </span>
                    )}
                  </div>
                  <span
                    className="font-display text-lg font-bold tabular-nums shrink-0"
                    style={{ color: 'var(--color-primary)' }}
                  >
                    {formatDzd(summary.totalWageDzd, isArabic)}
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs font-semibold tabular-nums">
                  <span style={{ color: '#138A58' }}>✓ {summary.workedDays}</span>
                  <span aria-hidden="true" style={{ color: 'var(--color-outline)' }}>
                    ·
                  </span>
                  <span style={{ color: 'var(--color-status-absent)' }}>✕ {summary.offDays}</span>
                  <span aria-hidden="true" style={{ color: 'var(--color-outline)' }}>
                    ·
                  </span>
                  <span style={{ color: 'var(--color-secondary)' }}>
                    {formatDzd(summary.dailyWageDzd, isArabic)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {showCreateDialog && (
        <CreateMonthDialog
          defaultYear={nextMonth.year}
          defaultMonthZeroBased={nextMonth.monthZeroBased}
          defaultDailyWageDzd={
            monthSummary.dailyWageDzd > 0 ? monthSummary.dailyWageDzd : settings.lastDailyWageDzd
          }
          strings={strings}
          onDismiss={() => setShowCreateDialog(false)}
          onConfirm={(y, m, wage) => {
            createNewMonth(y, m, wage);
            setShowCreateDialog(false);
            onMonthOpened();
          }}
        />
      )}
    </div>
  );
};
