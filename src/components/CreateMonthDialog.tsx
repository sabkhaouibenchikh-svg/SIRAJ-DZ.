import React, { useEffect, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { PRESET_WAGES_DZD, formatDzd, formatMonthShortName } from '../lib/wageCalculator';
import { SirajStrings } from '../lib/strings';

interface CreateMonthDialogProps {
  defaultYear: number;
  defaultMonthZeroBased: number;
  defaultDailyWageDzd: number;
  strings: SirajStrings;
  onDismiss: () => void;
  onConfirm: (year: number, monthZeroBased: number, dailyWageDzd: number) => void;
}

export const CreateMonthDialog: React.FC<CreateMonthDialogProps> = ({
  defaultYear,
  defaultMonthZeroBased,
  defaultDailyWageDzd,
  strings,
  onDismiss,
  onConfirm,
}) => {
  const isArabic = strings.lang === 'ar';
  const [year, setYear] = useState(defaultYear);
  const [monthZero, setMonthZero] = useState(defaultMonthZeroBased);
  const [wageText, setWageText] = useState(
    defaultDailyWageDzd > 0 ? String(defaultDailyWageDzd) : ''
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onDismiss]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const wage = wageText.trim() === '' ? 0 : Number.parseInt(wageText, 10);
    if (!Number.isFinite(wage) || wage < 0 || wage > 1_000_000) {
      setErrorMsg(strings.invalidWageError);
      return;
    }
    onConfirm(year, monthZero, wage);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs animate-fade-in"
      onClick={onDismiss}
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-month-title"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl p-6 shadow-xl animate-sheet-up max-h-[90dvh] overflow-y-auto"
        style={{
          backgroundColor: 'var(--color-surface)',
          color: 'var(--color-on-surface)',
        }}
      >
        <h2 id="create-month-title" className="mb-4 font-display text-xl font-bold">
          {strings.createNewMonthTitle}
        </h2>

        {/* Year stepper */}
        <div
          className="mb-4 flex items-center justify-between rounded-2xl px-2 py-1"
          style={{ backgroundColor: 'var(--color-surface-variant)' }}
        >
          <button
            type="button"
            onClick={() => setYear((y) => Math.max(2020, y - 1))}
            aria-label="-"
            className="flex h-11 w-11 items-center justify-center rounded-xl transition-opacity hover:opacity-75"
          >
            <Minus className="h-5 w-5" />
          </button>
          <span className="font-display text-base font-bold tabular-nums">
            {strings.selectYear}: {year}
          </span>
          <button
            type="button"
            onClick={() => setYear((y) => Math.min(2050, y + 1))}
            aria-label="+"
            className="flex h-11 w-11 items-center justify-center rounded-xl transition-opacity hover:opacity-75"
          >
            <Plus className="h-5 w-5" />
          </button>
        </div>

        {/* Month grid */}
        <div className="mb-4 grid grid-cols-3 gap-1.5 sm:grid-cols-4">
          {Array.from({ length: 12 }, (_, m) => {
            const selected = monthZero === m;
            return (
              <button
                key={m}
                type="button"
                onClick={() => setMonthZero(m)}
                className="min-h-[40px] rounded-xl border px-2 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap"
                style={{
                  backgroundColor: selected
                    ? 'var(--color-primary-container)'
                    : 'var(--color-background)',
                  color: selected
                    ? 'var(--color-on-primary-container)'
                    : 'var(--color-on-surface)',
                  borderColor: selected ? 'var(--color-primary)' : 'var(--color-outline)',
                }}
              >
                {formatMonthShortName(m, isArabic)}
              </button>
            );
          })}
        </div>

        {/* Daily wage input */}
        <div className="mb-3">
          <label
            htmlFor="create-month-wage-input"
            className="mb-1.5 block text-xs font-medium"
            style={{ color: 'var(--color-on-surface-muted)' }}
          >
            {strings.monthStartingWage}
          </label>
          <input
            id="create-month-wage-input"
            type="text"
            inputMode="numeric"
            value={wageText}
            placeholder="1500"
            onChange={(e) => {
              const input = e.target.value;
              if (/^\d{0,7}$/.test(input)) {
                setWageText(input);
                setErrorMsg(null);
              }
            }}
            className="w-full rounded-2xl border px-4 py-3 text-base font-semibold tabular-nums outline-none"
            style={{
              backgroundColor: 'var(--color-background)',
              color: 'var(--color-on-surface)',
              borderColor: errorMsg ? 'var(--color-error)' : 'var(--color-outline)',
            }}
          />
          {errorMsg && (
            <p className="mt-1.5 text-xs font-medium" style={{ color: 'var(--color-error)' }}>
              {errorMsg}
            </p>
          )}
        </div>

        {/* Quick presets */}
        <div className="mb-5 flex flex-wrap gap-2">
          {PRESET_WAGES_DZD.map((preset) => {
            const selected = wageText.trim() !== '' && Number.parseInt(wageText, 10) === preset;
            return (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setWageText(String(preset));
                  setErrorMsg(null);
                }}
                className="min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-semibold tabular-nums transition-colors"
                style={{
                  backgroundColor: selected
                    ? 'var(--color-primary-container)'
                    : 'var(--color-surface-variant)',
                  color: selected
                    ? 'var(--color-on-primary-container)'
                    : 'var(--color-on-surface)',
                  borderColor: selected ? 'var(--color-primary)' : 'transparent',
                }}
              >
                {formatDzd(preset, isArabic)}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onDismiss}
            className="min-h-[44px] rounded-xl px-4 py-2 text-sm font-semibold hover:opacity-80"
            style={{ color: 'var(--color-on-surface-muted)' }}
          >
            {strings.cancel}
          </button>
          <button
            type="submit"
            className="min-h-[44px] rounded-xl px-6 py-2 text-sm font-bold transition-transform active:scale-[0.98]"
            style={{
              backgroundColor: 'var(--color-primary)',
              color: 'var(--color-on-primary)',
            }}
          >
            {strings.openMonth}
          </button>
        </div>
      </form>
    </div>
  );
};
