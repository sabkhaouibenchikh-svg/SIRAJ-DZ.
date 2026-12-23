import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Cloud,
  CloudOff,
  Globe,
  History,
  Mail,
  Pencil,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { DayStatus, WorkDayRecord } from '../types';
import { SirajStore } from '../hooks/useSirajStore';
import {
  PRESET_WAGES_DZD,
  formatDateKey,
  formatDzd,
  formatMonthTitle,
  formatTimestamp,
  getDaysInMonth,
  getFirstDayOffset,
} from '../lib/wageCalculator';
import { DailyWageDialog } from '../components/DailyWageDialog';
import { DayEditorSheet } from '../components/DayEditorSheet';

interface CalendarHomeScreenProps {
  store: SirajStore;
}

export const CalendarHomeScreen: React.FC<CalendarHomeScreenProps> = ({ store }) => {
  const {
    selectedMonth: ym,
    monthDays,
    monthSummary: summary,
    allTimeSummary,
    lastAction,
    strings,
    isArabic,
    selectPreviousMonth,
    selectNextMonth,
    onDayTapped,
    setDayDetails,
    updateDailyWage,
    toggleLanguage,
    shareEmail,
    user,
    syncStatus,
    signInWithGoogle,
    syncNow,
  } = store;

  const [showWageDialog, setShowWageDialog] = useState(false);
  const [editingDayNumber, setEditingDayNumber] = useState<number | null>(null);

  const monthTitle = formatMonthTitle(ym.year, ym.monthZeroBased, isArabic);

  const today = useMemo(() => {
    const d = new Date();
    return {
      year: d.getFullYear(),
      month: d.getMonth(),
      day: d.getDate(),
      formatted: formatDateKey(d.getFullYear(), d.getMonth(), d.getDate()),
    };
  }, []);

  const isViewingCurrentMonth = ym.year === today.year && ym.monthZeroBased === today.month;
  const daysInMonth = useMemo(() => getDaysInMonth(ym.year, ym.monthZeroBased), [ym]);
  const firstDayOffset = useMemo(() => getFirstDayOffset(ym.year, ym.monthZeroBased), [ym]);

  const recordsByDay = useMemo(() => {
    const map = new Map<number, WorkDayRecord>();
    for (const r of monthDays) map.set(r.dayOfMonth, r);
    return map;
  }, [monthDays]);

  const totalCells = firstDayOffset + daysInMonth;
  const rows = Math.ceil(totalCells / 7);

  const lastStatusColor =
    lastAction.status === DayStatus.WORKED
      ? '#138A58'
      : lastAction.status === DayStatus.OFF
        ? 'var(--color-status-absent)'
        : 'var(--color-on-surface-muted)';

  const lastStatusBg =
    lastAction.status === DayStatus.WORKED
      ? 'rgba(19, 138, 88, 0.12)'
      : lastAction.status === DayStatus.OFF
        ? 'rgba(201, 59, 59, 0.12)'
        : 'var(--color-surface-variant)';

  const lastStatusText =
    lastAction.status === DayStatus.WORKED
      ? `✓ ${strings.statusWorked}`
      : lastAction.status === DayStatus.OFF
        ? `✕ ${strings.statusOff}`
        : strings.statusUnmarked;

  return (
    <div className="mx-auto flex w-full max-w-[780px] flex-col gap-3.5 px-4 py-3 pb-8">
      {/* Branded Header */}
      <header className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1
              className="font-display text-2xl font-bold leading-tight whitespace-nowrap"
              style={{ color: 'var(--color-primary)' }}
            >
              {strings.appName}
            </h1>
            <span
              className="inline-flex items-center gap-1 text-[11px] font-semibold whitespace-nowrap"
              style={{ color: 'var(--color-on-surface-muted)' }}
            >
              <span aria-hidden="true">·</span>
              <ShieldCheck className="h-3.5 w-3.5" style={{ color: 'var(--color-primary)' }} />
              {strings.offlineBadge}
            </span>
          </div>
          <p className="text-xs tabular-nums" style={{ color: 'var(--color-on-surface-muted)' }}>
            {strings.todayBadge}: {today.formatted}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => void (user ? syncNow() : signInWithGoogle())}
            title={user ? `${user.displayName} — ${strings.syncNow}` : strings.signInWithGoogle}
            aria-label={user ? strings.syncNow : strings.signInWithGoogle}
            className="flex h-11 w-11 items-center justify-center rounded-full overflow-hidden transition-opacity hover:opacity-85 active:scale-[0.97]"
            style={{
              backgroundColor: user
                ? 'var(--color-primary-container)'
                : 'var(--color-surface-variant)',
              color:
                syncStatus === 'error'
                  ? 'var(--color-error)'
                  : user
                    ? 'var(--color-primary)'
                    : 'var(--color-on-surface)',
            }}
          >
            {syncStatus === 'syncing' ? (
              <RefreshCw className="h-5 w-5 animate-spin" />
            ) : user?.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            ) : user ? (
              <Cloud className="h-5 w-5" />
            ) : (
              <CloudOff className="h-5 w-5" />
            )}
          </button>
          <button
            type="button"
            onClick={shareEmail}
            title={strings.shareEmailTitle}
            aria-label={strings.shareEmailTitle}
            className="flex h-11 w-11 items-center justify-center rounded-full transition-opacity hover:opacity-85 active:scale-[0.97]"
            style={{
              backgroundColor: 'var(--color-surface-variant)',
              color: 'var(--color-on-surface)',
            }}
          >
            <Mail className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={toggleLanguage}
            className="flex h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-bold transition-opacity hover:opacity-85 active:scale-[0.97] whitespace-nowrap"
            style={{
              backgroundColor: 'var(--color-secondary-container)',
              color: 'var(--color-on-secondary-container)',
            }}
          >
            <Globe className="h-4 w-4 shrink-0" />
            <span>{strings.switchLangLabel}</span>
          </button>
        </div>
      </header>

      {/* Monthly Wage Hero Card */}
      <section className="hero-gradient rounded-3xl p-5 text-white shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-display text-base font-semibold text-white/90">
            {strings.monthlyTotalTitle}
          </span>
          <button
            type="button"
            onClick={() => setShowWageDialog(true)}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-white/18 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/25 whitespace-nowrap"
          >
            <Pencil className="h-3.5 w-3.5 shrink-0 text-[#FFE5B4]" />
            <span className="truncate tabular-nums">
              {summary.dailyWageDzd > 0
                ? `${strings.dailyWageTitle}: ${formatDzd(summary.dailyWageDzd, isArabic)}`
                : strings.setWagePrompt}
            </span>
          </button>
        </div>

        <div className="mt-2.5 font-display text-4xl font-bold leading-tight tabular-nums sm:text-[42px]">
          {formatDzd(summary.totalWageDzd, isArabic)}
        </div>

        <p className="mt-1.5 text-sm font-medium text-[#FFE5B4] tabular-nums">
          {strings.formulaLabel(summary.workedDays, summary.dailyWageDzd, summary.totalWageDzd)}
        </p>

        {/* Quick Daily Wage Presets */}
        <div className="mt-3.5 flex flex-wrap gap-2">
          {PRESET_WAGES_DZD.map((preset) => {
            const selected = summary.dailyWageDzd === preset;
            return (
              <button
                key={preset}
                type="button"
                onClick={() => updateDailyWage(preset)}
                className="min-h-[36px] rounded-[10px] px-3 py-1.5 text-xs text-white tabular-nums transition-colors whitespace-nowrap"
                style={{
                  backgroundColor: selected ? '#C88A2E' : 'rgba(255, 255, 255, 0.14)',
                  fontWeight: selected ? 700 : 500,
                }}
              >
                {formatDzd(preset, isArabic)}
              </button>
            );
          })}
        </div>
      </section>

      {/* Interactive Monthly Calendar */}
      <section
        className="rounded-[22px] p-3.5 shadow-xs"
        style={{ backgroundColor: 'var(--color-surface)' }}
      >
        {/* Month Nav Row */}
        <div className="mb-2 flex items-center justify-between">
          <button
            type="button"
            onClick={selectPreviousMonth}
            aria-label={strings.previousMonth}
            title={strings.previousMonth}
            className="flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:opacity-75"
            style={{ color: 'var(--color-primary)' }}
          >
            {isArabic ? <ChevronRight className="h-6 w-6" /> : <ChevronLeft className="h-6 w-6" />}
          </button>

          <div className="text-center">
            <h2 className="font-display text-lg font-bold leading-snug">{monthTitle}</h2>
            {isViewingCurrentMonth && (
              <p
                className="text-[11px] font-bold tabular-nums"
                style={{ color: 'var(--color-secondary)' }}
              >
                {strings.todayBadge}: {today.day}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={selectNextMonth}
            aria-label={strings.nextMonth}
            title={strings.nextMonth}
            className="flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:opacity-75"
            style={{ color: 'var(--color-primary)' }}
          >
            {isArabic ? <ChevronLeft className="h-6 w-6" /> : <ChevronRight className="h-6 w-6" />}
          </button>
        </div>

        {/* Weekday Headers (Fri=5 & Sat=6 highlighted for Algeria) */}
        <div className="mb-1.5 grid grid-cols-7 gap-1.5">
          {strings.weekDayHeaders.map((header, idx) => {
            const isDzWeekend = idx === 5 || idx === 6;
            return (
              <div
                key={header}
                className="py-1 text-center text-xs font-bold"
                style={{
                  color: isDzWeekend
                    ? 'var(--color-secondary)'
                    : 'var(--color-on-surface-muted)',
                }}
              >
                {header}
              </div>
            );
          })}
        </div>

        {/* 7-Column Calendar Grid */}
        <div className="flex flex-col gap-1.5">
          {Array.from({ length: rows }, (_, rowIndex) => (
            <div key={rowIndex} className="grid grid-cols-7 gap-1.5">
              {Array.from({ length: 7 }, (_, colIndex) => {
                const cellIndex = rowIndex * 7 + colIndex;
                const dayNum = cellIndex - firstDayOffset + 1;
                if (dayNum < 1 || dayNum > daysInMonth) {
                  return <div key={colIndex} aria-hidden="true" />;
                }
                const record = recordsByDay.get(dayNum);
                const isToday = isViewingCurrentMonth && dayNum === today.day;
                const isDzWeekend = colIndex === 5 || colIndex === 6;
                return (
                  <DayTile
                    key={dayNum}
                    dayNumber={dayNum}
                    record={record}
                    isToday={isToday}
                    isWeekend={isDzWeekend}
                    onTap={() => onDayTapped(dayNum)}
                    onLongPress={() => setEditingDayNumber(dayNum)}
                  />
                );
              })}
            </div>
          ))}
        </div>

        {/* Legend */}
        <div
          className="mt-3 rounded-xl px-3 py-2 text-center text-[11px] leading-relaxed"
          style={{ backgroundColor: 'var(--color-surface-variant)' }}
        >
          <p className="font-medium" style={{ color: 'var(--color-on-surface)' }}>
            {strings.tapInstruction}
          </p>
          <p style={{ color: 'var(--color-on-surface-muted)' }}>{strings.longPressInstruction}</p>
        </div>
      </section>

      {/* Live Timestamp Confirmation Bar */}
      {lastAction.timestampMillis > 0 && lastAction.dateKey && (
        <div
          className="flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5"
          style={{ backgroundColor: lastStatusBg }}
        >
          <Clock className="h-[18px] w-[18px] shrink-0" style={{ color: lastStatusColor }} />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold tabular-nums" style={{ color: lastStatusColor }}>
              {strings.lastRecordedLabel}: {lastAction.dateKey} ({lastStatusText})
            </p>
            <p
              className="text-[11px] tabular-nums"
              style={{ color: 'var(--color-on-surface-muted)' }}
            >
              {formatTimestamp(lastAction.timestampMillis)}
            </p>
          </div>
        </div>
      )}

      {/* Worked / Off Stat Cards */}
      <div className="grid grid-cols-2 gap-2.5">
        <div
          className="rounded-[18px] p-3.5 text-center shadow-xs"
          style={{ backgroundColor: 'var(--color-surface)' }}
        >
          <div className="font-display text-2xl font-bold tabular-nums" style={{ color: '#138A58' }}>
            {summary.workedDays}
          </div>
          <div className="mt-0.5 text-xs font-medium" style={{ color: 'var(--color-on-surface-muted)' }}>
            {strings.workedDaysLabel}
          </div>
        </div>

        <div
          className="rounded-[18px] p-3.5 text-center shadow-xs"
          style={{ backgroundColor: 'var(--color-surface)' }}
        >
          <div
            className="font-display text-2xl font-bold tabular-nums"
            style={{ color: 'var(--color-status-absent)' }}
          >
            {summary.offDays}
          </div>
          <div className="mt-0.5 text-xs font-medium" style={{ color: 'var(--color-on-surface-muted)' }}>
            {strings.offDaysLabel}
          </div>
        </div>
      </div>

      {/* All-Time Summary Strip */}
      <div
        className="flex items-center justify-between gap-3 rounded-[18px] p-4"
        style={{
          backgroundColor: 'var(--color-secondary-container)',
          color: 'var(--color-on-secondary-container)',
        }}
      >
        <div className="flex min-w-0 items-center gap-3">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
            style={{ backgroundColor: 'rgba(200, 138, 46, 0.22)' }}
          >
            <History className="h-[22px] w-[22px]" style={{ color: 'var(--color-secondary)' }} />
          </div>
          <div className="min-w-0">
            <p className="font-display text-sm font-semibold leading-snug">
              {strings.allTimeWorkedDaysLabel}
            </p>
            <p className="text-[11px] tabular-nums opacity-80">
              {strings.allTimeEarningsLabel}: {formatDzd(allTimeSummary.totalEarningsDzd, isArabic)}
            </p>
          </div>
        </div>
        <span className="font-display text-2xl font-bold tabular-nums shrink-0">
          {allTimeSummary.totalWorkedDays}
        </span>
      </div>

      {showWageDialog && (
        <DailyWageDialog
          currentWageDzd={summary.dailyWageDzd}
          monthTitle={monthTitle}
          strings={strings}
          onDismiss={() => setShowWageDialog(false)}
          onConfirm={(wage) => {
            updateDailyWage(wage);
            setShowWageDialog(false);
          }}
        />
      )}

      {editingDayNumber !== null && (
        <DayEditorSheet
          dateKey={formatDateKey(ym.year, ym.monthZeroBased, editingDayNumber)}
          existingRecord={recordsByDay.get(editingDayNumber)}
          strings={strings}
          onDismiss={() => setEditingDayNumber(null)}
          onSave={(status, note) => {
            setDayDetails(editingDayNumber, status, note);
            setEditingDayNumber(null);
          }}
        />
      )}
    </div>
  );
};

