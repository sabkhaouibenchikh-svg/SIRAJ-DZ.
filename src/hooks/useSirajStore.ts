import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  AllTimeSummary,
  AppSettings,
  AuthUserProfile,
  BackupPayload,
  DayStatus,
  LastActionInfo,
  MonthRecord,
  MonthSummary,
  SelectedYearMonth,
  SyncStatus,
  WorkDayRecord,
} from '../types';
import {
  cycleStatus,
  getInitialSnapshot,
  saveMonths,
  saveSettings,
  saveWorkDays,
} from '../lib/storage';
import {
  buildCsvReport,
  buildEmailSubject,
  buildShareReportText,
  decodeFromJson,
  encodeToJson,
  triggerFileDownload,
} from '../lib/backupManager';
import { getStrings, SirajStrings } from '../lib/strings';
import {
  calculateAllTimeSummary,
  calculateMonthSummary,
  currentYearMonth,
  formatDateKey,
  formatDzd,
  formatMonthKey,
  formatMonthTitle,
  nextYearMonth,
  previousYearMonth,
} from '../lib/wageCalculator';
import { auth, googleProvider } from '../lib/firebase';
import {
  deleteCloudWorkDay,
  mergeAndPushToCloud,
  subscribeToCloudSync,
  upsertCloudMonth,
  upsertCloudSettings,
  upsertCloudWorkDayWithMonth,
} from '../lib/cloudSync';

export interface SirajStore {
  selectedMonth: SelectedYearMonth;
  months: MonthRecord[];
  workDays: WorkDayRecord[];
  monthDays: WorkDayRecord[];
  settings: AppSettings;
  strings: SirajStrings;
  isArabic: boolean;
  monthSummary: MonthSummary;
  allTimeSummary: AllTimeSummary;
  lastAction: LastActionInfo;
  toastMessage: string | null;
  authReady: boolean;
  user: AuthUserProfile | null;
  syncStatus: SyncStatus;
  lastSyncedAtMillis: number;
  dismissToast: () => void;
  selectPreviousMonth: () => void;
  selectNextMonth: () => void;
  openMonth: (year: number, monthZeroBased: number) => void;
  createNewMonth: (year: number, monthZeroBased: number, dailyWageDzd: number) => void;
  updateDailyWage: (dailyWageDzd: number) => void;
  onDayTapped: (dayOfMonth: number) => void;
  setDayDetails: (dayOfMonth: number, status: DayStatus | null, note: string) => void;
  toggleLanguage: () => void;
  setLanguage: (code: 'ar' | 'en') => void;
  exportJson: () => void;
  importJsonFile: (file: File) => void;
  exportCsv: () => void;
  shareEmail: () => void;
  shareText: () => void;
  signInWithGoogle: () => Promise<void>;
  signOutGoogle: () => Promise<void>;
  syncNow: () => Promise<void>;
}

function isQuotaError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error);
  return msg.toLowerCase().includes('quota exceeded') || msg.toLowerCase().includes('resource-exhausted');
}

function ensureMonthInList(
  prev: MonthRecord[],
  year: number,
  monthZeroBased: number,
  fallbackWage: number
): MonthRecord[] {
  const monthKey = formatMonthKey(year, monthZeroBased);
  if (prev.some((m) => m.monthKey === monthKey)) {
    return prev;
  }
  const now = Date.now();
  return [
    ...prev,
    {
      monthKey,
      year,
      monthZeroBased,
      dailyWageDzd: Math.max(0, Math.floor(fallbackWage)),
      createdAtMillis: now,
      updatedAtMillis: now,
    },
  ];
}

