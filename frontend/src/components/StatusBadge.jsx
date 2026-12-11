// components/StatusBadge.jsx
import {
  Clock, CheckCircle2, XCircle, Calendar, CheckCheck, FileText, Award,
} from 'lucide-react';

export default function StatusBadge({ status, showIcon = true, size = 'sm' }) {
  if (!status) return null;

  const config = {
    'Menunggu Seleksi Administrasi': {
      bg: 'bg-amber-100 text-amber-900 border border-amber-300',
      icon: Clock,
      label: 'Menunggu Seleksi Administrasi',
    },
    'Lolos Seleksi Administrasi': {
      bg: 'bg-emerald-100 text-emerald-800 border border-emerald-300',
      icon: CheckCircle2,
      label: 'Lolos Seleksi Administrasi',
    },
    'Tidak Lolos Seleksi Administrasi': {
      bg: 'bg-rose-100 text-rose-800 border border-rose-300',
      icon: XCircle,
      label: 'Tidak Lolos Seleksi Administrasi',
    },
    'Menunggu Wawancara': {
      bg: 'bg-sky-100 text-sky-900 border border-sky-300',
      icon: Clock,
      label: 'Menunggu Wawancara',
    },
    'Wawancara Dijadwalkan': {
      bg: 'bg-indigo-100 text-indigo-900 border border-indigo-300',
      icon: Calendar,
      label: 'Wawancara Dijadwalkan',
    },
    'Wawancara Selesai': {
      bg: 'bg-blue-100 text-blue-900 border border-blue-300',
      icon: CheckCheck,
      label: 'Wawancara Selesai',
    },
    'Wawancara Dibatalkan': {
      bg: 'bg-rose-100 text-rose-800 border border-rose-300',
      icon: XCircle,
      label: 'Wawancara Dibatalkan',
    },
    'Lolos Seleksi Akhir': {
      bg: 'bg-emerald-500 text-white font-bold shadow-sm',
      icon: Award,
      label: 'Lolos Seleksi Akhir',
    },
    'Tidak Lolos Seleksi Akhir': {
      bg: 'bg-rose-100 text-rose-800 border border-rose-300',
      icon: XCircle,
      label: 'Tidak Lolos Seleksi Akhir',
    },
    // Fallback status umum
    Menunggu: {
      bg: 'bg-amber-100 text-amber-900 border border-amber-300',
      icon: Clock,
      label: 'Menunggu',
    },
    Diterima: {
      bg: 'bg-emerald-100 text-emerald-800 border border-emerald-300',
      icon: CheckCircle2,
      label: 'Diterima',
    },
    Ditolak: {
      bg: 'bg-rose-100 text-rose-800 border border-rose-300',
      icon: XCircle,
      label: 'Ditolak',
    },
    Selesai: {
      bg: 'bg-gray-100 text-gray-800 border border-gray-300',
      icon: CheckCheck,
      label: 'Selesai',
    },
    DRAFT: {
      bg: 'bg-gray-100 text-gray-700',
      icon: FileText,
      label: 'Draft',
    },
    OPEN: {
      bg: 'bg-amber-100 text-amber-950 border border-amber-400 font-bold',
      icon: CheckCircle2,
      label: 'Dibuka',
    },
    CLOSED: {
      bg: 'bg-orange-100 text-orange-900 border border-orange-300',
      icon: XCircle,
      label: 'Ditutup',
    },
    Draft: {
      bg: 'bg-gray-100 text-gray-700',
      icon: FileText,
      label: 'Draft',
    },
    Dibuka: {
      bg: 'bg-amber-100 text-amber-950 border border-amber-400 font-bold',
      icon: CheckCircle2,
      label: 'Dibuka',
    },
    Ditutup: {
      bg: 'bg-orange-100 text-orange-900 border border-orange-300',
      icon: XCircle,
      label: 'Ditutup',
    },
    Berlangsung: {
      bg: 'bg-purple-100 text-purple-900 border border-purple-300',
      icon: Calendar,
      label: 'Berlangsung',
    },
  };

  const current = config[status] || {
    bg: 'bg-gray-100 text-gray-700',
    icon: FileText,
    label: status,
  };

  const IconComponent = current.icon;
  const paddingCls = size === 'xs' ? 'px-2 py-0.5 text-[11px]' : 'px-3 py-1 text-xs';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold ${paddingCls} ${current.bg}`}
    >
      {showIcon && IconComponent && <IconComponent size={size === 'xs' ? 12 : 14} />}
      <span>{current.label}</span>
    </span>
  );
}
