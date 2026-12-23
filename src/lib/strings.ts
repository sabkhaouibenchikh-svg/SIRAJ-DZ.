export type AppLang = 'ar' | 'en';

export interface SirajStrings {
  lang: AppLang;
  appName: string;
  appTagline: string;
  offlineBadge: string;
  navCalendar: string;
  navStats: string;
  navMonths: string;
  navBackup: string;
  switchLangLabel: string;
  todayBadge: string;
  previousMonth: string;
  nextMonth: string;
  dailyWageTitle: string;
  editWageButton: string;
  setWagePrompt: string;
  monthlyTotalTitle: string;
  formulaLabel: (days: number, wage: number, total: number) => string;
  workedDaysLabel: string;
  offDaysLabel: string;
  allTimeWorkedDaysLabel: string;
  allTimeEarningsLabel: string;
  totalMonthsLabel: string;
  tapInstruction: string;
  longPressInstruction: string;
  lastRecordedLabel: string;
  statusWorked: string;
  statusOff: string;
  statusClear: string;
  statusUnmarked: string;
  editDayTitle: (date: string) => string;
  recordedAtLabel: string;
  noteLabel: string;
  notePlaceholder: string;
  save: string;
  cancel: string;
  createNewMonth: string;
  createNewMonthTitle: string;
  selectYear: string;
  selectMonth: string;
  monthStartingWage: string;
  openMonth: string;
  monthsArchiveTitle: string;
  monthsEmptyTitle: string;
  monthsEmptySubtitle: string;
  statsTitle: string;
  monthlyComparisonTitle: string;
  ratioTitle: string;
  recentLogTitle: string;
  noActivityTitle: string;
  noActivitySubtitle: string;
  backupTitle: string;
  backupSubtitle: string;
  exportJsonTitle: string;
  exportJsonSubtitle: string;
  importJsonTitle: string;
  importJsonSubtitle: string;
  exportCsvTitle: string;
  exportCsvSubtitle: string;
  shareEmailTitle: string;
  shareEmailSubtitle: string;
  shareTextTitle: string;
  shareTextSubtitle: string;
  lastBackupLabel: string;
  neverBackedUp: string;
  backupSavedSuccess: string;
  backupSaveFailed: string;
  backupRestoreSuccess: (m: number, d: number) => string;
  backupRestoreFailed: string;
  csvSavedSuccess: string;
  reportCopiedSuccess: string;
  monthCreatedMsg: (title: string) => string;
  wageUpdatedMsg: (wage: string) => string;
  daySavedMsg: (date: string, status: string) => string;
  dayClearedMsg: (date: string) => string;
  weekDayHeaders: readonly string[];
  languageSectionTitle: string;
  arabicLabel: string;
  englishLabel: string;
  offlineStorageTitle: string;
  offlineStorageBody: string;
  invalidWageError: string;
  noEmailAppFound: string;
  currentMonthChip: string;
  wageExample: (formattedWage: string, formattedTotal: string) => string;
  currencyUnit: string;
  cloudSyncTitle: string;
  cloudSyncDisconnectedSubtitle: string;
  signInWithGoogle: string;
  signOut: string;
  syncNow: string;
  syncStatusIdle: string;
  syncStatusSyncing: string;
  syncStatusSynced: string;
  syncStatusError: string;
  lastSyncedLabel: string;
  signedInSuccess: (name: string) => string;
  signedOutSuccess: string;
  syncCompletedSuccess: string;
  syncFailedMsg: string;
  signInFailedMsg: string;
  quotaExceededMsg: string;
  connectedAccountLabel: string;
}

