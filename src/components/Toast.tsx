import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, XCircle, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastInput {
  type: ToastType;
  text: string;
}

let emit: ((t: ToastInput) => void) | null = null;
const listeners = new Set<(t: ToastInput) => void>();

export function toast(input: ToastInput) {
  listeners.forEach((l) => l(input));
}

const ICONS: Record<ToastType, React.ReactNode> = {
  success: <CheckCircle2 className="w-5 h-5 text-emerald-600" aria-hidden="true" />,
  error: <XCircle className="w-5 h-5 text-rose-600" aria-hidden="true" />,
  info: <Info className="w-5 h-5 text-[#1868DB]" aria-hidden="true" />,
};

export function Toaster() {
  const [item, setItem] = useState<ToastInput | null>(null);

  useEffect(() => {
    const handler = (t: ToastInput) => setItem(t);
    listeners.add(handler);
    emit = handler;
    return () => {
      listeners.delete(handler);
      if (emit === handler) emit = null;
    };
  }, []);

  useEffect(() => {
    if (!item) return;
    const t = window.setTimeout(() => setItem(null), 4200);
    return () => window.clearTimeout(t);
  }, [item]);

  if (!item) return null;

  const close = () => setItem(null);

  return createPortal(
    <div
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[70] w-[calc(100vw-2rem)] max-w-sm px-4"
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center gap-3 bg-white border border-slate-200 rounded-2xl shadow-2xl px-4 py-3.5">
        <span className="shrink-0">{ICONS[item.type]}</span>
        <p className="text-sm text-slate-800 font-medium leading-snug flex-1">{item.text}</p>
        <button
          type="button"
          onClick={close}
          aria-label="Tutup notifikasi"
          className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>,
    document.body
  );
}
