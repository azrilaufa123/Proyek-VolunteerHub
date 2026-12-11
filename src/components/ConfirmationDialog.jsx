// components/ConfirmationDialog.jsx
import { Modal, ModalHeader, ModalBody } from 'flowbite-react';
import { AlertTriangle } from 'lucide-react';

export default function ConfirmationDialog({
  show,
  isOpen,
  onClose,
  onConfirm,
  title = 'Konfirmasi',
  message,
  confirmLabel = 'Ya, Lanjutkan',
  confirmText,
  cancelLabel = 'Batal',
  cancelText,
  dangerous = false,
  disabled = false,
}) {
  const visible = Boolean(show ?? isOpen);

  return (
    <Modal show={visible} onClose={disabled ? undefined : onClose} size="md" popup>
      <ModalHeader className="border-b-0" />
      <ModalBody>
        <div className="text-center">
          <div
            className={`mx-auto mb-4 flex items-center justify-center w-14 h-14 rounded-full border ${
              dangerous
                ? 'bg-rose-50 border-rose-200 text-rose-600'
                : 'bg-amber-50 border-amber-200 text-amber-600'
            }`}
          >
            <AlertTriangle size={28} />
          </div>
          <h3 className="mb-2 text-lg font-extrabold text-gray-900">{title}</h3>
          <p className="text-sm text-gray-600 mb-6 leading-relaxed">{message}</p>
          <div className="flex justify-center gap-3">
            <button
              type="button"
              disabled={disabled}
              onClick={onClose}
              className="btn-secondary text-sm py-2 px-4 disabled:opacity-60"
            >
              {cancelText || cancelLabel}
            </button>
            <button
              type="button"
              disabled={disabled}
              className={`text-sm py-2 px-4 disabled:opacity-60 ${
                dangerous ? 'btn-danger' : 'btn-primary'
              }`}
              onClick={async () => {
                if (onConfirm) await onConfirm();
                if (onClose) onClose();
              }}
            >
              {confirmText || confirmLabel}
            </button>
          </div>
        </div>
      </ModalBody>
    </Modal>
  );
}
