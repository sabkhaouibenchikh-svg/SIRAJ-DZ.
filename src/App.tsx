import React, { useState } from 'react';
import { BarChart3, CalendarDays, CloudUpload, FolderOpen } from 'lucide-react';
import { AppRoute } from './types';
import { useSirajStore } from './hooks/useSirajStore';
import { CalendarHomeScreen } from './screens/CalendarHomeScreen';
import { StatsScreen } from './screens/StatsScreen';
import { MonthsArchiveScreen } from './screens/MonthsArchiveScreen';
import { BackupScreen } from './screens/BackupScreen';

export const App: React.FC = () => {
  const store = useSirajStore();
  const { strings, toastMessage, dismissToast } = store;
  const [route, setRoute] = useState<AppRoute>('calendar');

  const tabs: Array<{ id: AppRoute; label: string; icon: React.ReactNode }> = [
    { id: 'calendar', label: strings.navCalendar, icon: <CalendarDays className="h-[22px] w-[22px]" /> },
    { id: 'stats', label: strings.navStats, icon: <BarChart3 className="h-[22px] w-[22px]" /> },
    { id: 'months', label: strings.navMonths, icon: <FolderOpen className="h-[22px] w-[22px]" /> },
    { id: 'backup', label: strings.navBackup, icon: <CloudUpload className="h-[22px] w-[22px]" /> },
  ];

  return (
    <div
      className="flex min-h-dvh w-full flex-col sm:flex-row"
      style={{
        backgroundColor: 'var(--color-background)',
        color: 'var(--color-on-surface)',
      }}
    >
      {/* Desktop / Tablet Navigation Rail (>= 640px, matching Android NavigationRail at 600dp) */}
      <aside
        className="hidden sm:sticky sm:top-0 sm:flex sm:h-dvh sm:w-[92px] sm:shrink-0 sm:flex-col sm:items-center sm:gap-2 sm:border-e sm:py-5"
        style={{
          backgroundColor: 'var(--color-surface)',
          borderColor: 'var(--color-outline)',
        }}
        aria-label="Navigation"
      >
        <img
          src="/images/app_icon_mark.png"
          alt="SIRAJ DZ"
          className="mb-3 h-10 w-10 rounded-xl object-cover"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = 'none';
          }}
        />
        {tabs.map((tab) => {
          const selected = route === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setRoute(tab.id)}
              aria-current={selected ? 'page' : undefined}
              className="flex min-h-[56px] w-[76px] flex-col items-center justify-center gap-1 rounded-2xl px-1 py-2 text-[11px] font-semibold transition-colors whitespace-nowrap"
              style={{
                backgroundColor: selected ? 'var(--color-primary-container)' : 'transparent',
                color: selected ? 'var(--color-primary)' : 'var(--color-on-surface-muted)',
              }}
            >
              {tab.icon}
              <span className="truncate max-w-full">{tab.label}</span>
            </button>
          );
        })}
      </aside>

      {/* Main Content */}
      <main className="min-w-0 flex-1 pb-[76px] sm:pb-6">
        {route === 'calendar' && <CalendarHomeScreen store={store} />}
        {route === 'stats' && <StatsScreen store={store} />}
        {route === 'months' && (
          <MonthsArchiveScreen store={store} onMonthOpened={() => setRoute('calendar')} />
        )}
        {route === 'backup' && <BackupScreen store={store} />}
      </main>

      {/* Mobile Bottom Navigation Bar (< 640px) */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t pb-safe backdrop-blur-md sm:hidden"
        style={{
          backgroundColor: 'var(--color-surface)',
          borderColor: 'var(--color-outline)',
        }}
        aria-label="Navigation"
      >
        {tabs.map((tab) => {
          const selected = route === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setRoute(tab.id)}
              aria-current={selected ? 'page' : undefined}
              className="flex h-[62px] flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors whitespace-nowrap"
              style={{
                color: selected ? 'var(--color-primary)' : 'var(--color-on-surface-muted)',
              }}
            >
              <span
                className="flex h-7 w-12 items-center justify-center rounded-full transition-colors"
                style={{
                  backgroundColor: selected ? 'var(--color-primary-container)' : 'transparent',
                }}
              >
                {tab.icon}
              </span>
              <span className="truncate max-w-full">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Toast / Snackbar */}
      {toastMessage && (
        <div
          className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex justify-center px-4 sm:bottom-6"
          role="status"
          aria-live="polite"
        >
          <button
            type="button"
            onClick={dismissToast}
            className="pointer-events-auto w-full max-w-md rounded-2xl px-4 py-3 text-center text-sm font-semibold shadow-lg animate-toast-in"
            style={{
              backgroundColor: 'var(--color-on-surface)',
              color: 'var(--color-surface)',
            }}
          >
            {toastMessage}
          </button>
        </div>
      )}
    </div>
  );
};

export default App;
