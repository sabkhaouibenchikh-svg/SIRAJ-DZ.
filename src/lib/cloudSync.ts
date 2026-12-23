import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  AppSettings,
  DayStatus,
  MonthRecord,
  WorkDayRecord,
  resolveDayStatus,
} from '../types';
import { db, handleFirestoreError, OperationType } from './firebase';
import { formatDateKey, formatMonthKey } from './wageCalculator';

const MONTH_KEY_PATTERN = /^[0-9]{4}-(0[1-9]|1[0-2])$/;
const DATE_KEY_PATTERN = /^[0-9]{4}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$/;
const UID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;

const MONTHS_LIMIT = 240;
const WORK_DAYS_LIMIT = 2500;
const MAX_BATCH_OPS = 400;

export function isValidUid(uid: string): boolean {
  return UID_PATTERN.test(uid);
}

function clampInt(value: number, min: number, max: number): number {
  const n = Math.floor(Number.isFinite(value) ? value : min);
  return Math.min(max, Math.max(min, n));
}

function sanitizeMonthPayload(uid: string, month: MonthRecord) {
  const year = clampInt(month.year, 2000, 2100);
  const monthZeroBased = clampInt(month.monthZeroBased, 0, 11);
  const monthKey = formatMonthKey(year, monthZeroBased);
  return {
    ownerId: uid,
    monthKey,
    year,
    monthZeroBased,
    dailyWageDzd: clampInt(month.dailyWageDzd, 0, 1_000_000),
    createdAtMillis: Math.max(0, Math.floor(month.createdAtMillis || Date.now())),
    updatedAtMillis: Math.max(0, Math.floor(month.updatedAtMillis || Date.now())),
    updatedAt: serverTimestamp(),
  };
}

function sanitizeWorkDayPayload(uid: string, day: WorkDayRecord) {
  const parts = day.monthKey.split('-');
  const year = clampInt(Number.parseInt(parts[0] ?? '2026', 10), 2000, 2100);
  const monthZeroBased = clampInt(Number.parseInt(parts[1] ?? '1', 10) - 1, 0, 11);
  const monthKey = formatMonthKey(year, monthZeroBased);
  const dayOfMonth = clampInt(day.dayOfMonth, 1, 31);
  const dateKey = formatDateKey(year, monthZeroBased, dayOfMonth);

  return {
    ownerId: uid,
    dateKey,
    monthKey,
    dayOfMonth,
    status: resolveDayStatus(day.status),
    recordedAtMillis: Math.max(0, Math.floor(day.recordedAtMillis || Date.now())),
    note: (day.note ?? '').slice(0, 200),
    updatedAt: serverTimestamp(),
  };
}

function sanitizeSettingsPayload(uid: string, settings: AppSettings) {
  return {
    ownerId: uid,
    languageCode: settings.languageCode === 'en' ? 'en' : 'ar',
    lastDailyWageDzd: clampInt(settings.lastDailyWageDzd, 0, 1_000_000),
    lastBackupAtMillis: Math.max(0, Math.floor(settings.lastBackupAtMillis || 0)),
    updatedAt: serverTimestamp(),
  };
}

function parseMonthDoc(data: Record<string, unknown>): MonthRecord | null {
  const monthKey = typeof data.monthKey === 'string' ? data.monthKey : '';
  if (!MONTH_KEY_PATTERN.test(monthKey)) return null;
  return {
    monthKey,
    year: clampInt(Number(data.year), 2000, 2100),
    monthZeroBased: clampInt(Number(data.monthZeroBased), 0, 11),
    dailyWageDzd: clampInt(Number(data.dailyWageDzd), 0, 1_000_000),
    createdAtMillis: Math.max(0, Math.floor(Number(data.createdAtMillis) || 0)),
    updatedAtMillis: Math.max(0, Math.floor(Number(data.updatedAtMillis) || 0)),
  };
}

