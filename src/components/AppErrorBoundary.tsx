import React from 'react';

interface AppErrorBoundaryState {
  hasError: boolean;
}

export class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  AppErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[100dvh] flex items-center justify-center p-6 bg-[#dde7e0] text-[#1e2422]">
          <div className="max-w-sm w-full rounded-2xl bg-white/90 border border-black/10 p-6 text-center space-y-3 shadow-md">
            <h1 className="text-base font-bold">Ujian Kita - ExamBrowser</h1>
            <p className="text-xs text-[#535e59] leading-relaxed">
              Terjadi kendala saat memuat tampilan. Ketuk tombol di bawah untuk memuat ulang aplikasi.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[44px] rounded-xl bg-[#3f6a58] text-white text-sm font-semibold cursor-pointer"
            >
              Muat Ulang Aplikasi
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
