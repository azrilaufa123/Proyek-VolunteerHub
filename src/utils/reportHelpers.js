// utils/reportHelpers.js

import { getEvents, getRegistrations, getUsers } from './storage';
import { formatDate } from './dateHelpers';

export function generateCSV(data, columns) {
  const header = columns.map((c) => c.label).join(',');
  const rows = data.map((row) =>
    columns.map((c) => {
      const value = c.accessor(row);
      const str = value === null || value === undefined ? '' : String(value);
      return `"${str.replace(/"/g, '""')}"`;
    }).join(',')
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

export function getRekapitulasi(filterEventId = null, filterKategori = null) {
  const events = getEvents();
  const registrations = getRegistrations();

  let filteredEvents = events;
  if (filterEventId && filterEventId !== 'Semua') {
    filteredEvents = filteredEvents.filter((e) => e.id === filterEventId);
  }
  if (filterKategori && filterKategori !== 'Semua') {
    filteredEvents = filteredEvents.filter((e) => e.kategori === filterKategori);
  }

  const rekapPerKegiatan = filteredEvents.map((event) => {
    const regs = registrations.filter((r) => r.eventId === event.id);
    return {
      eventId: event.id,
      namaKegiatan: event.nama,
      kategori: event.kategori,
      status: event.status,
      totalPendaftar: regs.length,
      menungguAdministrasi: regs.filter(
        (r) => r.statusSeleksi === 'Menunggu Seleksi Administrasi' || r.status === 'Menunggu'
      ).length,
      lolosAdministrasi: regs.filter(
        (r) => r.statusSeleksi === 'Lolos Seleksi Administrasi'
      ).length,
      tidakLolosAdministrasi: regs.filter(
        (r) => r.statusSeleksi === 'Tidak Lolos Seleksi Administrasi'
      ).length,
      wawancaraDijadwalkan: regs.filter(
        (r) => r.statusSeleksi === 'Wawancara Dijadwalkan' || (r.jadwalWawancara && r.jadwalWawancara.statusWawancara === 'Terjadwal')
      ).length,
      wawancaraSelesai: regs.filter(
        (r) => r.statusSeleksi === 'Wawancara Selesai' || (r.jadwalWawancara && r.jadwalWawancara.statusWawancara === 'Selesai')
      ).length,
      lolosSeleksiAkhir: regs.filter(
        (r) => r.statusSeleksi === 'Lolos Seleksi Akhir' || (r.keputusanAkhir && r.keputusanAkhir.keputusan === 'Lolos Seleksi Akhir')
      ).length,
      tidakLolosSeleksiAkhir: regs.filter(
        (r) => r.statusSeleksi === 'Tidak Lolos Seleksi Akhir' || (r.keputusanAkhir && r.keputusanAkhir.keputusan === 'Tidak Lolos Seleksi Akhir')
      ).length,
      hasilDiumumkan: regs.filter(
        (r) => r.pengumuman && r.pengumuman.dipublikasikan
      ).length,
      partisipasiSelesai: regs.filter((r) => r.partisipasiSelesai).length,
    };
  });

  const totalRegs = registrations.filter((r) =>
    filteredEvents.some((e) => e.id === r.eventId)
  );

  const ringkasan = {
    totalKegiatan: filteredEvents.length,
    totalPendaftaran: totalRegs.length,
    menungguAdministrasi: totalRegs.filter(
      (r) => r.statusSeleksi === 'Menunggu Seleksi Administrasi' || r.status === 'Menunggu'
    ).length,
    lolosAdministrasi: totalRegs.filter(
      (r) => r.statusSeleksi === 'Lolos Seleksi Administrasi'
    ).length,
    tidakLolosAdministrasi: totalRegs.filter(
      (r) => r.statusSeleksi === 'Tidak Lolos Seleksi Administrasi'
    ).length,
    wawancaraDijadwalkan: totalRegs.filter(
      (r) => r.statusSeleksi === 'Wawancara Dijadwalkan' || (r.jadwalWawancara && r.jadwalWawancara.statusWawancara === 'Terjadwal')
    ).length,
    wawancaraSelesai: totalRegs.filter(
      (r) => r.statusSeleksi === 'Wawancara Selesai' || (r.jadwalWawancara && r.jadwalWawancara.statusWawancara === 'Selesai')
    ).length,
    lolosSeleksiAkhir: totalRegs.filter(
      (r) => r.statusSeleksi === 'Lolos Seleksi Akhir' || (r.keputusanAkhir && r.keputusanAkhir.keputusan === 'Lolos Seleksi Akhir')
    ).length,
    tidakLolosSeleksiAkhir: totalRegs.filter(
      (r) => r.statusSeleksi === 'Tidak Lolos Seleksi Akhir' || (r.keputusanAkhir && r.keputusanAkhir.keputusan === 'Tidak Lolos Seleksi Akhir')
    ).length,
    hasilDiumumkan: totalRegs.filter(
      (r) => r.pengumuman && r.pengumuman.dipublikasikan
    ).length,
    partisipasiSelesai: totalRegs.filter((r) => r.partisipasiSelesai).length,
  };

  return { ringkasan, rekapPerKegiatan };
}

export function exportRekapCSV(rekapPerKegiatan) {
  const columns = [
    { label: 'Nama Kegiatan / Proker', accessor: (r) => r.namaKegiatan },
    { label: 'Kategori', accessor: (r) => r.kategori },
    { label: 'Status Kegiatan', accessor: (r) => r.status },
    { label: 'Total Pendaftar', accessor: (r) => r.totalPendaftar },
    { label: 'Menunggu Administrasi', accessor: (r) => r.menungguAdministrasi },
    { label: 'Lolos Administrasi', accessor: (r) => r.lolosAdministrasi },
    { label: 'Tidak Lolos Administrasi', accessor: (r) => r.tidakLolosAdministrasi },
    { label: 'Wawancara Dijadwalkan', accessor: (r) => r.wawancaraDijadwalkan },
    { label: 'Wawancara Selesai', accessor: (r) => r.wawancaraSelesai },
    { label: 'Lolos Seleksi Akhir', accessor: (r) => r.lolosSeleksiAkhir },
    { label: 'Tidak Lolos Seleksi Akhir', accessor: (r) => r.tidakLolosSeleksiAkhir },
    { label: 'Hasil Diumumkan', accessor: (r) => r.hasilDiumumkan },
  ];
  const csv = generateCSV(rekapPerKegiatan, columns);
  downloadCSV(csv, `rekapitulasi-seleksi-uk-psm-${Date.now()}.csv`);
}

export function exportPendaftarCSV(registrations) {
  const users = getUsers();
  const events = getEvents();
  const columns = [
    { label: 'Nama Relawan', accessor: (r) => users.find((u) => u.id === r.userId)?.nama || '-' },
    { label: 'NIM', accessor: (r) => users.find((u) => u.id === r.userId)?.nim || '-' },
    { label: 'Jurusan', accessor: (r) => users.find((u) => u.id === r.userId)?.jurusan || '-' },
    { label: 'Email', accessor: (r) => users.find((u) => u.id === r.userId)?.email || '-' },
    { label: 'No HP', accessor: (r) => users.find((u) => u.id === r.userId)?.noHp || '-' },
    { label: 'Program Kerja UK-PSM', accessor: (r) => events.find((e) => e.id === r.eventId)?.nama || '-' },
    { label: 'Divisi / Posisi', accessor: (r) => r.divisi || r.peranVolunteer || '-' },
    { label: 'Tanggal Daftar', accessor: (r) => formatDate(r.tanggalDaftar) },
    { label: 'Status Seleksi', accessor: (r) => r.statusSeleksi || r.status },
    { label: 'Jadwal Wawancara', accessor: (r) => r.jadwalWawancara ? `${r.jadwalWawancara.tanggal} (${r.jadwalWawancara.waktuMulai}-${r.jadwalWawancara.waktuSelesai})` : '-' },
    { label: 'Nilai Rata-rata', accessor: (r) => r.penilaianWawancara ? r.penilaianWawancara.nilaiRataRata : '-' },
    { label: 'Keputusan Akhir', accessor: (r) => r.keputusanAkhir ? r.keputusanAkhir.keputusan : '-' },
    { label: 'Status Pengumuman', accessor: (r) => r.pengumuman?.dipublikasikan ? 'Diumumkan' : 'Belum Diumumkan' },
  ];
  const csv = generateCSV(registrations, columns);
  downloadCSV(csv, `data-seleksi-uk-psm-${Date.now()}.csv`);
}
