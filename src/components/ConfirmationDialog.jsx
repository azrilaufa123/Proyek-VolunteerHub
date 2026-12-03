// components/ConfirmationDialog.jsx
import { Modal, Button } from 'flowbite-react';
import { AlertTriangle } from 'lucide-react';

export default function ConfirmationDialog({
  show,
  onClose,
  onConfirm,
  title = 'Konfirmasi',
  message,
  confirmLabel = 'Ya, Lanjutkan',
  cancelLabel = 'Batal',
  dangerous = false,
}) {
  return (
    <Modal show={show} onClose={onClose} size="md" popup>
      <Modal.Header />
      <Modal.Body>
        <div className="text-center">
          <div className={`mx-auto mb-4 flex items-center justify-center w-14 h-14 rounded-full ${dangerous ? 'bg-red-100' : 'bg-amber-100'}`}>
            <AlertTriangle size={28} className={dangerous ? 'text-red-600' : 'text-amber-600'} />
          </div>
          <h3 className="mb-2 text-lg font-bold text-gray-900">{title}</h3>
          <p className="text-sm text-gray-500 mb-6">{message}</p>
          <div className="flex justify-center gap-3">
            <Button color="gray" onClick={onClose}>
              {cancelLabel}
            </Button>
            <button
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
                dangerous ? 'bg-red-600 hover:bg-red-700 text-white' : 'btn-primary'
              }`}
              onClick={() => { onConfirm(); onClose(); }}
            >
              {confirmLabel}
            </button>
          </div>
        </div>
      </Modal.Body>
    </Modal>
  );
}
