import {
  AppSettings,
  DEFAULT_SETTINGS,
  DayStatus,
  MonthRecord,
  WorkDayRecord,
  resolveDayStatus,
} from '../types';

const STORAGE_KEYS = {
  months: 'siraj_dz_months_v1',
  workDays: 'siraj_dz_work_days_v1',
  settings: 'siraj_dz_settings_v1',
} as const;

export interface SirajStoreSnapshot {
  months: MonthRecord[];
  workDays: WorkDayRecord[];
  settings: AppSettings;
}

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage quota exceeded or unavailable; ignore gracefully
  }
}

export function loadSnapshot(): SirajStoreSnapshot {
  const rawMonths = safeReadJson<unknown>(STORAGE_KEYS.months, []);
  const months: MonthRecord[] = Array.isArray(rawMonths)
    ? rawMonths
        .filter((m): m is MonthRecord => Boolean(m && typeof m === 'object' && typeof (m as MonthRecord).monthKey === 'string'))
        .map((m) => ({
          monthKey: m.monthKey,
          year: Number(m.year),
          monthZeroBased: Number(m.monthZeroBased),
          dailyWageDzd: Math.max(0, Math.floor(Number(m.dailyWageDzd) || 0)),
          createdAtMillis: Number(m.createdAtMillis) || 0,
          updatedAtMillis: Number(m.updatedAtMillis) || 0,
        }))
    : [];

  const rawDays = safeReadJson<unknown>(STORAGE_KEYS.workDays, []);
  const workDays: WorkDayRecord[] = Array.isArray(rawDays)
    ? rawDays
        .filter((d): d is WorkDayRecord => Boolean(d && typeof d === 'object' && typeof (d as WorkDayRecord).dateKey === 'string'))
        .map((d) => ({
          dateKey: d.dateKey,
          monthKey: d.monthKey,
          dayOfMonth: Number(d.dayOfMonth),
          status: resolveDayStatus(d.status),
          recordedAtMillis: Number(d.recordedAtMillis) || 0,
          note: typeof d.note === 'string' ? d.note.slice(0, 200) : '',
        }))
    : [];

  const rawSettings = safeReadJson<Partial<AppSettings>>(STORAGE_KEYS.settings, {});
  const settings: AppSettings = {
    id: 1,
    languageCode: rawSettings.languageCode === 'en' ? 'en' : 'ar',
    lastDailyWageDzd: Math.max(0, Math.floor(Number(rawSettings.lastDailyWageDzd) || 0)),
    lastBackupAtMillis: Number(rawSettings.lastBackupAtMillis) || 0,
  };

  return { months, workDays, settings };
}

export function saveMonths(months: MonthRecord[]): void {
  safeWriteJson(STORAGE_KEYS.months, months);
}

export function saveWorkDays(workDays: WorkDayRecord[]): void {
  safeWriteJson(STORAGE_KEYS.workDays, workDays);
}

export function saveSettings(settings: AppSettings): void {
  safeWriteJson(STORAGE_KEYS.settings, settings);
}

export function getInitialSnapshot(): SirajStoreSnapshot {
  if (typeof window === 'undefined') {
    return { months: [], workDays: [], settings: DEFAULT_SETTINGS };
  }
  return loadSnapshot();
}

export function cycleStatus(current: DayStatus | undefined): DayStatus | null {
  if (!current) return DayStatus.WORKED;
  if (current === DayStatus.WORKED) return DayStatus.OFF;
  return null;
}