export function useSirajStore(): SirajStore {
  const initialRef = useRef<ReturnType<typeof getInitialSnapshot> | null>(null);
  if (!initialRef.current) {
    initialRef.current = getInitialSnapshot();
  }

  const [selectedMonth, setSelectedMonth] = useState<SelectedYearMonth>(() => currentYearMonth());
  const [months, setMonths] = useState<MonthRecord[]>(() => {
    const initial = initialRef.current!;
    const ym = currentYearMonth();
    return ensureMonthInList(
      initial.months,
      ym.year,
      ym.monthZeroBased,
      initial.settings.lastDailyWageDzd
    );
  });
  const [workDays, setWorkDays] = useState<WorkDayRecord[]>(() => initialRef.current!.workDays);
  const [settings, setSettings] = useState<AppSettings>(() => initialRef.current!.settings);
  const [lastAction, setLastAction] = useState<LastActionInfo>({
    dateKey: null,
    status: null,
    timestampMillis: 0,
  });
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Firebase Auth & Cloud Sync state
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<AuthUserProfile | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [lastSyncedAtMillis, setLastSyncedAtMillis] = useState(0);

  // Keep refs to latest local state for async merge & auth callbacks
  const monthsRef = useRef(months);
  const workDaysRef = useRef(workDays);
  const settingsRef = useRef(settings);
  const selectedMonthRef = useRef(selectedMonth);
  const activeUidRef = useRef<string | null>(null);
  const isManualSignInRef = useRef(false);
  const cloudMonthKeysRef = useRef<Set<string>>(new Set());

  monthsRef.current = months;
  workDaysRef.current = workDays;
  settingsRef.current = settings;
  selectedMonthRef.current = selectedMonth;

  const strings = useMemo(() => getStrings(settings.languageCode), [settings.languageCode]);
  const isArabic = settings.languageCode === 'ar';
  const stringsRef = useRef(strings);
  stringsRef.current = strings;

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 3400);
  }, []);

  const dismissToast = useCallback(() => {
    setToastMessage(null);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
  }, []);

  const handleCloudError = useCallback(
    (error: unknown) => {
      setSyncStatus('error');
      if (isQuotaError(error)) {
        showToast(stringsRef.current.quotaExceededMsg);
      } else {
        showToast(stringsRef.current.syncFailedMsg);
      }
    },
    [showToast]
  );

  // Persist locally on every change (offline-first)
  useEffect(() => {
    saveMonths(months);
  }, [months]);

  useEffect(() => {
    saveWorkDays(workDays);
  }, [workDays]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    document.documentElement.lang = settings.languageCode;
    document.documentElement.dir = settings.languageCode === 'ar' ? 'rtl' : 'ltr';
  }, [settings.languageCode]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Auth Readiness Gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      if (fbUser) {
        const profile: AuthUserProfile = {
          uid: fbUser.uid,
          displayName: fbUser.displayName ?? fbUser.email ?? 'Google',
          email: fbUser.email ?? '',
          photoURL: fbUser.photoURL ?? null,
        };
        activeUidRef.current = fbUser.uid;
        setUser(profile);
      } else {
        activeUidRef.current = null;
        cloudMonthKeysRef.current = new Set();
        setUser(null);
        setSyncStatus('idle');
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Initial non-destructive merge + real-time cloud sync when authenticated
  const userUid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !userUid) return;

    let cancelled = false;
    let unsubListeners: (() => void) | null = null;

    const startSync = async () => {
      setSyncStatus('syncing');
      try {
        const { mergedMonths, mergedDays, mergedSettings } = await mergeAndPushToCloud(
          userUid,
          monthsRef.current,
          workDaysRef.current,
          settingsRef.current
        );
        if (cancelled) return;

        cloudMonthKeysRef.current = new Set(mergedMonths.map((m) => m.monthKey));
        const ym = selectedMonthRef.current;
        setMonths(
          ensureMonthInList(mergedMonths, ym.year, ym.monthZeroBased, mergedSettings.lastDailyWageDzd)
        );
        setWorkDays(mergedDays);
        setSettings(mergedSettings);
        setLastSyncedAtMillis(Date.now());
        setSyncStatus('synced');

        if (isManualSignInRef.current) {
          isManualSignInRef.current = false;
          const displayName = auth.currentUser?.displayName ?? auth.currentUser?.email ?? 'Google';
          showToast(stringsRef.current.signedInSuccess(displayName));
        }

        // Attach live listeners AFTER initial merge so onSnapshot never overwrites unmerged local edits
        unsubListeners = subscribeToCloudSync(userUid, {
          onMonths: (cloudMonths) => {
            if (cancelled) return;
            cloudMonthKeysRef.current = new Set(cloudMonths.map((m) => m.monthKey));
            const currentYm = selectedMonthRef.current;
            setMonths(
              ensureMonthInList(
                cloudMonths,
                currentYm.year,
                currentYm.monthZeroBased,
                settingsRef.current.lastDailyWageDzd
              )
            );
            setLastSyncedAtMillis(Date.now());
            setSyncStatus('synced');
          },
          onWorkDays: (cloudDays) => {
            if (cancelled) return;
            setWorkDays(cloudDays);
            setLastSyncedAtMillis(Date.now());
            setSyncStatus('synced');
          },
          onSettings: (cloudSettings) => {
            if (cancelled) return;
            setSettings(cloudSettings);
            setLastSyncedAtMillis(Date.now());
            setSyncStatus('synced');
          },
          onError: (err) => {
            if (cancelled) return;
            handleCloudError(err);
          },
        });
      } catch (error) {
        if (cancelled) return;
        isManualSignInRef.current = false;
        handleCloudError(error);
      }
    };

    void startSync();

    return () => {
      cancelled = true;
      if (unsubListeners) {
        unsubListeners();
      }
    };
  }, [authReady, userUid, handleCloudError, showToast]);

  const signInWithGoogle = useCallback(async () => {
    try {
      isManualSignInRef.current = true;
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      isManualSignInRef.current = false;
      const code =
        error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return;
      }
      showToast(stringsRef.current.signInFailedMsg);
    }
  }, [showToast]);

  const signOutGoogle = useCallback(async () => {
    try {
      await signOut(auth);
      setLastSyncedAtMillis(0);
      setSyncStatus('idle');
      showToast(stringsRef.current.signedOutSuccess);
    } catch {
      showToast(stringsRef.current.syncFailedMsg);
    }
  }, [showToast]);

  const syncNow = useCallback(async () => {
    const uid = activeUidRef.current;
    if (!uid) return;
    setSyncStatus('syncing');
    try {
      const { mergedMonths, mergedDays, mergedSettings } = await mergeAndPushToCloud(
        uid,
        monthsRef.current,
        workDaysRef.current,
        settingsRef.current
      );
      cloudMonthKeysRef.current = new Set(mergedMonths.map((m) => m.monthKey));
      const ym = selectedMonthRef.current;
      setMonths(
        ensureMonthInList(mergedMonths, ym.year, ym.monthZeroBased, mergedSettings.lastDailyWageDzd)
      );
      setWorkDays(mergedDays);
      setSettings(mergedSettings);
      setLastSyncedAtMillis(Date.now());
      setSyncStatus('synced');
      showToast(stringsRef.current.syncCompletedSuccess);
    } catch (error) {
      handleCloudError(error);
    }
  }, [handleCloudError, showToast]);

  const selectedMonthKey = formatMonthKey(selectedMonth.year, selectedMonth.monthZeroBased);

  const currentMonthRecord = useMemo(
    () => months.find((m) => m.monthKey === selectedMonthKey) ?? null,
    [months, selectedMonthKey]
  );

  const monthDays = useMemo(
    () => workDays.filter((d) => d.monthKey === selectedMonthKey),
    [workDays, selectedMonthKey]
  );

  const effectiveWage = currentMonthRecord?.dailyWageDzd ?? settings.lastDailyWageDzd;

  const monthSummary = useMemo(
    () =>
      calculateMonthSummary(
        selectedMonthKey,
        selectedMonth.year,
        selectedMonth.monthZeroBased,
        effectiveWage,
        monthDays
      ),
    [selectedMonthKey, selectedMonth.year, selectedMonth.monthZeroBased, effectiveWage, monthDays]
  );

  const allTimeSummary = useMemo(
    () => calculateAllTimeSummary(months, workDays),
    [months, workDays]
  );

  const resolvedLastAction = useMemo<LastActionInfo>(() => {
    if (lastAction.timestampMillis > 0) return lastAction;
    if (workDays.length === 0) return lastAction;
    let newest = workDays[0];
    for (let i = 1; i < workDays.length; i++) {
      if (workDays[i].recordedAtMillis > newest.recordedAtMillis) {
        newest = workDays[i];
      }
    }
    return {
      dateKey: newest.dateKey,
      status: newest.status,
      timestampMillis: newest.recordedAtMillis,
    };
  }, [lastAction, workDays]);

  const ensureMonthLocal = useCallback(
    (year: number, monthZeroBased: number): MonthRecord => {
      const monthKey = formatMonthKey(year, monthZeroBased);
      const existing = monthsRef.current.find((m) => m.monthKey === monthKey);
      if (existing) return existing;
      const now = Date.now();
      const created: MonthRecord = {
        monthKey,
        year,
        monthZeroBased,
        dailyWageDzd: Math.max(0, Math.floor(settingsRef.current.lastDailyWageDzd)),
        createdAtMillis: now,
        updatedAtMillis: now,
      };
      setMonths((prev) => (prev.some((m) => m.monthKey === monthKey) ? prev : [...prev, created]));
      return created;
    },
    []
  );

  const selectPreviousMonth = useCallback(() => {
    setSelectedMonth((prev) => {
      const next = previousYearMonth(prev);
      ensureMonthLocal(next.year, next.monthZeroBased);
      return next;
    });
  }, [ensureMonthLocal]);

  const selectNextMonth = useCallback(() => {
    setSelectedMonth((prev) => {
      const next = nextYearMonth(prev);
      ensureMonthLocal(next.year, next.monthZeroBased);
      return next;
    });
  }, [ensureMonthLocal]);

  const openMonth = useCallback(
    (year: number, monthZeroBased: number) => {
      ensureMonthLocal(year, monthZeroBased);
      setSelectedMonth({ year, monthZeroBased });
    },
    [ensureMonthLocal]
  );

  const createNewMonth = useCallback(
    (year: number, monthZeroBased: number, dailyWageDzd: number) => {
      const safeWage = Math.min(1_000_000, Math.max(0, Math.floor(dailyWageDzd)));
      const monthKey = formatMonthKey(year, monthZeroBased);
      const now = Date.now();
      const existing = monthsRef.current.find((m) => m.monthKey === monthKey);
      const record: MonthRecord = existing
        ? { ...existing, dailyWageDzd: safeWage, updatedAtMillis: now }
        : {
            monthKey,
            year,
            monthZeroBased,
            dailyWageDzd: safeWage,
            createdAtMillis: now,
            updatedAtMillis: now,
          };

      setMonths((prev) => {
        const idx = prev.findIndex((m) => m.monthKey === monthKey);
        if (idx === -1) return [...prev, record];
        const copy = [...prev];
        copy[idx] = record;
        return copy;
      });
      const nextSettings: AppSettings = { ...settingsRef.current, lastDailyWageDzd: safeWage };
      setSettings(nextSettings);
      setSelectedMonth({ year, monthZeroBased });
      const title = formatMonthTitle(year, monthZeroBased, isArabic);
      showToast(strings.monthCreatedMsg(title));

      const uid = activeUidRef.current;
      if (uid) {
        setSyncStatus('syncing');
        void Promise.all([
          upsertCloudMonth(uid, record),
          upsertCloudSettings(uid, nextSettings),
        ])
          .then(() => {
            cloudMonthKeysRef.current.add(record.monthKey);
            setLastSyncedAtMillis(Date.now());
            setSyncStatus('synced');
          })
          .catch(handleCloudError);
      }
    },
    [handleCloudError, isArabic, showToast, strings]
  );

  const updateDailyWage = useCallback(
    (dailyWageDzd: number) => {
      const safeWage = Math.min(1_000_000, Math.max(0, Math.floor(dailyWageDzd)));
      const monthKey = formatMonthKey(selectedMonth.year, selectedMonth.monthZeroBased);
      const now = Date.now();
      const existing = monthsRef.current.find((m) => m.monthKey === monthKey);
      const record: MonthRecord = existing
        ? { ...existing, dailyWageDzd: safeWage, updatedAtMillis: now }
        : {
            monthKey,
            year: selectedMonth.year,
            monthZeroBased: selectedMonth.monthZeroBased,
            dailyWageDzd: safeWage,
            createdAtMillis: now,
            updatedAtMillis: now,
          };

      setMonths((prev) => {
        const idx = prev.findIndex((m) => m.monthKey === monthKey);
        if (idx === -1) return [...prev, record];
        const copy = [...prev];
        copy[idx] = record;
        return copy;
      });
      const nextSettings: AppSettings = { ...settingsRef.current, lastDailyWageDzd: safeWage };
      setSettings(nextSettings);
      showToast(strings.wageUpdatedMsg(formatDzd(safeWage, isArabic)));

      const uid = activeUidRef.current;
      if (uid) {
        setSyncStatus('syncing');
        void Promise.all([
          upsertCloudMonth(uid, record),
          upsertCloudSettings(uid, nextSettings),
        ])
          .then(() => {
            cloudMonthKeysRef.current.add(record.monthKey);
            setLastSyncedAtMillis(Date.now());
            setSyncStatus('synced');
          })
          .catch(handleCloudError);
      }
    },
    [handleCloudError, isArabic, selectedMonth, showToast, strings]
  );

  const onDayTapped = useCallback(
    (dayOfMonth: number) => {
      const monthKey = formatMonthKey(selectedMonth.year, selectedMonth.monthZeroBased);
      const dateKey = formatDateKey(selectedMonth.year, selectedMonth.monthZeroBased, dayOfMonth);
      const now = Date.now();

      const parentMonth = ensureMonthLocal(selectedMonth.year, selectedMonth.monthZeroBased);
      const existing = workDaysRef.current.find((d) => d.dateKey === dateKey);
      const nextStatus = cycleStatus(existing?.status);

      setLastAction({ dateKey, status: nextStatus, timestampMillis: now });

      if (nextStatus === null) {
        setWorkDays((prev) => prev.filter((d) => d.dateKey !== dateKey));
        const uid = activeUidRef.current;
        if (uid) {
          setSyncStatus('syncing');
          void deleteCloudWorkDay(uid, dateKey)
            .then(() => {
              setLastSyncedAtMillis(Date.now());
              setSyncStatus('synced');
            })
            .catch(handleCloudError);
        }
        return;
      }

      const updatedRecord: WorkDayRecord = {
        dateKey,
        monthKey,
        dayOfMonth,
        status: nextStatus,
        recordedAtMillis: now,
        note: existing?.note ?? '',
      };

      setWorkDays((prev) => {
        const idx = prev.findIndex((d) => d.dateKey === dateKey);
        if (idx === -1) return [...prev, updatedRecord];
        const copy = [...prev];
        copy[idx] = updatedRecord;
        return copy;
      });

      const uid = activeUidRef.current;
      if (uid) {
        const needsMonth = !cloudMonthKeysRef.current.has(monthKey);
        setSyncStatus('syncing');
        void upsertCloudWorkDayWithMonth(uid, parentMonth, updatedRecord, needsMonth)
          .then(() => {
            cloudMonthKeysRef.current.add(monthKey);
            setLastSyncedAtMillis(Date.now());
            setSyncStatus('synced');
          })
          .catch(handleCloudError);
      }
    },
    [ensureMonthLocal, handleCloudError, selectedMonth]
  );

  const setDayDetails = useCallback(
    (dayOfMonth: number, status: DayStatus | null, note: string) => {
      const monthKey = formatMonthKey(selectedMonth.year, selectedMonth.monthZeroBased);
      const dateKey = formatDateKey(selectedMonth.year, selectedMonth.monthZeroBased, dayOfMonth);
      const now = Date.now();
      const trimmedNote = note.trim().slice(0, 200);

      const parentMonth = ensureMonthLocal(selectedMonth.year, selectedMonth.monthZeroBased);

      setLastAction({ dateKey, status, timestampMillis: now });

      if (status === null) {
        setWorkDays((prev) => prev.filter((d) => d.dateKey !== dateKey));
        showToast(strings.dayClearedMsg(dateKey));
        const uid = activeUidRef.current;
        if (uid) {
          setSyncStatus('syncing');
          void deleteCloudWorkDay(uid, dateKey)
            .then(() => {
              setLastSyncedAtMillis(Date.now());
              setSyncStatus('synced');
            })
            .catch(handleCloudError);
        }
        return;
      }

      const record: WorkDayRecord = {
        dateKey,
        monthKey,
        dayOfMonth,
        status,
        recordedAtMillis: now,
        note: trimmedNote,
      };

      setWorkDays((prev) => {
        const idx = prev.findIndex((d) => d.dateKey === dateKey);
        if (idx === -1) return [...prev, record];
        const copy = [...prev];
        copy[idx] = record;
        return copy;
      });

      const label = status === DayStatus.WORKED ? strings.statusWorked : strings.statusOff;
      showToast(strings.daySavedMsg(dateKey, label));

      const uid = activeUidRef.current;
      if (uid) {
        const needsMonth = !cloudMonthKeysRef.current.has(monthKey);
        setSyncStatus('syncing');
        void upsertCloudWorkDayWithMonth(uid, parentMonth, record, needsMonth)
          .then(() => {
            cloudMonthKeysRef.current.add(monthKey);
            setLastSyncedAtMillis(Date.now());
            setSyncStatus('synced');
          })
          .catch(handleCloudError);
      }
    },
    [ensureMonthLocal, handleCloudError, selectedMonth, showToast, strings]
  );

  const setLanguage = useCallback(
    (code: 'ar' | 'en') => {
      const nextSettings: AppSettings = { ...settingsRef.current, languageCode: code };
      setSettings(nextSettings);
      const uid = activeUidRef.current;
      if (uid) {
        void upsertCloudSettings(uid, nextSettings).catch(handleCloudError);
      }
    },
    [handleCloudError]
  );

  const toggleLanguage = useCallback(() => {
    const nextCode = settingsRef.current.languageCode === 'ar' ? 'en' : 'ar';
    setLanguage(nextCode);
  }, [setLanguage]);

  const exportJson = useCallback(() => {
    try {
      const now = Date.now();
      const payload: BackupPayload = {
        version: 1,
        app: 'SIRAJ DZ',
        exportedAtMillis: now,
        languageCode: settings.languageCode,
        lastDailyWageDzd: settings.lastDailyWageDzd,
        months,
        workDays,
      };
      const json = encodeToJson(payload);
      triggerFileDownload(
        json,
        `siraj_dz_backup_${selectedMonthKey}.json`,
        'application/json;charset=utf-8'
      );
      const nextSettings: AppSettings = { ...settingsRef.current, lastBackupAtMillis: now };
      setSettings(nextSettings);
      showToast(strings.backupSavedSuccess);

      const uid = activeUidRef.current;
      if (uid) {
        void upsertCloudSettings(uid, nextSettings).catch(handleCloudError);
      }
    } catch {
      showToast(strings.backupSaveFailed);
    }
  }, [handleCloudError, months, selectedMonthKey, settings, showToast, strings, workDays]);

  const importJsonFile = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        const text = typeof reader.result === 'string' ? reader.result : '';
        if (!text.trim()) {
          showToast(strings.backupRestoreFailed);
          return;
        }
        const parsed = decodeFromJson(text);
        if (!parsed.ok) {
          showToast(strings.backupRestoreFailed);
          return;
        }
        const { payload } = parsed;
        const monthMap = new Map<string, MonthRecord>();
        for (const m of monthsRef.current) monthMap.set(m.monthKey, m);
        for (const m of payload.months) monthMap.set(m.monthKey, m);
        const mergedMonths = Array.from(monthMap.values());

        const dayMap = new Map<string, WorkDayRecord>();
        for (const d of workDaysRef.current) dayMap.set(d.dateKey, d);
        for (const d of payload.workDays) dayMap.set(d.dateKey, d);
        const mergedDays = Array.from(dayMap.values());

        const mergedSettings: AppSettings = {
          ...settingsRef.current,
          languageCode: payload.languageCode,
          lastDailyWageDzd: payload.lastDailyWageDzd,
        };

        setMonths(mergedMonths);
        setWorkDays(mergedDays);
        setSettings(mergedSettings);
        showToast(strings.backupRestoreSuccess(payload.months.length, payload.workDays.length));

        const uid = activeUidRef.current;
        if (uid) {
          setSyncStatus('syncing');
          void mergeAndPushToCloud(uid, mergedMonths, mergedDays, mergedSettings)
            .then(() => {
              setLastSyncedAtMillis(Date.now());
              setSyncStatus('synced');
            })
            .catch(handleCloudError);
        }
      };
      reader.onerror = () => {
        showToast(strings.backupRestoreFailed);
      };
      reader.readAsText(file, 'utf-8');
    },
    [handleCloudError, showToast, strings]
  );

  const exportCsv = useCallback(() => {
    try {
      const csv = buildCsvReport(months, workDays, isArabic);
      triggerFileDownload(
        csv,
        `siraj_dz_report_${selectedMonthKey}.csv`,
        'text/csv;charset=utf-8',
        true
      );
      showToast(strings.csvSavedSuccess);
    } catch {
      showToast(strings.backupSaveFailed);
    }
  }, [isArabic, months, selectedMonthKey, showToast, strings, workDays]);

  const shareEmail = useCallback(() => {
    const subject = buildEmailSubject(monthSummary, isArabic);
    const body = buildShareReportText(monthSummary, monthDays, allTimeSummary, isArabic);
    const mailtoUrl = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    const link = document.createElement('a');
    link.href = mailtoUrl;
    link.click();
  }, [allTimeSummary, isArabic, monthDays, monthSummary]);

  const shareText = useCallback(() => {
    const title = buildEmailSubject(monthSummary, isArabic);
    const text = buildShareReportText(monthSummary, monthDays, allTimeSummary, isArabic);
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      navigator.share({ title, text }).catch(() => {
        // User cancelled or share failed; ignore silently
      });
      return;
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard
        .writeText(text)
        .then(() => showToast(strings.reportCopiedSuccess))
        .catch(() => showToast(strings.backupSaveFailed));
    } else {
      showToast(strings.backupSaveFailed);
    }
  }, [allTimeSummary, isArabic, monthDays, monthSummary, showToast, strings]);

  return {
    selectedMonth,
    months,
    workDays,
    monthDays,
    settings,
    strings,
    isArabic,
    monthSummary,
    allTimeSummary,
    lastAction: resolvedLastAction,
    toastMessage,
    authReady,
    user,
    syncStatus,
    lastSyncedAtMillis,
    dismissToast,
    selectPreviousMonth,
    selectNextMonth,
    openMonth,
    createNewMonth,
    updateDailyWage,
    onDayTapped,
    setDayDetails,
    toggleLanguage,
    setLanguage,
    exportJson,
    importJsonFile,
    exportCsv,
    shareEmail,
    shareText,
    signInWithGoogle,
    signOutGoogle,
    syncNow,
  };
}
