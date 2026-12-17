import React from 'react';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';

interface ConfirmActionModalProps {
  open: boolean;
  title: string;
  description: string;
  details?: Array<{ label: string; value: string }>;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmActionModal({
  open,
  title,
  description,
  details,
  confirmLabel,
  cancelLabel = 'Cancel',
  destructive = false,
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmActionModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        className="w-full max-w-md rounded-xl bg-white border border-[#E2E8F0] shadow-xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {destructive ? (
              <AlertTriangle className="w-5 h-5 text-[#D6231F] shrink-0" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-[#0B4A99] shrink-0" />
            )}
            <h2
              id="confirm-dialog-title"
              className="text-base font-bold text-[#0F172A] truncate"
            >
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            aria-label="Close confirmation dialog"
            className="p-1 rounded text-[#64748B] hover:text-[#0F172A] hover:bg-[#F8FAFC] disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-sm text-[#334155] leading-relaxed">{description}</p>

          {details && details.length > 0 && (
            <dl className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-3 space-y-1.5 text-xs">
              {details.map((item) => (
                <div key={item.label} className="flex gap-2">
                  <dt className="font-semibold text-[#64748B] shrink-0">{item.label}:</dt>
                  <dd className="text-[#0F172A] break-all">{item.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>

        <div className="px-5 py-3.5 bg-[#F8FAFC] border-t border-[#E2E8F0] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="px-4 py-2 rounded-lg border border-[#CBD5E1] bg-white text-xs font-semibold text-[#334155] hover:bg-[#F1F5F9] disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={`px-4 py-2 rounded-lg text-xs font-semibold text-white transition-colors disabled:opacity-60 ${
              destructive
                ? 'bg-[#D6231F] hover:bg-[#B11B18]'
                : 'bg-[#1A1A5E] hover:bg-[#0B4A99]'
            }`}
          >
            {busy ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
