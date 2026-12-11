// utils/reportHelpers.js

import { formatDate } from './dateHelpers';

export function generateCSV(data, columns) {
  const header = columns.map((c) => c.label).join(',');
  const rows = data.map((row) =>
    columns
      .map((c) => {
        const value = c.accessor(row);
        const str = value === null || value === undefined ? '' : String(value);
        return `"${str.replace(/"/g, '""')}"`;
      })
      .join(',')
  );
  return [header, ...rows].join('\n');
}

export function downloadCSV(content, filename) {
  const BOM = '\uFEFF';
  const blob = new Blob([BOM + content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportRekapCSV(rekapPerKegiatan = []) {
  const columns = [
    { label: 'Nama Kegiatan / Proker', accessor: (r) => r.title || '-' },
    { label: 'Lokasi', accessor: (r) => r.location || '-' },
    { label: 'Status Kegiatan', accessor: (r) => r.statusLabel || r.status || '-' },
    { label: 'Kuota', accessor: (r) => r.quota ?? 0 },
    { label: 'Total Pendaftar', accessor: (r) => r.totalPendaftar ?? 0 },
    { label: 'Menunggu Administrasi', accessor: (r) => r.menungguAdministrasi ?? 0 },
    { label: 'Lolos Administrasi (Menunggu Jadwal)', accessor: (r) => r.lolosAdministrasi ?? 0 },
    { label: 'Tidak Lolos Administrasi', accessor: (r) => r.tidakLolosAdministrasi ?? 0 },
    { label: 'Wawancara Dijadwalkan', accessor: (r) => r.wawancaraDijadwalkan ?? 0 },
    { label: 'Wawancara Selesai', accessor: (r) => r.wawancaraSelesai ?? 0 },
    { label: 'Belum Keputusan Akhir', accessor: (r) => r.belumKeputusanAkhir ?? 0 },
    { label: 'Lolos Seleksi Akhir', accessor: (r) => r.lolosSeleksiAkhir ?? 0 },
    { label: 'Tidak Lolos Seleksi Akhir', accessor: (r) => r.tidakLolosSeleksiAkhir ?? 0 },
    { label: 'Hasil Diumumkan', accessor: (r) => r.hasilDiumumkan ?? 0 },
  ];
  const csv = generateCSV(rekapPerKegiatan, columns);
  downloadCSV(csv, `rekapitulasi-seleksi-uk-psm-${Date.now()}.csv`);
}

export function exportPendaftarCSV(registrations = []) {
  const columns = [
    { label: 'Nama Relawan', accessor: (r) => r.volunteerName || '-' },
    { label: 'Email', accessor: (r) => r.volunteerEmail || '-' },
    { label: 'No HP', accessor: (r) => r.volunteerPhone || '-' },
    { label: 'Keahlian', accessor: (r) => r.volunteerSkills || '-' },
    { label: 'Program Kerja UK-PSM', accessor: (r) => r.eventTitle || '-' },
    { label: 'Divisi / Posisi', accessor: (r) => r.division || '-' },
    { label: 'Tanggal Daftar', accessor: (r) => formatDate(r.appliedAt) },
    { label: 'Status Seleksi', accessor: (r) => r.statusLabel || r.status || '-' },
    { label: 'Jadwal Wawancara', accessor: (r) => r.interviewScheduleText || '-' },
    {
      label: 'Nilai Rata-rata (Skala 5)',
      accessor: (r) =>
        r.interviewScore !== null && r.interviewScore !== undefined ? r.interviewScore : '-',
    },
    { label: 'Keputusan Akhir', accessor: (r) => r.finalDecisionLabel || '-' },
    {
      label: 'Status Pengumuman',
      accessor: (r) => (r.announcementPublished ? 'Diumumkan' : 'Belum Diumumkan'),
    },
  ];
  const csv = generateCSV(registrations, columns);
  downloadCSV(csv, `data-seleksi-uk-psm-${Date.now()}.csv`);
}
