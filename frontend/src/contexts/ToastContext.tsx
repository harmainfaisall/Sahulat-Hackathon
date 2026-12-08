import { useCallback, useState, type ReactNode } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { ToastContext, type ToastMessage } from '@/contexts/contextInstances';
import { cn } from '@/utils/cn';

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      window.setTimeout(() => {
        removeToast(id);
      }, 4500);
    },
    [removeToast]
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0 pointer-events-none"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={cn(
              'pointer-events-auto flex items-start gap-3 rounded-2xl border bg-[#FDFCF8] p-4 shadow-xl animate-fade-up',
              toast.variant === 'success' && 'border-[#0D7A57]/35',
              toast.variant === 'error' && 'border-[#FECACA]',
              toast.variant === 'info' && 'border-[#C7DE8A]'
            )}
          >
            <div className="mt-0.5 shrink-0">
              {toast.variant === 'success' && <CheckCircle2 className="h-5 w-5 text-[#0D7A57]" />}
              {toast.variant === 'error' && <AlertCircle className="h-5 w-5 text-[#991B1B]" />}
              {toast.variant === 'info' && <Info className="h-5 w-5 text-[#0C2E24]" />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#141C19]">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs text-[#5C6963] leading-relaxed">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-full p-1 text-[#5C6963] hover:bg-[#EFEAE0] hover:text-[#141C19] transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
