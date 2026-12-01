import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let message = 'Something went wrong while loading your data.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed && parsed.error) {
        message = parsed.error;
      }
    } catch {
      if (error.message) message = error.message;
    }
    return { hasError: true, message };
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('KanjiKaku ErrorBoundary caught error:', error, info);
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#F5EDE0] dark:bg-[#260306] text-[#181A1F] dark:text-[#FBF7F7]">
          <div className="max-w-md w-full rounded-2xl border border-[#DDD2C0] dark:border-[#7A1C26] bg-[#FFFDF9] dark:bg-[#22070A] p-7 text-center shadow-xl flex flex-col gap-4">
            <h1 className="font-serif-editorial text-2xl font-bold">
              Sync or App Error
            </h1>
            <p className="text-sm text-[#5B6472] dark:text-[#DFC2C5] break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="self-center px-5 py-2.5 text-sm font-semibold text-white bg-[#181A1F] dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] rounded-xl cursor-pointer"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
