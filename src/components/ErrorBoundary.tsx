import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    console.error('Application Error:', error.message);
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div
          className="flex min-h-dvh flex-col items-center justify-center p-6 text-center"
          style={{
            backgroundColor: 'var(--color-background)',
            color: 'var(--color-on-surface)',
          }}
        >
          <h1 className="font-display text-xl font-bold">SIRAJ DZ</h1>
          <p className="mt-2 text-sm" style={{ color: 'var(--color-on-surface-muted)' }}>
            حدث خطأ غير متوقع. يرجى إعادة تحميل الصفحة.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 min-h-[44px] rounded-xl px-6 py-2 text-sm font-bold"
            style={{
              backgroundColor: 'var(--color-primary)',
              color: 'var(--color-on-primary)',
            }}
          >
            إعادة التحميل
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
