import React, { useRef } from 'react';
import { LogOut } from 'lucide-react';

interface FinishExamActionButtonProps {
  onFinishExam: () => void;
  disabled?: boolean;
  label?: string;
}

export const FinishExamActionButton: React.FC<FinishExamActionButtonProps> = ({
  onFinishExam,
  disabled = false,
  label = 'Selesai',
}) => {
  const lockRef = useRef(false);

  const triggerFinish = (e: React.SyntheticEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (disabled || lockRef.current) return;
    lockRef.current = true;

    try {
      onFinishExam();
    } finally {
      window.setTimeout(() => {
        lockRef.current = false;
      }, 600);
    }
  };

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={triggerFinish}
      onPointerDown={triggerFinish}
      aria-label={label}
      data-testid="btn-selesai-ujian"
      style={{
        position: 'relative',
        zIndex: 9999,
        pointerEvents: 'auto',
        touchAction: 'manipulation',
      }}
      className="exam-finish-action v1110-finish-btn v1110-btn-tone tone-target-btn app-btn-primary btn-press inline-flex min-h-[36px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold tracking-tight whitespace-nowrap select-none"
    >
      <LogOut className="w-3.5 h-3.5 shrink-0" />
      <span>{label}</span>
    </button>
  );
};
