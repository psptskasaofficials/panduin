import { useCallback, useState } from 'react';
import { Dialog } from './Dialog';
import { X } from 'lucide-react';

export interface ConfirmOptions {
  title?: string;
  message: React.ReactNode;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
}

interface PendingConfirm extends Required<Pick<ConfirmOptions, 'title' | 'message' | 'confirmText' | 'cancelText'>> {
  danger?: boolean;
  resolve: (value: boolean) => void;
}

/**
 * Konfirmasi berdialog (bukan window.confirm) dengan aksesibilitas lengkap:
 * Escape / backdrop menutup sebagai batal, fokus ditangkap, ARIA dialog.
 */
export function useConfirm() {
  const [pending, setPending] = useState<PendingConfirm | null>(null);

  const confirm = useCallback((opts: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      setPending({
        title: opts.title ?? 'Konfirmasi',
        message: opts.message,
        confirmText: opts.confirmText ?? 'Ya, Lanjutkan',
        cancelText: opts.cancelText ?? 'Batal',
        danger: opts.danger ?? false,
        resolve,
      });
    });
  }, []);

  const close = useCallback((value: boolean) => {
    setPending((p) => {
      if (p) p.resolve(value);
      return null;
    });
  }, []);

  const node = pending && (
    <Dialog
      open
      onClose={() => close(false)}
      labelledBy="confirm-dialog-title"
      className="max-w-sm"
    >
      <div className="px-5 py-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
        <h3 id="confirm-dialog-title" className="font-extrabold text-sm text-slate-900">
          {pending.title}
        </h3>
        <button
          type="button"
          onClick={() => close(false)}
          aria-label="Tutup konfirmasi"
          className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/60"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
      <div className="p-5 text-sm text-slate-700 leading-relaxed">{pending.message}</div>
      <div className="px-5 pb-5 flex justify-end gap-2">
        <button
          type="button"
          onClick={() => close(false)}
          className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 font-bold text-slate-600"
        >
          {pending.cancelText}
        </button>
        <button
          type="button"
          onClick={() => close(true)}
          className={`px-4 py-2 rounded-xl font-bold text-white inline-flex items-center gap-1.5 ${
            pending.danger ? 'bg-rose-600 hover:bg-rose-700' : 'bg-[#1868DB] hover:bg-blue-700'
          }`}
        >
          <span>{pending.confirmText}</span>
        </button>
      </div>
    </Dialog>
  );

  return { confirm, node };
}
