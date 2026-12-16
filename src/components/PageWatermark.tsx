import React from 'react';

export const PageWatermark: React.FC = () => {
  return (
    <footer
      aria-hidden="true"
      className="pt-4 pb-2 flex justify-center select-none pointer-events-none"
    >
      <p className="page-watermark-text text-[11px] font-medium tracking-wide text-[var(--text-muted)]/75 text-center">
        Ujian Kita - ExamBrowser • ©RWNT.DEV
      </p>
    </footer>
  );
};
