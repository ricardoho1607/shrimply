"use client";

import AccessibleDialog from './AccessibleDialog';
import { Loader2 } from 'lucide-react';
import styles from './ConfirmationModal.module.css';

interface ConfirmationModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  confirmText?: string;
  cancelText?: string;
  isDanger?: boolean;
  isLoading?: boolean;
  hideCancel?: boolean;
}

export default function ConfirmationModal({
  isOpen,
  title,
  message,
  onConfirm,
  onCancel,
  confirmText = "Confirm",
  cancelText = "Cancel",
  isDanger = true,
  isLoading = false,
  hideCancel = false
}: ConfirmationModalProps) {
  if (!isOpen) return null;

  return (
    <AccessibleDialog
      title={title || "Notification"}
      onClose={onCancel}
      busy={isLoading}
      className={styles.dialog}
      style={{
        position: 'fixed',
        inset: 0,
        margin: 'auto',
        width: 'calc(100% - 48px)',
        maxWidth: '440px',
        height: 'fit-content',
        maxHeight: 'calc(100dvh - 48px)',
        padding: 0,
      }}
    >
      <div style={{ padding: '32px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px' }}>
        <div>
          {title && <h3 style={{ fontSize: '20px', fontWeight: 600, marginBottom: '8px' }}>{title}</h3>}
          <p style={{ color: 'var(--text-muted)', fontSize: '14px', lineHeight: 1.6, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{message}</p>
        </div>

        <div style={{ display: 'flex', gap: '12px', width: '100%', marginTop: '8px' }}>
          {!hideCancel && <button
            onClick={onCancel}
            disabled={isLoading}
            style={{
              flex: 1, padding: '12px', borderRadius: '12px', border: '1px solid var(--border)',
              background: 'transparent', fontWeight: 600, cursor: 'pointer', fontSize: '14px'
            }}
          >
            {cancelText}
          </button>}
          <button
            onClick={onConfirm}
            disabled={isLoading}
            style={{
              flex: 1, padding: '12px', borderRadius: '12px', border: 'none',
              background: isDanger ? '#EF4444' : 'var(--primary)', color: '#FFF',
              fontWeight: 600, cursor: 'pointer', fontSize: '14px',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px'
            }}
          >
            {isLoading ? <Loader2 className="animate-spin" size={18} /> : confirmText}
          </button>
        </div>
      </div>
    </AccessibleDialog>
  );
}