const AR: SirajStrings = {
  lang: 'ar',
  appName: 'SIRAJ DZ',
  appTagline: 'حساب أيام العمل والأجر اليومي',
  offlineBadge: 'دون إنترنت',
  navCalendar: 'التقويم',
  navStats: 'الإحصائيات',
  navMonths: 'الأشهر',
  navBackup: 'النسخ',
  switchLangLabel: 'EN',
  todayBadge: 'اليوم',
  previousMonth: 'الشهر السابق',
  nextMonth: 'الشهر التالي',
  dailyWageTitle: 'الأجر اليومي',
  editWageButton: 'تعديل الأجر',
  setWagePrompt: 'اضغط لتحديد الأجر اليومي (دج)',
  monthlyTotalTitle: 'إجمالي أجر الشهر',
  formulaLabel: (days, wage, total) => `${days} × ${wage} دج = ${total} دج`,
  workedDaysLabel: 'أيام العمل (✓)',
  offDaysLabel: 'أيام عدم العمل (✕)',
  allTimeWorkedDaysLabel: 'مجموع أيام العمل منذ البداية',
  allTimeEarningsLabel: 'إجمالي الأجور منذ البداية',
  totalMonthsLabel: 'الأشهر المحفوظة',
  tapInstruction: 'ضغطة: عمل (✓) • ضغطة ثانية: عطلة (✕) • ثالثة: مسح',
  longPressInstruction: 'ضغطة مطولة أو زر الفأرة الأيمن لتعديل اليوم وإضافة ملاحظة',
  lastRecordedLabel: 'آخر تسجيل',
  statusWorked: 'يوم عمل',
  statusOff: 'عطلة / عدم عمل',
  statusClear: 'مسح الحالة',
  statusUnmarked: 'غير مسجل',
  editDayTitle: (date) => `تعديل يوم ${date}`,
  recordedAtLabel: 'تاريخ ووقت التسجيل',
  noteLabel: 'ملاحظة (اختياري)',
  notePlaceholder: 'مثال: ورشة باب الواد، ساعات صباحية...',
  save: 'حفظ',
  cancel: 'إلغاء',
  createNewMonth: 'إنشاء شهر جديد',
  createNewMonthTitle: 'إنشاء شهر عمل جديد',
  selectYear: 'السنة',
  selectMonth: 'الشهر',
  monthStartingWage: 'الأجر اليومي لهذا الشهر (دج)',
  openMonth: 'فتح',
  monthsArchiveTitle: 'إدارة الأشهر والأرشيف',
  monthsEmptyTitle: 'لا توجد أشهر مسجلة بعد',
  monthsEmptySubtitle: 'ابدأ بتسجيل أيام العمل في التقويم أو أنشئ شهراً جديداً.',
  statsTitle: 'لوحة الإحصائيات',
  monthlyComparisonTitle: 'مقارنة أجور الأشهر (دج)',
  ratioTitle: 'نسبة أيام العمل لهذا الشهر',
  recentLogTitle: 'آخر التسجيلات مع الوقت والتاريخ',
  noActivityTitle: 'لا توجد تسجيلات بعد',
  noActivitySubtitle: 'كل ضغطة على أي يوم في التقويم تُحفظ تلقائياً مع تاريخها ووقتها.',
  backupTitle: 'النسخ الاحتياطي والمشاركة',
  backupSubtitle:
    'احفظ بياناتك في ملف آمن أو شارك تقريرك عبر البريد الإلكتروني دون الحاجة لإنترنت لتسجيل الأيام.',
  exportJsonTitle: 'حفظ نسخة احتياطية (JSON)',
  exportJsonSubtitle: 'تصدير جميع الأشهر وأيام العمل والأجور والأوقات',
  importJsonTitle: 'استرجاع نسخة احتياطية',
  importJsonSubtitle: 'استيراد ملف نسخة احتياطية محفوظ مسبقاً',
  exportCsvTitle: 'تصدير جدول Excel (CSV)',
  exportCsvSubtitle: 'ملف منظم لفتحه في Excel أو Google Sheets',
  shareEmailTitle: 'مشاركة عبر البريد الإلكتروني',
  shareEmailSubtitle: 'إرسال تقرير الشهر الحالي والأيام بالتفصيل',
  shareTextTitle: 'مشاركة التقرير كنص',
  shareTextSubtitle: 'مشاركة عبر واتساب، تيليجرام أو أي تطبيق',
  lastBackupLabel: 'آخر نسخة احتياطية',
  neverBackedUp: 'لم يتم حفظ نسخة بعد',
  backupSavedSuccess: 'تم حفظ النسخة الاحتياطية بنجاح',
  backupSaveFailed: 'تعذر حفظ النسخة الاحتياطية',
  backupRestoreSuccess: (m, d) => `تم استرجاع ${m} شهر و ${d} يوم بنجاح`,
  backupRestoreFailed: 'ملف النسخة الاحتياطية غير صالح',
  csvSavedSuccess: 'تم تصدير تقرير CSV بنجاح',
  reportCopiedSuccess: 'تم نسخ التقرير إلى الحافظة',
  monthCreatedMsg: (title) => `تم فتح شهر ${title} وحفظ الأشهر السابقة`,
  wageUpdatedMsg: (wage) => `تم تحديث الأجر اليومي إلى ${wage}`,
  daySavedMsg: (date, status) => `${date}: ${status}`,
  dayClearedMsg: (date) => `تم مسح حالة ${date}`,
  weekDayHeaders: ['أح', 'إث', 'ثل', 'أر', 'خم', 'جم', 'سب'],
  languageSectionTitle: 'اللغة واتجاه الواجهة',
  arabicLabel: 'العربية (RTL)',
  englishLabel: 'English (LTR)',
  offlineStorageTitle: 'تخزين محلي آمن 100%',
  offlineStorageBody:
    'جميع بياناتك تُحفظ مباشرة على جهازك داخل المتصفح دون حساب أو إنترنت.',
  invalidWageError: 'يرجى إدخال مبلغ صحيح أكبر أو يساوي 0',
  noEmailAppFound: 'لم يتم العثور على تطبيق بريد إلكتروني',
  currentMonthChip: 'الحالي',
  wageExample: (w, t) => `مثال: 10 أيام عمل × ${w} = ${t}`,
  currencyUnit: 'دج',
  cloudSyncTitle: 'المزامنة بحساب غوغل',
  cloudSyncDisconnectedSubtitle:
    'اربط حسابك في غوغل لحفظ ومزامنة أشهرك وأيام عملك وأجورك تلقائياً بين أجهزتك.',
  signInWithGoogle: 'ربط بحساب غوغل',
  signOut: 'فصل الحساب',
  syncNow: 'مزامنة الآن',
  syncStatusIdle: 'محلي فقط',
  syncStatusSyncing: 'جاري المزامنة...',
  syncStatusSynced: 'متزامن سحابياً',
  syncStatusError: 'تعذرت المزامنة',
  lastSyncedLabel: 'آخر مزامنة',
  signedInSuccess: (name) => `تم الربط بحساب ${name} ومزامنة البيانات`,
  signedOutSuccess: 'تم فصل حساب غوغل (بياناتك المحلية محفوظة)',
  syncCompletedSuccess: 'تمت مزامنة البيانات بنجاح',
  syncFailedMsg: 'تعذرت المزامنة حالياً. تأكد من الاتصال بالإنترنت.',
  signInFailedMsg: 'تعذر تسجيل الدخول بحساب غوغل. حاول مرة أخرى.',
  quotaExceededMsg: 'تم بلوغ الحد اليومي للمزامنة. سيتم إعادة ضبطه غداً.',
  connectedAccountLabel: 'الحساب المرتبط',
};

