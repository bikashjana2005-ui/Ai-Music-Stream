import React, { useEffect } from 'react';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';

interface ToastProps {
  message: string;
  type?: 'success' | 'error' | 'info';
  onClose: () => void;
}

export const Toast: React.FC<ToastProps> = ({ message, type = 'success', onClose }) => {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] flex items-center gap-2.5 px-4 py-3 bg-[var(--m3-inverse-surface)] text-[var(--m3-inverse-on-surface)] rounded-[18px] m3-elevation-3 border border-[var(--m3-outline-variant)] text-xs sm:text-sm font-semibold animate-slide-up max-w-[92vw]"
    >
      {type === 'success' && <CheckCircle2 size={17} className="text-emerald-400 dark:text-emerald-600 shrink-0" />}
      {type === 'error' && <AlertCircle size={17} className="text-rose-400 dark:text-rose-600 shrink-0" />}
      {type === 'info' && <Info size={17} className="text-sky-400 dark:text-sky-600 shrink-0" />}
      <span className="truncate max-w-xs sm:max-w-md">{message}</span>
    </div>
  );
};
