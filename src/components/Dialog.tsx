import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  /** id elemen judul di dalam dialog (untuk aria-labelledby). */
  labelledBy?: string;
  /** Nama dialog jika tidak memakai aria-labelledby. */
  ariaLabel?: string;
  /** Panel bawah (mobile) atau tengah layar. */
  align?: 'center' | 'sheet';
  className?: string;
}

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

/**
 * Dialog aksesibel: focus trap, Escape untuk menutup, klik backdrop,
 * scroll body dikunci, dan fokus dikembalikan ke pemicu setelah ditutup.
 */
export function Dialog({
  open,
  onClose,
  children,
  labelledBy,
  ariaLabel,
  align = 'center',
  className = '',
}: DialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const bodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusables = () => {
      const panel = panelRef.current;
      if (!panel) return [] as HTMLElement[];
      return Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        (el) => el.offsetParent !== null || el === document.activeElement
      );
    };

    // Fokus awal: field pertama, lalu tombol pertama, lalu panel.
    const panel = panelRef.current;
    const firstField = panel?.querySelector<HTMLElement>('input, select, textarea');
    const initialTarget = firstField || focusables()[0] || panel;
    initialTarget?.focus({ preventScroll: true });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const items = focusables();
      if (items.length === 0) {
        event.preventDefault();
        panelRef.current?.focus({ preventScroll: true });
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      document.body.style.overflow = bodyOverflow;
      previouslyFocused?.focus?.({ preventScroll: true });
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div
      className={`fixed inset-0 z-50 flex justify-center bg-slate-900/50 backdrop-blur-[2px] ${
        align === 'sheet' ? 'items-end sm:items-center p-0 sm:p-4' : 'items-center p-4'
      }`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCloseRef.current();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-label={labelledBy ? undefined : ariaLabel}
        tabIndex={-1}
        className={`w-full bg-white border border-slate-200 shadow-2xl outline-none max-h-[92dvh] overflow-y-auto ${
          align === 'sheet' ? 'rounded-t-3xl sm:rounded-3xl' : 'rounded-3xl'
        } ${className}`}
      >
        {children}
      </div>
    </div>,
    document.body
  );
}