const EN: SirajStrings = {
  lang: 'en',
  appName: 'SIRAJ DZ',
  appTagline: 'Work Days & Daily Wage Tracker',
  offlineBadge: 'Offline',
  navCalendar: 'Calendar',
  navStats: 'Stats',
  navMonths: 'Months',
  navBackup: 'Backup',
  switchLangLabel: 'ع',
  todayBadge: 'Today',
  previousMonth: 'Previous month',
  nextMonth: 'Next month',
  dailyWageTitle: 'Daily Wage',
  editWageButton: 'Edit Wage',
  setWagePrompt: 'Tap to set daily wage (DZD)',
  monthlyTotalTitle: 'Monthly Total Wage',
  formulaLabel: (days, wage, total) => `${days} × ${wage} DZD = ${total} DZD`,
  workedDaysLabel: 'Worked Days (✓)',
  offDaysLabel: 'Non-Work Days (✕)',
  allTimeWorkedDaysLabel: 'Total Worked Days (All-Time)',
  allTimeEarningsLabel: 'Total Earnings (All-Time)',
  totalMonthsLabel: 'Saved Months',
  tapInstruction: '1 tap: Worked (✓) • 2nd tap: Off (✕) • 3rd: Clear',
  longPressInstruction: 'Long press or right-click any day to edit status & note',
  lastRecordedLabel: 'Last saved',
  statusWorked: 'Worked',
  statusOff: 'Off / Not worked',
  statusClear: 'Clear status',
  statusUnmarked: 'Unmarked',
  editDayTitle: (date) => `Edit ${date}`,
  recordedAtLabel: 'Recorded date & time',
  noteLabel: 'Note (optional)',
  notePlaceholder: 'e.g. Site A, morning shift...',
  save: 'Save',
  cancel: 'Cancel',
  createNewMonth: 'New Month',
  createNewMonthTitle: 'Create New Work Month',
  selectYear: 'Year',
  selectMonth: 'Month',
  monthStartingWage: 'Daily wage for this month (DZD)',
  openMonth: 'Open',
  monthsArchiveTitle: 'Months & Archive',
  monthsEmptyTitle: 'No months saved yet',
  monthsEmptySubtitle: 'Start tapping days on the calendar or create a new month.',
  statsTitle: 'Statistics Dashboard',
  monthlyComparisonTitle: 'Monthly Earnings (DZD)',
  ratioTitle: 'This Month Attendance Ratio',
  recentLogTitle: 'Recent Logged Days & Timestamps',
  noActivityTitle: 'No records yet',
  noActivitySubtitle:
    'Every tap on the calendar is saved automatically with its exact date and time.',
  backupTitle: 'Backup & Share',
  backupSubtitle:
    'Save a local backup file or share your monthly report by email. Daily tracking works 100% offline.',
  exportJsonTitle: 'Save Backup File (JSON)',
  exportJsonSubtitle: 'Export all months, days, wages, and timestamps',
  importJsonTitle: 'Restore Backup File',
  importJsonSubtitle: 'Import a previously saved backup file',
  exportCsvTitle: 'Export Spreadsheet (CSV)',
  exportCsvSubtitle: 'Open in Excel or Google Sheets',
  shareEmailTitle: 'Share Report via Email',
  shareEmailSubtitle: 'Send current month breakdown & total wage',
  shareTextTitle: 'Share Report as Text',
  shareTextSubtitle: 'Send via WhatsApp, Telegram, or any app',
  lastBackupLabel: 'Last backup',
  neverBackedUp: 'Not backed up yet',
  backupSavedSuccess: 'Backup saved successfully',
  backupSaveFailed: 'Failed to save backup',
  backupRestoreSuccess: (m, d) => `Restored ${m} months and ${d} days`,
  backupRestoreFailed: 'Invalid backup file',
  csvSavedSuccess: 'CSV report exported successfully',
  reportCopiedSuccess: 'Report copied to clipboard',
  monthCreatedMsg: (title) => `Opened ${title} (previous months preserved)`,
  wageUpdatedMsg: (wage) => `Daily wage updated to ${wage}`,
  daySavedMsg: (date, status) => `${date}: ${status}`,
  dayClearedMsg: (date) => `Cleared ${date}`,
  weekDayHeaders: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  languageSectionTitle: 'Language & Direction',
  arabicLabel: 'العربية (RTL)',
  englishLabel: 'English (LTR)',
  offlineStorageTitle: '100% Local Offline Storage',
  offlineStorageBody:
    'All your work days and wages stay safely stored locally in your browser without needing internet or an account.',
  invalidWageError: 'Please enter a valid amount (0 or higher)',
  noEmailAppFound: 'No email app found on this device',
  currentMonthChip: 'Current',
  wageExample: (w, t) => `Example: 10 days × ${w} = ${t}`,
  currencyUnit: 'DZD',
  cloudSyncTitle: 'Google Account Sync',
  cloudSyncDisconnectedSubtitle:
    'Link your Google account to automatically back up and sync your months, work days, and wages across devices.',
  signInWithGoogle: 'Sign in with Google',
  signOut: 'Sign Out',
  syncNow: 'Sync Now',
  syncStatusIdle: 'Local only',
  syncStatusSyncing: 'Syncing...',
  syncStatusSynced: 'Synced to cloud',
  syncStatusError: 'Sync failed',
  lastSyncedLabel: 'Last synced',
  signedInSuccess: (name) => `Linked ${name} and synced your data`,
  signedOutSuccess: 'Signed out (your local data is preserved)',
  syncCompletedSuccess: 'Data synced successfully',
  syncFailedMsg: 'Sync failed. Check your internet connection.',
  signInFailedMsg: 'Google sign-in failed. Please try again.',
  quotaExceededMsg: 'Daily cloud sync quota reached. It resets tomorrow.',
  connectedAccountLabel: 'Connected account',
};

export function getStrings(lang: AppLang): SirajStrings {
  return lang === 'en' ? EN : AR;
}
