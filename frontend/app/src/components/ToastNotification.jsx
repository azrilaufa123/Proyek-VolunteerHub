// components/ToastNotification.jsx
import { useEffect } from 'react';
import { CheckCircle, XCircle, AlertCircle, X } from 'lucide-react';

export default function ToastNotification({ toasts, removeToast }) {
  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onRemove={removeToast} />
      ))}
    </div>
  );
}

function ToastItem({ toast, onRemove }) {
  useEffect(() => {
    const timer = setTimeout(() => onRemove(toast.id), toast.duration || 4000);
    return () => clearTimeout(timer);
  }, [toast.id, toast.duration, onRemove]);

  const styles = {
    success: { bg: 'bg-green-50 border-green-200', icon: <CheckCircle size={18} className="text-green-600" />, text: 'text-green-800' },
    error: { bg: 'bg-red-50 border-red-200', icon: <XCircle size={18} className="text-red-600" />, text: 'text-red-800' },
    info: { bg: 'bg-amber-50 border-amber-200', icon: <AlertCircle size={18} className="text-amber-600" />, text: 'text-amber-900' },
  };
  const s = styles[toast.type] || styles.info;

  return (
    <div className={`flex items-start gap-3 px-4 py-3 rounded-xl border shadow-md ${s.bg} animate-fade-in`}>
      <div className="flex-shrink-0 mt-0.5">{s.icon}</div>
      <p className={`text-sm font-medium flex-1 ${s.text}`}>{toast.message}</p>
      <button onClick={() => onRemove(toast.id)} className="flex-shrink-0 text-gray-400 hover:text-gray-600">
        <X size={16} />
      </button>
    </div>
  );
}
