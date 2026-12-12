import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

export default function ModalDialog({
  open,
  onClose,
  titleId,
  title,
  subtitle,
  badge,
  wide = false,
  children,
  footer
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose?.();
    };

    dialog.addEventListener('close', handleClose);

    // Fallback light dismiss when closedby="any" is unsupported
    let pressedOutside = false;
    const isOutside = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    const onPointerDown = (e) => {
      if (!('closedBy' in HTMLDialogElement.prototype)) {
        pressedOutside = isOutside(e);
      }
    };

    const onPointerUp = (e) => {
      if (!('closedBy' in HTMLDialogElement.prototype) && pressedOutside && isOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);

    return () => {
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, [onClose]);

  return (
    <dialog
      ref={dialogRef}
      className={`core-dialog ${wide ? 'core-dialog--wide' : ''}`}
      aria-labelledby={titleId}
      closedby="any"
    >
      <div
        style={{
          padding: '16px 20px',
          borderBottom: '1px solid var(--border-subtle)',
          background: '#F8FAFC',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <h1
              id={titleId}
              style={{
                margin: 0,
                fontSize: 16,
                fontWeight: 700,
                fontFamily: 'var(--font-display)',
                color: 'var(--text-primary)'
              }}
            >
              {title}
            </h1>
            {badge}
          </div>
          {subtitle && (
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
              {subtitle}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close dialog"
          style={{
            width: 30,
            height: 30,
            borderRadius: '50%',
            border: '1px solid var(--border-default)',
            background: '#FFFFFF',
            color: 'var(--text-secondary)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            flexShrink: 0
          }}
        >
          <X size={15} />
        </button>
      </div>

      <div style={{ padding: '18px 20px', overflowY: 'auto', flex: 1 }}>{children}</div>

      {footer && (
        <div
          style={{
            padding: '14px 20px',
            borderTop: '1px solid var(--border-subtle)',
            background: '#F8FAFC'
          }}
        >
          {footer}
        </div>
      )}
    </dialog>
  );
}
