import {
  AllTimeSummary,
  BackupPayload,
  DayStatus,
  MonthRecord,
  MonthSummary,
  WorkDayRecord,
  resolveDayStatus,
} from '../types';
import {
  formatDzd,
  formatMonthTitle,
  formatPlainNumber,
  formatTimestamp,
} from './wageCalculator';

export function encodeToJson(payload: BackupPayload): string {
  return JSON.stringify(
    {
      app: payload.app,
      version: payload.version,
      exportedAtMillis: payload.exportedAtMillis,
      languageCode: payload.languageCode,
      lastDailyWageDzd: payload.lastDailyWageDzd,
      months: payload.months.map((m) => ({
        monthKey: m.monthKey,
        year: m.year,
        monthZeroBased: m.monthZeroBased,
        dailyWageDzd: m.dailyWageDzd,
        createdAtMillis: m.createdAtMillis,
        updatedAtMillis: m.updatedAtMillis,
      })),
      workDays: payload.workDays.map((d) => ({
        dateKey: d.dateKey,
        monthKey: d.monthKey,
        dayOfMonth: d.dayOfMonth,
        status: d.status,
        recordedAtMillis: d.recordedAtMillis,
        note: d.note,
      })),
    },
    null,
    2
  );
}

export function decodeFromJson(jsonString: string): { ok: true; payload: BackupPayload } | { ok: false } {
  try {
    const root: unknown = JSON.parse(jsonString);
    if (!root || typeof root !== 'object' || Array.isArray(root)) {
      return { ok: false };
    }
    const obj = root as Record<string, unknown>;
    const now = Date.now();
    const version = typeof obj.version === 'number' ? obj.version : 1;
    const app = typeof obj.app === 'string' ? obj.app : 'SIRAJ DZ';
    const exportedAtMillis = typeof obj.exportedAtMillis === 'number' ? obj.exportedAtMillis : now;
    const languageCode: 'ar' | 'en' = obj.languageCode === 'en' ? 'en' : 'ar';
    const rawLastWage = typeof obj.lastDailyWageDzd === 'number' ? obj.lastDailyWageDzd : 0;
    const lastDailyWageDzd = Math.max(0, Math.floor(rawLastWage));

    const months: MonthRecord[] = [];
    if (Array.isArray(obj.months)) {
      for (const item of obj.months) {
        if (!item || typeof item !== 'object') return { ok: false };
        const m = item as Record<string, unknown>;
        if (typeof m.monthKey !== 'string' || typeof m.year !== 'number' || typeof m.monthZeroBased !== 'number') {
          return { ok: false };
        }
        months.push({
          monthKey: m.monthKey,
          year: Math.floor(m.year),
          monthZeroBased: Math.floor(m.monthZeroBased),
          dailyWageDzd: Math.max(0, Math.floor(typeof m.dailyWageDzd === 'number' ? m.dailyWageDzd : 0)),
          createdAtMillis: typeof m.createdAtMillis === 'number' ? m.createdAtMillis : now,
          updatedAtMillis: typeof m.updatedAtMillis === 'number' ? m.updatedAtMillis : now,
        });
      }
    }

    const workDays: WorkDayRecord[] = [];
    if (Array.isArray(obj.workDays)) {
      for (const item of obj.workDays) {
        if (!item || typeof item !== 'object') return { ok: false };
        const d = item as Record<string, unknown>;
        if (
          typeof d.dateKey !== 'string' ||
          typeof d.monthKey !== 'string' ||
          typeof d.dayOfMonth !== 'number'
        ) {
          return { ok: false };
        }
        const status = resolveDayStatus(typeof d.status === 'string' ? d.status : DayStatus.WORKED);
        workDays.push({
          dateKey: d.dateKey,
          monthKey: d.monthKey,
          dayOfMonth: Math.floor(d.dayOfMonth),
          status,
          recordedAtMillis: typeof d.recordedAtMillis === 'number' ? d.recordedAtMillis : now,
          note: typeof d.note === 'string' ? d.note.slice(0, 200) : '',
        });
      }
    }

    return {
      ok: true,
      payload: {
        version,
        app,
        exportedAtMillis,
        languageCode,
        lastDailyWageDzd,
        months,
        workDays,
      },
    };
  } catch {
    return { ok: false };
  }
}