function parseWorkDayDoc(data: Record<string, unknown>): WorkDayRecord | null {
  const dateKey = typeof data.dateKey === 'string' ? data.dateKey : '';
  const monthKey = typeof data.monthKey === 'string' ? data.monthKey : '';
  if (!DATE_KEY_PATTERN.test(dateKey) || !MONTH_KEY_PATTERN.test(monthKey)) return null;
  return {
    dateKey,
    monthKey,
    dayOfMonth: clampInt(Number(data.dayOfMonth), 1, 31),
    status: data.status === DayStatus.OFF ? DayStatus.OFF : DayStatus.WORKED,
    recordedAtMillis: Math.max(0, Math.floor(Number(data.recordedAtMillis) || 0)),
    note: typeof data.note === 'string' ? data.note.slice(0, 200) : '',
  };
}

function parseSettingsDoc(data: Record<string, unknown>): AppSettings {
  return {
    id: 1,
    languageCode: data.languageCode === 'en' ? 'en' : 'ar',
    lastDailyWageDzd: clampInt(Number(data.lastDailyWageDzd), 0, 1_000_000),
    lastBackupAtMillis: Math.max(0, Math.floor(Number(data.lastBackupAtMillis) || 0)),
  };
}

export async function upsertCloudMonth(uid: string, month: MonthRecord): Promise<void> {
  if (!isValidUid(uid)) return;
  const payload = sanitizeMonthPayload(uid, month);
  const path = `users/${uid}/months/${payload.monthKey}`;
  try {
    await setDoc(doc(db, 'users', uid, 'months', payload.monthKey), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function upsertCloudWorkDayWithMonth(
  uid: string,
  month: MonthRecord,
  day: WorkDayRecord,
  ensureParentMonth = true
): Promise<void> {
  if (!isValidUid(uid)) return;
  const dayPayload = sanitizeWorkDayPayload(uid, day);
  const path = `users/${uid}/workDays/${dayPayload.dateKey}`;
  try {
    if (ensureParentMonth) {
      const monthPayload = sanitizeMonthPayload(uid, month);
      const batch = writeBatch(db);
      const monthRef = doc(db, 'users', uid, 'months', monthPayload.monthKey);
      const dayRef = doc(db, 'users', uid, 'workDays', dayPayload.dateKey);
      batch.set(monthRef, monthPayload);
      batch.set(dayRef, dayPayload);
      await batch.commit();
    } else {
      await setDoc(doc(db, 'users', uid, 'workDays', dayPayload.dateKey), dayPayload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCloudWorkDay(uid: string, dateKey: string): Promise<void> {
  if (!isValidUid(uid) || !DATE_KEY_PATTERN.test(dateKey)) return;
  const path = `users/${uid}/workDays/${dateKey}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'workDays', dateKey));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertCloudSettings(uid: string, settings: AppSettings): Promise<void> {
  if (!isValidUid(uid)) return;
  const path = `users/${uid}/settings/preferences`;
  try {
    await setDoc(doc(db, 'users', uid, 'settings', 'preferences'), sanitizeSettingsPayload(uid, settings));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface CloudSnapshotData {
  months: MonthRecord[];
  workDays: WorkDayRecord[];
  settings: AppSettings | null;
}

export async function fetchAllCloudData(uid: string): Promise<CloudSnapshotData> {
  if (!isValidUid(uid)) {
    return { months: [], workDays: [], settings: null };
  }

  const monthsPath = `users/${uid}/months`;
  const daysPath = `users/${uid}/workDays`;
  const settingsPath = `users/${uid}/settings/preferences`;

  const months: MonthRecord[] = [];
  const workDays: WorkDayRecord[] = [];
  let settings: AppSettings | null = null;

  try {
    const monthsQuery = query(
      collection(db, 'users', uid, 'months'),
      where('ownerId', '==', uid),
      limit(MONTHS_LIMIT)
    );
    const monthsSnap = await getDocs(monthsQuery);
    monthsSnap.forEach((docSnap) => {
      const parsed = parseMonthDoc(docSnap.data());
      if (parsed) months.push(parsed);
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, monthsPath);
  }

  try {
    const daysQuery = query(
      collection(db, 'users', uid, 'workDays'),
      where('ownerId', '==', uid),
      limit(WORK_DAYS_LIMIT)
    );
    const daysSnap = await getDocs(daysQuery);
    daysSnap.forEach((docSnap) => {
      const parsed = parseWorkDayDoc(docSnap.data());
      if (parsed) workDays.push(parsed);
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, daysPath);
  }

  try {
    const settingsSnap = await getDoc(doc(db, 'users', uid, 'settings', 'preferences'));
    if (settingsSnap.exists()) {
      settings = parseSettingsDoc(settingsSnap.data());
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, settingsPath);
  }

  return { months, workDays, settings };
}

export async function mergeAndPushToCloud(
  uid: string,
  localMonths: MonthRecord[],
  localDays: WorkDayRecord[],
  localSettings: AppSettings
): Promise<{
  mergedMonths: MonthRecord[];
  mergedDays: WorkDayRecord[];
  mergedSettings: AppSettings;
}> {
  if (!isValidUid(uid)) {
    return {
      mergedMonths: localMonths,
      mergedDays: localDays,
      mergedSettings: localSettings,
    };
  }

  const cloud = await fetchAllCloudData(uid);

  const monthMap = new Map<string, MonthRecord>();
  const monthsToPush: MonthRecord[] = [];
  const cloudMonthMap = new Map<string, MonthRecord>();
  for (const cm of cloud.months) {
    cloudMonthMap.set(cm.monthKey, cm);
    monthMap.set(cm.monthKey, cm);
  }

  for (const lm of localMonths) {
    const cm = cloudMonthMap.get(lm.monthKey);
    if (!cm) {
      monthMap.set(lm.monthKey, lm);
      monthsToPush.push(lm);
    } else if (lm.updatedAtMillis > cm.updatedAtMillis) {
      // Preserve earliest createdAtMillis so immutable field rule is satisfied on update
      const merged: MonthRecord = {
        ...lm,
        createdAtMillis: cm.createdAtMillis,
      };
      monthMap.set(lm.monthKey, merged);
      monthsToPush.push(merged);
    }
  }

  // Ensure every local day's parent month exists in merged set & will be pushed before days
  const localDayMonthKeys = new Set<string>();
  const dayMap = new Map<string, WorkDayRecord>();
  const daysToPush: WorkDayRecord[] = [];
  const cloudDayMap = new Map<string, WorkDayRecord>();
  for (const cd of cloud.workDays) {
    cloudDayMap.set(cd.dateKey, cd);
    dayMap.set(cd.dateKey, cd);
  }

  for (const ld of localDays) {
    const cd = cloudDayMap.get(ld.dateKey);
    if (!cd || ld.recordedAtMillis > cd.recordedAtMillis) {
      dayMap.set(ld.dateKey, ld);
      daysToPush.push(ld);
      localDayMonthKeys.add(ld.monthKey);
    }
  }

  for (const mk of localDayMonthKeys) {
    if (!monthMap.has(mk)) {
      const parts = mk.split('-');
      const year = clampInt(Number.parseInt(parts[0] ?? '2026', 10), 2000, 2100);
      const monthZeroBased = clampInt(Number.parseInt(parts[1] ?? '1', 10) - 1, 0, 11);
      const now = Date.now();
      const synthetic: MonthRecord = {
        monthKey: formatMonthKey(year, monthZeroBased),
        year,
        monthZeroBased,
        dailyWageDzd: clampInt(localSettings.lastDailyWageDzd, 0, 1_000_000),
        createdAtMillis: now,
        updatedAtMillis: now,
      };
      monthMap.set(synthetic.monthKey, synthetic);
      monthsToPush.push(synthetic);
    }
  }

  // Commit months FIRST so Master Gate existsAfter check passes cleanly across chunk boundaries
  for (let i = 0; i < monthsToPush.length; i += MAX_BATCH_OPS) {
    const chunk = monthsToPush.slice(i, i + MAX_BATCH_OPS);
    const batch = writeBatch(db);
    for (const m of chunk) {
      const payload = sanitizeMonthPayload(uid, m);
      batch.set(doc(db, 'users', uid, 'months', payload.monthKey), payload);
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${uid}/months`);
    }
  }

  for (let i = 0; i < daysToPush.length; i += MAX_BATCH_OPS) {
    const chunk = daysToPush.slice(i, i + MAX_BATCH_OPS);
    const batch = writeBatch(db);
    for (const d of chunk) {
      const payload = sanitizeWorkDayPayload(uid, d);
      batch.set(doc(db, 'users', uid, 'workDays', payload.dateKey), payload);
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${uid}/workDays`);
    }
  }

  let mergedSettings: AppSettings;
  if (cloud.settings) {
    mergedSettings = {
      id: 1,
      languageCode: cloud.settings.languageCode,
      lastDailyWageDzd: Math.max(cloud.settings.lastDailyWageDzd, localSettings.lastDailyWageDzd),
      lastBackupAtMillis: Math.max(
        cloud.settings.lastBackupAtMillis,
        localSettings.lastBackupAtMillis
      ),
    };
    if (
      mergedSettings.lastDailyWageDzd !== cloud.settings.lastDailyWageDzd ||
      mergedSettings.lastBackupAtMillis !== cloud.settings.lastBackupAtMillis
    ) {
      await upsertCloudSettings(uid, mergedSettings);
    }
  } else {
    mergedSettings = localSettings;
    await upsertCloudSettings(uid, mergedSettings);
  }

  return {
    mergedMonths: Array.from(monthMap.values()),
    mergedDays: Array.from(dayMap.values()),
    mergedSettings,
  };
}

export function subscribeToCloudSync(
  uid: string,
  callbacks: {
    onMonths: (months: MonthRecord[]) => void;
    onWorkDays: (days: WorkDayRecord[]) => void;
    onSettings: (settings: AppSettings) => void;
    onError: (err: unknown) => void;
  }
): () => void {
  if (!isValidUid(uid)) return () => {};

  const monthsPath = `users/${uid}/months`;
  const daysPath = `users/${uid}/workDays`;
  const settingsPath = `users/${uid}/settings/preferences`;

  const unsubMonths = onSnapshot(
    query(
      collection(db, 'users', uid, 'months'),
      where('ownerId', '==', uid),
      limit(MONTHS_LIMIT)
    ),
    (snap) => {
      const next: MonthRecord[] = [];
      snap.forEach((docSnap) => {
        const parsed = parseMonthDoc(docSnap.data());
        if (parsed) next.push(parsed);
      });
      callbacks.onMonths(next);
    },
    (error) => {
      callbacks.onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, monthsPath);
      } catch {
        // Logged via handleFirestoreError; surfaced gracefully through onError callback
      }
    }
  );

  const unsubDays = onSnapshot(
    query(
      collection(db, 'users', uid, 'workDays'),
      where('ownerId', '==', uid),
      limit(WORK_DAYS_LIMIT)
    ),
    (snap) => {
      const next: WorkDayRecord[] = [];
      snap.forEach((docSnap) => {
        const parsed = parseWorkDayDoc(docSnap.data());
        if (parsed) next.push(parsed);
      });
      callbacks.onWorkDays(next);
    },
    (error) => {
      callbacks.onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, daysPath);
      } catch {
        // Logged via handleFirestoreError; surfaced gracefully through onError callback
      }
    }
  );

  const unsubSettings = onSnapshot(
    doc(db, 'users', uid, 'settings', 'preferences'),
    (snap) => {
      if (snap.exists()) {
        callbacks.onSettings(parseSettingsDoc(snap.data()));
      }
    },
    (error) => {
      callbacks.onError(error);
      try {
        handleFirestoreError(error, OperationType.GET, settingsPath);
      } catch {
        // Logged via handleFirestoreError; surfaced gracefully through onError callback
      }
    }
  );

  return () => {
    unsubMonths();
    unsubDays();
    unsubSettings();
  };
}
