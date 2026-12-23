export enum DayStatus {
  WORKED = 'WORKED',
  OFF = 'OFF',
}

export function resolveDayStatus(raw: string | null | undefined): DayStatus {
  return raw === DayStatus.OFF ? DayStatus.OFF : DayStatus.WORKED;
}

export interface MonthRecord {
  monthKey: string;
  year: number;
  monthZeroBased: number;
  dailyWageDzd: number;
  createdAtMillis: number;
  updatedAtMillis: number;
}

export interface WorkDayRecord {
  dateKey: string;
  monthKey: string;
  dayOfMonth: number;
  status: DayStatus;
  recordedAtMillis: number;
  note: string;
}

export interface AppSettings {
  id: number;
  languageCode: 'ar' | 'en';
  lastDailyWageDzd: number;
  lastBackupAtMillis: number;
}

export const DEFAULT_SETTINGS: AppSettings = {
  id: 1,
  languageCode: 'ar',
  lastDailyWageDzd: 0,
  lastBackupAtMillis: 0,
};

export interface SelectedYearMonth {
  year: number;
  monthZeroBased: number;
}

export interface MonthSummary {
  monthKey: string;
  year: number;
  monthZeroBased: number;
  dailyWageDzd: number;
  workedDays: number;
  offDays: number;
  totalWageDzd: number;
}

export interface AllTimeSummary {
  totalWorkedDays: number;
  totalOffDays: number;
  totalEarningsDzd: number;
  totalMonthsCount: number;
  monthlySummaries: MonthSummary[];
}

export interface BackupPayload {
  version: number;
  app: string;
  exportedAtMillis: number;
  languageCode: 'ar' | 'en';
  lastDailyWageDzd: number;
  months: MonthRecord[];
  workDays: WorkDayRecord[];
}

export interface LastActionInfo {
  dateKey: string | null;
  status: DayStatus | null;
  timestampMillis: number;
}

export type AppRoute = 'calendar' | 'stats' | 'months' | 'backup';

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error';

export interface AuthUserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string | null;
}
