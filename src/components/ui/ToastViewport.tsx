import React from 'react';
import { AlertCircle, CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import { useStudio } from '../../context/StudioContext';

export function ToastViewport() {
  const { toasts, dismissToast } = useStudio();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="fixed top-20 right-4 sm:right-6 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.tone === 'success'
            ? CheckCircle2
            : toast.tone === 'error'
              ? AlertCircle
              : toast.tone === 'warning'
                ? AlertTriangle
                : Info;
        const accentClass =
          toast.tone === 'success'
            ? 'text-[#5FC99A]'
            : toast.tone === 'error'
              ? 'text-[#ED777F]'
              : toast.tone === 'warning'
                ? 'text-[#E8B65D]'
                : 'text-[#78A9F8]';

        return (
          <div
            key={toast.id}
            role="status"
            className="flex items-start gap-3 rounded-xl border border-white/12 bg-[#11131B] p-4 shadow-2xl"
          >
            <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${accentClass}`} aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#E9E9ED]">{toast.title}</p>
              {toast.description && (
                <p className="mt-1 text-xs leading-relaxed text-[#777B89]">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-lg p-1 text-[#777B89] transition-colors hover:bg-white/5 hover:text-[#E9E9ED]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
