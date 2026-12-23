import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Trash2, X } from 'lucide-react';
import { DayStatus, WorkDayRecord } from '../types';
import { formatTimestamp } from '../lib/wageCalculator';
import { SirajStrings } from '../lib/strings';

interface DayEditorSheetProps {
  dateKey: string;
  existingRecord: WorkDayRecord | undefined;
  strings: SirajStrings;
  onDismiss: () => void;
  onSave: (status: DayStatus | null, note: string) => void;
}

export const DayEditorSheet: React.FC<DayEditorSheetProps> = ({
  dateKey,
  existingRecord,
  strings,
  onDismiss,
  onSave,
}) => {
  const [selectedStatus, setSelectedStatus] = useState<DayStatus | null>(
    existingRecord?.status ?? null
  );
  const [note, setNote] = useState(existingRecord?.note ?? '');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onDismiss]);

  const isWorked = selectedStatus === DayStatus.WORKED;
  const isOff = selectedStatus === DayStatus.OFF;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs sm:items-center sm:p-4 animate-fade-in"
      onClick={onDismiss}
      role="dialog"
      aria-modal="true"
      aria-labelledby="day-editor-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-[28px] px-5 pb-7 pt-3 shadow-2xl sm:rounded-[28px] sm:p-6 animate-sheet-up"
        style={{
          backgroundColor: 'var(--color-surface)',
          color: 'var(--color-on-surface)',
        }}
      >
        <div
          className="mx-auto mb-4 h-1.5 w-10 rounded-full sm:hidden"
          style={{ backgroundColor: 'var(--color-outline)' }}
          aria-hidden="true"
        />

        <h2 id="day-editor-title" className="mb-4 font-display text-xl font-bold tabular-nums">
          {strings.editDayTitle(dateKey)}
        </h2>

        {existingRecord && existingRecord.recordedAtMillis > 0 && (
          <div
            className="mb-4 flex items-center gap-2.5 rounded-2xl p-3"
            style={{ backgroundColor: 'var(--color-surface-variant)' }}
          >
            <Clock className="h-[18px] w-[18px] shrink-0" style={{ color: 'var(--color-primary)' }} />
            <div className="min-w-0">
              <div className="text-[11px] font-medium" style={{ color: 'var(--color-on-surface-muted)' }}>
                {strings.recordedAtLabel}
              </div>
              <div className="text-sm font-semibold tabular-nums">
                {formatTimestamp(existingRecord.recordedAtMillis)}
              </div>
            </div>
          </div>
        )}

        <div className="mb-4 flex gap-2.5">
          <button
            type="button"
            onClick={() => setSelectedStatus(DayStatus.WORKED)}
            className="flex h-[52px] flex-1 items-center justify-center gap-1.5 rounded-2xl px-3 text-sm font-bold transition-colors whitespace-nowrap"
            style={{
              backgroundColor: isWorked ? '#138A58' : 'rgba(19, 138, 88, 0.12)',
              color: isWorked ? '#FFFFFF' : '#138A58',
            }}
          >
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <span className="truncate">{strings.statusWorked}</span>
          </button>

          <button
            type="button"
            onClick={() => setSelectedStatus(DayStatus.OFF)}
            className="flex h-[52px] flex-1 items-center justify-center gap-1.5 rounded-2xl px-3 text-sm font-bold transition-colors whitespace-nowrap"
            style={{
              backgroundColor: isOff ? 'var(--color-status-absent)' : 'rgba(201, 59, 59, 0.12)',
              color: isOff ? '#FFFFFF' : 'var(--color-status-absent)',
            }}
          >
            <X className="h-5 w-5 shrink-0" />
            <span className="truncate">{strings.statusOff}</span>
          </button>
        </div>

        <div className="mb-5">
          <label
            htmlFor="day-note-input"
            className="mb-1.5 block text-xs font-medium"
            style={{ color: 'var(--color-on-surface-muted)' }}
          >
            {strings.noteLabel}
          </label>
          <textarea
            id="day-note-input"
            rows={2}
            maxLength={200}
            value={note}
            placeholder={strings.notePlaceholder}
            onChange={(e) => setNote(e.target.value.slice(0, 200))}
            className="w-full resize-none rounded-2xl border px-4 py-2.5 text-sm outline-none transition-colors"
            style={{
              backgroundColor: 'var(--color-background)',
              color: 'var(--color-on-surface)',
              borderColor: 'var(--color-outline)',
            }}
          />
        </div>

        <div className="flex items-center gap-2.5">
          {existingRecord && (
            <button
              type="button"
              onClick={() => onSave(null, '')}
              className="flex h-[52px] shrink-0 items-center justify-center gap-1.5 rounded-2xl border px-4 text-sm font-semibold transition-colors whitespace-nowrap"
              style={{
                borderColor: 'var(--color-outline)',
                color: 'var(--color-error)',
              }}
            >
              <Trash2 className="h-[18px] w-[18px] shrink-0" />
              <span>{strings.statusClear}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onSave(selectedStatus ?? DayStatus.WORKED, note)}
            className="h-[52px] flex-1 rounded-2xl px-6 font-display text-base font-bold transition-transform active:scale-[0.98]"
            style={{
              backgroundColor: 'var(--color-primary)',
              color: 'var(--color-on-primary)',
            }}
          >
            {strings.save}
          </button>
        </div>
      </div>
    </div>
  );
};
