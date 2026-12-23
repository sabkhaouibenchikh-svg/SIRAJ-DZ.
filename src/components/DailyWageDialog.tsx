import React, { useEffect, useState } from 'react';
import { PRESET_WAGES_DZD, calculateTotalWage, formatDzd, formatPlainNumber } from '../lib/wageCalculator';
import { SirajStrings } from '../lib/strings';

interface DailyWageDialogProps {
  currentWageDzd: number;
  monthTitle: string;
  strings: SirajStrings;
  onDismiss: () => void;
  onConfirm: (wage: number) => void;
}

export const DailyWageDialog: React.FC<DailyWageDialogProps> = ({
  currentWageDzd,
  monthTitle,
  strings,
  onDismiss,
  onConfirm,
}) => {
  const isArabic = strings.lang === 'ar';
  const [wageText, setWageText] = useState(currentWageDzd > 0 ? String(currentWageDzd) : '');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onDismiss]);

  const parsedPreview = wageText.trim() ? Number.parseInt(wageText, 10) : 0;
  const previewWage = Number.isFinite(parsedPreview) && parsedPreview > 0 ? parsedPreview : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = wageText.trim() === '' ? 0 : Number.parseInt(wageText, 10);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 1_000_000) {
      setErrorMsg(strings.invalidWageError);
      return;
    }
    onConfirm(parsed);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs animate-fade-in"
      onClick={onDismiss}
      role="dialog"
      aria-modal="true"
      aria-labelledby="wage-dialog-title"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-3xl p-6 shadow-xl animate-sheet-up"
        style={{
          backgroundColor: 'var(--color-surface)',
          color: 'var(--color-on-surface)',
        }}
      >
        <div className="mb-4">
          <h2 id="wage-dialog-title" className="font-display text-xl font-bold">
            {strings.dailyWageTitle}
          </h2>
          <p className="text-sm" style={{ color: 'var(--color-on-surface-muted)' }}>
            {monthTitle}
          </p>
        </div>

        <div className="mb-4 flex flex-wrap gap-2">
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
                className="min-h-[40px] rounded-xl border px-3.5 py-2 text-sm font-semibold tabular-nums transition-colors"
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

        <div className="mb-3">
          <label
            htmlFor="daily-wage-input"
            className="mb-1.5 block text-xs font-medium"
            style={{ color: 'var(--color-on-surface-muted)' }}
          >
            {strings.dailyWageTitle} ({strings.currencyUnit})
          </label>
          <input
            id="daily-wage-input"
            type="text"
            inputMode="numeric"
            autoFocus
            value={wageText}
            placeholder="1500"
            onChange={(e) => {
              const input = e.target.value;
              if (/^\d{0,7}$/.test(input)) {
                setWageText(input);
                setErrorMsg(null);
              }
            }}
            className="w-full rounded-2xl border px-4 py-3 text-base font-semibold tabular-nums outline-none transition-colors"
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

        {previewWage > 0 && (
          <p className="mb-5 text-xs font-medium tabular-nums" style={{ color: 'var(--color-primary)' }}>
            {strings.wageExample(
              formatPlainNumber(previewWage),
              formatDzd(calculateTotalWage(10, previewWage), isArabic)
            )}
          </p>
        )}

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onDismiss}
            className="min-h-[44px] rounded-xl px-4 py-2 text-sm font-semibold transition-opacity hover:opacity-80"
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
            {strings.save}
          </button>
        </div>
      </form>
    </div>
  );
};
