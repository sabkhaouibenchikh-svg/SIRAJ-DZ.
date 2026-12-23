import {
  AllTimeSummary,
  DayStatus,
  MonthRecord,
  MonthSummary,
  SelectedYearMonth,
  WorkDayRecord,
  resolveDayStatus,
} from '../types';

export const PRESET_WAGES_DZD = [1000, 1500, 2000] as const;

const ARABIC_MONTHS = [
  'جانفي',
  'فيفري',
  'مارس',
  'أفريل',
  'ماي',
  'جوان',
  'جويلية',
  'أوت',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
] as const;

const ENGLISH_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export function currentYearMonth(): SelectedYearMonth {
  const now = new Date();
  return { year: now.getFullYear(), monthZeroBased: now.getMonth() };
}

export function previousYearMonth(ym: SelectedYearMonth): SelectedYearMonth {
  return ym.monthZeroBased === 0
    ? { year: ym.year - 1, monthZeroBased: 11 }
    : { year: ym.year, monthZeroBased: ym.monthZeroBased - 1 };
}

export function nextYearMonth(ym: SelectedYearMonth): SelectedYearMonth {
  return ym.monthZeroBased === 11
    ? { year: ym.year + 1, monthZeroBased: 0 }
    : { year: ym.year, monthZeroBased: ym.monthZeroBased + 1 };
}

/**
 * Exact formula: Total Wage = Number of Worked Days × Daily Wage (DZD).
 */
export function calculateTotalWage(workedDays: number, dailyWageDzd: number): number {
  const safeDays = Math.max(0, Math.floor(workedDays));
  const safeWage = Math.max(0, Math.floor(dailyWageDzd));
  return safeDays * safeWage;
}

export function calculateMonthSummary(
  monthKey: string,
  year: number,
  monthZeroBased: number,
  dailyWageDzd: number,
  days: WorkDayRecord[]
): MonthSummary {
  const workedDays = days.filter((d) => resolveDayStatus(d.status) === DayStatus.WORKED).length;
  const offDays = days.filter((d) => resolveDayStatus(d.status) === DayStatus.OFF).length;
  const safeWage = Math.max(0, Math.floor(dailyWageDzd));
  return {
    monthKey,
    year,
    monthZeroBased,
    dailyWageDzd: safeWage,
    workedDays,
    offDays,
    totalWageDzd: calculateTotalWage(workedDays, safeWage),
  };
}

export function calculateAllTimeSummary(
  months: MonthRecord[],
  allDays: WorkDayRecord[]
): AllTimeSummary {
  const daysByMonth = new Map<string, WorkDayRecord[]>();
  for (const day of allDays) {
    const existing = daysByMonth.get(day.monthKey);
    if (existing) {
      existing.push(day);
    } else {
      daysByMonth.set(day.monthKey, [day]);
    }
  }

  const monthMap = new Map<string, MonthRecord>();
  for (const m of months) {
    monthMap.set(m.monthKey, m);
  }

  const keysSet = new Set<string>([...months.map((m) => m.monthKey), ...daysByMonth.keys()]);
  const allMonthKeys = Array.from(keysSet).sort((a, b) => b.localeCompare(a));

  const monthlySummaries: MonthSummary[] = [];
  for (const key of allMonthKeys) {
    const parsed = parseMonthKey(key);
    if (!parsed) continue;
    const record = monthMap.get(key);
    const days = daysByMonth.get(key) ?? [];
    const wage = record?.dailyWageDzd ?? 0;
    monthlySummaries.push(
      calculateMonthSummary(
        key,
        record?.year ?? parsed.year,
        record?.monthZeroBased ?? parsed.monthZeroBased,
        wage,
        days
      )
    );
  }

  const totalWorkedDays = allDays.filter((d) => resolveDayStatus(d.status) === DayStatus.WORKED).length;
  const totalOffDays = allDays.filter((d) => resolveDayStatus(d.status) === DayStatus.OFF).length;
  const totalEarningsDzd = monthlySummaries.reduce((sum, s) => sum + s.totalWageDzd, 0);

  return {
    totalWorkedDays,
    totalOffDays,
    totalEarningsDzd,
    totalMonthsCount: monthlySummaries.length,
    monthlySummaries,
  };
}

export function formatMonthKey(year: number, monthZeroBased: number): string {
  const y = String(year).padStart(4, '0');
  const m = String(monthZeroBased + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function formatDateKey(year: number, monthZeroBased: number, dayOfMonth: number): string {
  const d = String(dayOfMonth).padStart(2, '0');
  return `${formatMonthKey(year, monthZeroBased)}-${d}`;
}

export function parseMonthKey(monthKey: string): SelectedYearMonth | null {
  const parts = monthKey.split('-');
  if (parts.length !== 2) return null;
  const year = Number.parseInt(parts[0], 10);
  const monthOneBased = Number.parseInt(parts[1], 10);
  if (!Number.isFinite(year) || !Number.isFinite(monthOneBased)) return null;
  if (monthOneBased < 1 || monthOneBased > 12) return null;
  return { year, monthZeroBased: monthOneBased - 1 };
}

export function formatMonthTitle(year: number, monthZeroBased: number, isArabic: boolean): string {
  const list = isArabic ? ARABIC_MONTHS : ENGLISH_MONTHS;
  const name = list[monthZeroBased] ?? '';
  return `${name} ${year}`;
}

export function formatMonthShortName(monthZeroBased: number, isArabic: boolean): string {
  const list = isArabic ? ARABIC_MONTHS : ENGLISH_MONTHS;
  return list[monthZeroBased] ?? '';
}

const usIntegerFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 0,
});

export function formatPlainNumber(amount: number): string {
  return usIntegerFormatter.format(Math.floor(amount));
}

export function formatDzd(amount: number, isArabic: boolean): string {
  const numberStr = formatPlainNumber(amount);
  return isArabic ? `${numberStr} دج` : `${numberStr} DZD`;
}

export function formatTimestamp(millis: number): string {
  if (!millis || millis <= 0) return '—';
  const date = new Date(millis);
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} • ${hh}:${min}:${ss}`;
}

export function getDaysInMonth(year: number, monthZeroBased: number): number {
  return new Date(year, monthZeroBased + 1, 0).getDate();
}

/**
 * Returns 0 for Sunday through 6 for Saturday (matches Java Calendar.SUNDAY=0..SATURDAY=6).
 */
export function getFirstDayOffset(year: number, monthZeroBased: number): number {
  return new Date(year, monthZeroBased, 1).getDay();
}