interface DayTileProps {
  dayNumber: number;
  record: WorkDayRecord | undefined;
  isToday: boolean;
  isWeekend: boolean;
  onTap: () => void;
  onLongPress: () => void;
}

const DayTile: React.FC<DayTileProps> = ({
  dayNumber,
  record,
  isToday,
  isWeekend,
  onTap,
  onLongPress,
}) => {
  const status = record?.status;
  const pressTimerRef = useRef<number | null>(null);
  const longPressedRef = useRef(false);

  const clearTimer = () => {
    if (pressTimerRef.current !== null) {
      window.clearTimeout(pressTimerRef.current);
      pressTimerRef.current = null;
    }
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    longPressedRef.current = false;
    clearTimer();
    pressTimerRef.current = window.setTimeout(() => {
      longPressedRef.current = true;
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(15);
      }
      onLongPress();
    }, 450);
  };

  const handleClick = () => {
    if (longPressedRef.current) {
      longPressedRef.current = false;
      return;
    }
    onTap();
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    clearTimer();
    onLongPress();
  };

  const bgColor =
    status === DayStatus.WORKED
      ? '#138A58'
      : status === DayStatus.OFF
        ? 'rgba(201, 59, 59, 0.16)'
        : isWeekend
          ? 'rgba(200, 138, 46, 0.10)'
          : 'var(--color-surface-variant)';

  const textColor =
    status === DayStatus.WORKED
      ? '#FFFFFF'
      : status === DayStatus.OFF
        ? 'var(--color-status-absent)'
        : 'var(--color-on-surface)';

  const borderColor = isToday
    ? 'var(--color-secondary)'
    : status === DayStatus.OFF
      ? 'rgba(201, 59, 59, 0.5)'
      : 'transparent';

  const borderWidth = isToday ? '2px' : status === DayStatus.OFF ? '1.5px' : '0px';

  return (
    <button
      type="button"
      onPointerDown={handlePointerDown}
      onPointerUp={clearTimer}
      onPointerLeave={clearTimer}
      onPointerCancel={clearTimer}
      onClick={handleClick}
      onContextMenu={handleContextMenu}
      aria-label={String(dayNumber)}
      title={record?.note ? record.note : undefined}
      className="relative flex aspect-[0.95] min-h-[44px] w-full flex-col items-center justify-center rounded-[13px] select-none transition-transform duration-150 active:scale-[0.94]"
      style={{
        backgroundColor: bgColor,
        color: textColor,
        borderColor,
        borderWidth,
        borderStyle: 'solid',
      }}
    >
      <span
        className="text-sm leading-none tabular-nums"
        style={{ fontWeight: isToday || status ? 700 : 500 }}
      >
        {dayNumber}
      </span>
      <span className="mt-1 flex h-3.5 items-center justify-center">
        {status === DayStatus.WORKED ? (
          <Check className="h-3.5 w-3.5 stroke-[2.8]" aria-hidden="true" />
        ) : status === DayStatus.OFF ? (
          <X className="h-3.5 w-3.5 stroke-[2.8]" aria-hidden="true" />
        ) : isToday ? (
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: 'var(--color-secondary)' }}
            aria-hidden="true"
          />
        ) : null}
      </span>
      {record?.note && record.note.trim().length > 0 && (
        <span
          className="absolute top-1 end-1 h-1.5 w-1.5 rounded-full"
          style={{
            backgroundColor: status === DayStatus.WORKED ? '#FFE5B4' : 'var(--color-secondary)',
          }}
          aria-hidden="true"
        />
      )}
    </button>
  );
};