export function buildCsvReport(
  months: MonthRecord[],
  workDays: WorkDayRecord[],
  isArabic: boolean
): string {
  const lines: string[] = [];
  if (isArabic) {
    lines.push('الشهر,اليوم,التاريخ,الحالة,الأجر اليومي (دج),وقت التسجيل,ملاحظة');
  } else {
    lines.push('Month,Day,Date,Status,Daily Wage (DZD),Recorded At,Note');
  }

  const wageByMonth = new Map<string, number>();
  for (const m of months) {
    wageByMonth.set(m.monthKey, m.dailyWageDzd);
  }

  const sorted = [...workDays].sort((a, b) => a.dateKey.localeCompare(b.dateKey));
  for (const day of sorted) {
    const wage = wageByMonth.get(day.monthKey) ?? 0;
    const statusLabel =
      resolveDayStatus(day.status) === DayStatus.WORKED
        ? isArabic
          ? 'عمل'
          : 'WORKED'
        : isArabic
          ? 'عطلة/عدم عمل'
          : 'OFF';
    const safeNote = day.note.replace(/"/g, '""');
    const timestamp = formatTimestamp(day.recordedAtMillis);
    lines.push(`${day.monthKey},${day.dayOfMonth},${day.dateKey},${statusLabel},${wage},"${timestamp}","${safeNote}"`);
  }

  return lines.join('\n') + '\n';
}

export function buildEmailSubject(summary: MonthSummary, isArabic: boolean): string {
  const monthTitle = formatMonthTitle(summary.year, summary.monthZeroBased, isArabic);
  return isArabic
    ? `تقرير العمل والأجر - ${monthTitle} | SIRAJ DZ`
    : `Work & Wage Report - ${monthTitle} | SIRAJ DZ`;
}

export function buildShareReportText(
  monthSummary: MonthSummary,
  monthDays: WorkDayRecord[],
  allTimeSummary: AllTimeSummary,
  isArabic: boolean
): string {
  const monthTitle = formatMonthTitle(monthSummary.year, monthSummary.monthZeroBased, isArabic);
  const lines: string[] = [];
  const sortedDays = [...monthDays].sort((a, b) => a.dayOfMonth - b.dayOfMonth);

  if (isArabic) {
    lines.push('SIRAJ DZ – تقرير أيام العمل والأجر (DZD)');
    lines.push('━━━━━━━━━━━━━━━━━━━━');
    lines.push(`الشهر: ${monthTitle}`);
    lines.push(`الأجر اليومي: ${formatDzd(monthSummary.dailyWageDzd, true)}`);
    lines.push(`عدد أيام العمل (✓): ${monthSummary.workedDays}`);
    lines.push(`عدد أيام عدم العمل (✕): ${monthSummary.offDays}`);
    lines.push(`إجمالي أجر الشهر: ${formatDzd(monthSummary.totalWageDzd, true)}`);
    lines.push(
      `(${monthSummary.workedDays} × ${formatPlainNumber(monthSummary.dailyWageDzd)} = ${formatPlainNumber(monthSummary.totalWageDzd)} دج)`
    );
    lines.push('');
    lines.push(`إجمالي أيام العمل منذ البداية: ${allTimeSummary.totalWorkedDays} يوم`);
    lines.push(`إجمالي الأجور المسجلة: ${formatDzd(allTimeSummary.totalEarningsDzd, true)}`);
    if (sortedDays.length > 0) {
      lines.push('');
      lines.push('تفاصيل الأيام:');
      for (const day of sortedDays) {
        const symbol = resolveDayStatus(day.status) === DayStatus.WORKED ? '✓ عمل' : '✕ عدم عمل';
        const time = formatTimestamp(day.recordedAtMillis);
        const noteSuffix = day.note.trim() ? ` - ${day.note}` : '';
        lines.push(`${day.dateKey} : ${symbol} (${time})${noteSuffix}`);
      }
    }
  } else {
    lines.push('SIRAJ DZ – Work Days & Wage Report (DZD)');
    lines.push('━━━━━━━━━━━━━━━━━━━━');
    lines.push(`Month: ${monthTitle}`);
    lines.push(`Daily Wage: ${formatDzd(monthSummary.dailyWageDzd, false)}`);
    lines.push(`Worked Days (✓): ${monthSummary.workedDays}`);
    lines.push(`Non-Work Days (✕): ${monthSummary.offDays}`);
    lines.push(`Total Monthly Wage: ${formatDzd(monthSummary.totalWageDzd, false)}`);
    lines.push(
      `(${monthSummary.workedDays} × ${formatPlainNumber(monthSummary.dailyWageDzd)} = ${formatPlainNumber(monthSummary.totalWageDzd)} DZD)`
    );
    lines.push('');
    lines.push(`Total Worked Days (All-Time): ${allTimeSummary.totalWorkedDays}`);
    lines.push(`Total Recorded Earnings: ${formatDzd(allTimeSummary.totalEarningsDzd, false)}`);
    if (sortedDays.length > 0) {
      lines.push('');
      lines.push('Daily Log:');
      for (const day of sortedDays) {
        const symbol = resolveDayStatus(day.status) === DayStatus.WORKED ? '✓ Worked' : '✕ Off';
        const time = formatTimestamp(day.recordedAtMillis);
        const noteSuffix = day.note.trim() ? ` - ${day.note}` : '';
        lines.push(`${day.dateKey}: ${symbol} (${time})${noteSuffix}`);
      }
    }
  }

  return lines.join('\n');
}

export function triggerFileDownload(content: string, filename: string, mimeType: string, withUtf8Bom = false): void {
  const parts: BlobPart[] = withUtf8Bom ? ['\uFEFF', content] : [content];
  const blob = new Blob(parts, { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
