import React, { useEffect } from 'react';
import { Lock } from 'lucide-react';

interface ExamLockStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ExamLockStatusModal: React.FC<ExamLockStatusModalProps> = ({
  isOpen,
  onClose,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="exam-lock-info-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Status Keamanan Sesi Ujian"
      onClick={onClose}
    >
      <div
        className="exam-lock-info-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 mb-2">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center bg-[var(--accent-soft-tint)] text-[var(--accent-primary)] shrink-0">
            <Lock className="w-4 h-4" />
          </div>
          <div className="font-semibold text-base leading-snug">
            Status Kunci Sesi Ujian
          </div>
        </div>
        <p className="text-sm opacity-85 leading-relaxed mb-4">
          Sesi ujian sedang berjalan. Tekan tombol di bawah untuk kembali mengerjakan soal tanpa mengakhiri ujian.
        </p>
        <button
          type="button"
          onClick={onClose}
          className="exam-lock-info-btn text-sm"
        >
          Kembali ke Soal
        </button>
      </div>
    </div>
  );
};
