// utils/dateHelpers.js

export function formatDate(dateStr) {
  if (!dateStr) return '-';
  const date = new Date(dateStr);
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function formatDateTime(dateStr) {
  if (!dateStr) return '-';
  const date = new Date(dateStr);
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateInput(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function isPendaftaranTerbuka(event) {
  if (!event) return false;
  if (event.status !== 'Dibuka') return false;
  const now = new Date();
  const batas = new Date(event.batasAkhirPendaftaran);
  return now <= batas;
}

export function isPendaftaranTertutup(event) {
  return !isPendaftaranTerbuka(event);
}

export function getSisaHari(dateStr) {
  if (!dateStr) return null;
  const now = new Date();
  const target = new Date(dateStr);
  const diff = target - now;
  if (diff < 0) return -1;
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function formatSisaHari(dateStr) {
  const sisa = getSisaHari(dateStr);
  if (sisa === null) return '';
  if (sisa < 0) return 'Sudah berakhir';
  if (sisa === 0) return 'Hari ini';
  return `${sisa} hari lagi`;
}

export function generateId(prefix = 'id') {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}
