import React, { useRef } from 'react';
import {
  Cloud,
  CloudOff,
  Download,
  FileSpreadsheet,
  Globe,
  LogOut,
  Mail,
  RefreshCw,
  Share2,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { SirajStore } from '../hooks/useSirajStore';
import { formatTimestamp } from '../lib/wageCalculator';

interface BackupScreenProps {
  store: SirajStore;
}

const GoogleMark: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
    />
  </svg>
);

export const BackupScreen: React.FC<BackupScreenProps> = ({ store }) => {
  const {
    settings,
    strings,
    user,
    authReady,
    syncStatus,
    lastSyncedAtMillis,
    exportJson,
    importJsonFile,
    exportCsv,
    shareEmail,
    shareText,
    setLanguage,
    signInWithGoogle,
    signOutGoogle,
    syncNow,
  } = store;

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      importJsonFile(file);
    }
    e.target.value = '';
  };

  const syncLabel =
    syncStatus === 'syncing'
      ? strings.syncStatusSyncing
      : syncStatus === 'synced'
        ? strings.syncStatusSynced
        : syncStatus === 'error'
          ? strings.syncStatusError
          : strings.syncStatusIdle;

  const syncColor =
    syncStatus === 'synced'
      ? 'var(--color-primary)'
      : syncStatus === 'error'
        ? 'var(--color-error)'
        : 'var(--color-on-surface-muted)';

  return (
    <div className="mx-auto flex w-full max-w-[780px] flex-col gap-3 px-4 py-4 pb-8">
      <header>
        <h1 className="font-display text-2xl font-bold leading-tight">{strings.backupTitle}</h1>
        <p className="mt-1 text-sm leading-relaxed" style={{ color: 'var(--color-on-surface-muted)' }}>
          {strings.backupSubtitle}
        </p>
      </header>

      {/* Google Account Cloud Sync Card */}
      <section
        className="rounded-[20px] p-4 shadow-xs"
        style={{ backgroundColor: 'var(--color-surface)' }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            {user ? (
              user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName}
                  referrerPolicy="no-referrer"
                  className="h-11 w-11 shrink-0 rounded-full object-cover"
                />
              ) : (
                <div
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-display text-base font-bold"
                  style={{
                    backgroundColor: 'var(--color-primary-container)',
                    color: 'var(--color-on-primary-container)',
                  }}
                >
                  {user.displayName.charAt(0).toUpperCase()}
                </div>
              )
            ) : (
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
                style={{ backgroundColor: 'var(--color-surface-variant)' }}
              >
                <CloudOff className="h-5 w-5" style={{ color: 'var(--color-on-surface-muted)' }} />
              </div>
            )}

            <div className="min-w-0">
              <h2 className="font-display text-base font-bold leading-snug">
                {user ? user.displayName : strings.cloudSyncTitle}
              </h2>
              {user ? (
                <p
                  className="truncate text-xs"
                  style={{ color: 'var(--color-on-surface-muted)' }}
                >
                  {user.email} ·{' '}
                  <span className="font-semibold" style={{ color: syncColor }}>
                    {syncLabel}
                  </span>
                </p>
              ) : (
                <p
                  className="mt-0.5 text-xs leading-relaxed"
                  style={{ color: 'var(--color-on-surface-muted)' }}
                >
                  {strings.cloudSyncDisconnectedSubtitle}
                </p>
              )}
            </div>
          </div>

          {user && (
            <Cloud className="h-5 w-5 shrink-0" style={{ color: syncColor }} aria-hidden="true" />
          )}
        </div>

        {user ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t pt-3" style={{ borderColor: 'var(--color-outline)' }}>
            <span className="text-xs tabular-nums" style={{ color: 'var(--color-on-surface-muted)' }}>
              {strings.lastSyncedLabel}:{' '}
              {lastSyncedAtMillis > 0 ? formatTimestamp(lastSyncedAtMillis) : '—'}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void syncNow()}
                disabled={syncStatus === 'syncing'}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-opacity hover:opacity-90 disabled:opacity-60 whitespace-nowrap"
                style={{
                  backgroundColor: 'var(--color-primary-container)',
                  color: 'var(--color-on-primary-container)',
                }}
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 shrink-0 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`}
                />
                <span>{strings.syncNow}</span>
              </button>
              <button
                type="button"
                onClick={() => void signOutGoogle()}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-opacity hover:opacity-80 whitespace-nowrap"
                style={{
                  borderColor: 'var(--color-outline)',
                  color: 'var(--color-error)',
                }}
              >
                <LogOut className="h-3.5 w-3.5 shrink-0" />
                <span>{strings.signOut}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4">
            <button
              type="button"
              disabled={!authReady}
              onClick={() => void signInWithGoogle()}
              className="flex min-h-[46px] w-full items-center justify-center gap-2.5 rounded-2xl border px-4 py-2.5 text-sm font-bold shadow-xs transition-transform active:scale-[0.99] disabled:opacity-60"
              style={{
                backgroundColor: 'var(--color-background)',
                borderColor: 'var(--color-outline)',
                color: 'var(--color-on-surface)',
              }}
            >
              <GoogleMark className="h-5 w-5 shrink-0" />
              <span>{strings.signInWithGoogle}</span>
            </button>
          </div>
        )}
      </section>

      {/* Hidden JSON file picker */}
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json,text/plain"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* Last Backup Status Banner */}
      <section
        className="flex items-center gap-3 rounded-[18px] p-3.5"
        style={{
          backgroundColor: 'var(--color-primary-container)',
          color: 'var(--color-on-primary-container)',
        }}
      >
        <ShieldCheck className="h-7 w-7 shrink-0" style={{ color: 'var(--color-primary)' }} />
        <div className="min-w-0">
          <h2 className="font-display text-sm font-bold">{strings.offlineStorageTitle}</h2>
          <p className="text-xs tabular-nums opacity-85">
            {strings.lastBackupLabel}:{' '}
            {settings.lastBackupAtMillis > 0
              ? formatTimestamp(settings.lastBackupAtMillis)
              : strings.neverBackedUp}
          </p>
        </div>
      </section>

      <BackupActionCard
        icon={<Download className="h-6 w-6" style={{ color: '#0B6C49' }} />}
        iconBg="rgba(11, 108, 73, 0.14)"
        title={strings.exportJsonTitle}
        subtitle={strings.exportJsonSubtitle}
        onClick={exportJson}
      />

      <BackupActionCard
        icon={<Upload className="h-6 w-6" style={{ color: '#1D5E6F' }} />}
        iconBg="rgba(29, 94, 111, 0.14)"
        title={strings.importJsonTitle}
        subtitle={strings.importJsonSubtitle}
        onClick={() => fileInputRef.current?.click()}
      />

      <BackupActionCard
        icon={<FileSpreadsheet className="h-6 w-6" style={{ color: '#C88A2E' }} />}
        iconBg="rgba(200, 138, 46, 0.16)"
        title={strings.exportCsvTitle}
        subtitle={strings.exportCsvSubtitle}
        onClick={exportCsv}
      />

      <BackupActionCard
        icon={<Mail className="h-6 w-6" style={{ color: '#0B6C49' }} />}
        iconBg="rgba(11, 108, 73, 0.14)"
        title={strings.shareEmailTitle}
        subtitle={strings.shareEmailSubtitle}
        onClick={shareEmail}
      />

      <BackupActionCard
        icon={<Share2 className="h-6 w-6" style={{ color: '#1D5E6F' }} />}
        iconBg="rgba(29, 94, 111, 0.14)"
        title={strings.shareTextTitle}
        subtitle={strings.shareTextSubtitle}
        onClick={shareText}
      />

      {/* Language Switcher */}
      <section
        className="rounded-[18px] p-4 shadow-xs"
        style={{ backgroundColor: 'var(--color-surface)' }}
      >
        <div className="mb-2.5 flex items-center gap-2">
          <Globe className="h-5 w-5" style={{ color: 'var(--color-primary)' }} />
          <h2 className="font-display text-base font-semibold">{strings.languageSectionTitle}</h2>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => setLanguage('ar')}
            className="min-h-[42px] rounded-xl border px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap"
            style={{
              backgroundColor:
                settings.languageCode === 'ar'
                  ? 'var(--color-primary-container)'
                  : 'var(--color-background)',
              color:
                settings.languageCode === 'ar'
                  ? 'var(--color-on-primary-container)'
                  : 'var(--color-on-surface)',
              borderColor:
                settings.languageCode === 'ar' ? 'var(--color-primary)' : 'var(--color-outline)',
            }}
          >
            {strings.arabicLabel}
          </button>
          <button
            type="button"
            onClick={() => setLanguage('en')}
            className="min-h-[42px] rounded-xl border px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap"
            style={{
              backgroundColor:
                settings.languageCode === 'en'
                  ? 'var(--color-primary-container)'
                  : 'var(--color-background)',
              color:
                settings.languageCode === 'en'
                  ? 'var(--color-on-primary-container)'
                  : 'var(--color-on-surface)',
              borderColor:
                settings.languageCode === 'en' ? 'var(--color-primary)' : 'var(--color-outline)',
            }}
          >
            {strings.englishLabel}
          </button>
        </div>
      </section>

      {/* Local Storage Info Card */}
      <section
        className="rounded-2xl p-3.5"
        style={{ backgroundColor: 'var(--color-surface-variant)' }}
      >
        <h2 className="font-display text-sm font-bold">SIRAJ DZ</h2>
        <p className="mt-0.5 text-xs leading-relaxed" style={{ color: 'var(--color-on-surface-muted)' }}>
          {strings.offlineStorageBody}
        </p>
      </section>
    </div>
  );
};

interface BackupActionCardProps {
  icon: React.ReactNode;
  iconBg: string;
  title: string;
  subtitle: string;
  onClick: () => void;
}

const BackupActionCard: React.FC<BackupActionCardProps> = ({
  icon,
  iconBg,
  title,
  subtitle,
  onClick,
}) => (
  <button
    type="button"
    onClick={onClick}
    className="flex w-full items-center gap-3.5 rounded-[18px] p-3.5 text-start shadow-xs transition-transform active:scale-[0.99]"
    style={{ backgroundColor: 'var(--color-surface)' }}
  >
    <div
      className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-[13px]"
      style={{ backgroundColor: iconBg }}
    >
      {icon}
    </div>
    <div className="min-w-0 flex-1">
      <div className="font-display text-base font-semibold leading-snug">{title}</div>
      <div className="text-xs leading-relaxed" style={{ color: 'var(--color-on-surface-muted)' }}>
        {subtitle}
      </div>
    </div>
  </button>
);
