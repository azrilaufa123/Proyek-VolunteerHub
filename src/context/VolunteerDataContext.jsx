// context/VolunteerDataContext.jsx
import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import {
  initializeData,
  getEvents,
  getRegistrations,
  getUsers,
  getEventById,
  getRegistrationsByUser,
  getRegistrationsByEvent,
  getUserEventRegistration,
  addRegistration,
  updateRegistration,
  addEvent,
  updateEvent,
  deleteEvent,
  getStatistik,
  isJadwalBentrok,
} from '../utils/storage';
import { generateId, isPendaftaranTerbuka } from '../utils/dateHelpers';

const VolunteerDataContext = createContext(null);

export function VolunteerDataProvider({ children }) {
  const [refreshTick, setRefreshTick] = useState(0);

  const refresh = useCallback(() => setRefreshTick((t) => t + 1), []);

  useEffect(() => {
    initializeData();
    refresh();
  }, [refresh]);

  // Getters — always read fresh from storage
  const events = useCallback(() => getEvents(), [refreshTick]);
  const registrations = useCallback(() => getRegistrations(), [refreshTick]);
  const users = useCallback(() => getUsers(), [refreshTick]);
  const statistik = useCallback((filterEventId) => getStatistik(filterEventId), [refreshTick]);

  // 1. Pendaftaran Volunteer Baru oleh Relawan
  function daftarKegiatan(userId, eventId, divisi, alasanMendaftar = '') {
    const event = getEventById(eventId);
    if (!event) return { success: false, message: 'Program kerja tidak ditemukan.' };
    if (!isPendaftaranTerbuka(event)) {
      return { success: false, message: 'Pendaftaran untuk program kerja ini sudah ditutup.' };
    }
    const existing = getUserEventRegistration(userId, eventId);
    if (existing) {
      return { success: false, message: 'Anda sudah pernah mendaftar pada program kerja ini.' };
    }

    const now = new Date().toISOString();
    const reg = {
      id: generateId('reg'),
      userId,
      eventId,
      tanggalDaftar: now,
      divisi: divisi || 'Acara',
      peranVolunteer: divisi || 'Acara',
      alasanMendaftar: alasanMendaftar || '',
      status: 'Menunggu',
      statusSeleksi: 'Menunggu Seleksi Administrasi',
      tahapSeleksi: 'administrasi',
      catatanAdministrasi: '',
      tanggalSeleksiAdministrasi: null,
      jadwalWawancara: null,
      penilaianWawancara: null,
      keputusanAkhir: null,
      pengumuman: {
        dipublikasikan: false,
        tanggalPublikasi: null,
      },
      riwayatTahapan: [
        {
          tahap: 'Pendaftaran Berhasil',
          waktu: now,
          status: 'Menunggu Seleksi Administrasi',
          keterangan: 'Pendaftaran volunteer berhasil diajukan dan menunggu peninjauan administrasi panitia UK-PSM.',
        },
      ],
      catatan: '',
      partisipasiSelesai: false,
    };

    addRegistration(reg);
    refresh();
    return { success: true, registration: reg };
  }

  // 2. Seleksi Administrasi oleh Admin UK-PSM
  function seleksiAdministrasi(regId, lolos, catatan = '') {
    const reg = getRegistrations().find((r) => r.id === regId);
    if (!reg) return { success: false, message: 'Data pendaftar tidak ditemukan.' };

    const now = new Date().toISOString();
    const statusBaru = lolos ? 'Lolos Seleksi Administrasi' : 'Tidak Lolos Seleksi Administrasi';
    const generalStatus = lolos ? 'Menunggu' : 'Ditolak';

    const riwayat = Array.isArray(reg.riwayatTahapan) ? [...reg.riwayatTahapan] : [];
    riwayat.push({
      tahap: 'Seleksi Administrasi',
      waktu: now,
      status: statusBaru,
      keterangan: lolos
        ? (catatan || 'Kualifikasi berkas pendaftar memenuhi syarat administrasi panitia UK-PSM.')
        : (catatan || 'Kualifikasi berkas belum memenuhi kriteria administrasi kepanitiaan.'),
    });

    // Jika tidak lolos, buat catatan dan keputusan akhir langsung
    const keputusanAkhir = !lolos
      ? {
        keputusan: 'Tidak Lolos Seleksi Administrasi',
        catatanUntukRelawan: catatan || 'Kualifikasi berkas belum memenuhi persyaratan administrasi divisi yang dipilih.',
        ditetapkanPada: now,
      }
      : reg.keputusanAkhir;

    const pengumuman = !lolos
      ? {
        dipublikasikan: true, // Keputusan tidak lolos administrasi langsung diumumkan
        tanggalPublikasi: now,
      }
      : reg.pengumuman;

    const updated = {
      ...reg,
      status: generalStatus,
      statusSeleksi: statusBaru,
      tahapSeleksi: lolos ? 'wawancara' : 'administrasi',
      catatanAdministrasi: catatan,
      tanggalSeleksiAdministrasi: now,
      keputusanAkhir,
      pengumuman,
      riwayatTahapan: riwayat,
    };

    updateRegistration(updated);
    refresh();
    return { success: true, registration: updated };
  }

  // 3. Penjadwalan Wawancara oleh Admin UK-PSM
  function simpanJadwalWawancara(regId, jadwalData) {
    const reg = getRegistrations().find((r) => r.id === regId);
    if (!reg) return { success: false, message: 'Data pendaftar tidak ditemukan.' };

    // Validasi syarat lolos administrasi
    if (
      reg.statusSeleksi === 'Tidak Lolos Seleksi Administrasi' ||
      reg.statusSeleksi === 'Menunggu Seleksi Administrasi'
    ) {
      return {
        success: false,
        message: 'Hanya pendaftar yang lolos seleksi administrasi yang dapat dijadwalkan wawancara.',
      };
    }

    // Validasi bentrok waktu
    if (isJadwalBentrok(jadwalData.tanggal, jadwalData.waktuMulai, jadwalData.waktuSelesai, regId)) {
      return {
        success: false,
        message: 'Waktu wawancara bentrok dengan jadwal kandidat lain pada tanggal dan jam tersebut.',
      };
    }

    const now = new Date().toISOString();
    const isReschedule = Boolean(reg.jadwalWawancara);

    const jadwal = {
      id: reg.jadwalWawancara?.id || generateId('sch'),
      tanggal: jadwalData.tanggal,
      waktuMulai: jadwalData.waktuMulai,
      waktuSelesai: jadwalData.waktuSelesai,
      metode: jadwalData.metode,
      lokasi: jadwalData.metode === 'Tatap Muka' ? jadwalData.lokasi : '',
      tautanRapat: jadwalData.metode === 'Daring' ? jadwalData.tautanRapat : '',
      catatan: jadwalData.catatan || '',
      statusWawancara: 'Terjadwal',
      createdAt: reg.jadwalWawancara?.createdAt || now,
      updatedAt: now,
    };

    const riwayat = Array.isArray(reg.riwayatTahapan) ? [...reg.riwayatTahapan] : [];
    riwayat.push({
      tahap: isReschedule ? 'Perubahan Jadwal Wawancara' : 'Penjadwalan Wawancara',
      waktu: now,
      status: 'Wawancara Dijadwalkan',
      keterangan: `Sesi wawancara (${jadwal.metode}) dijadwalkan pada ${jadwal.tanggal} pukul ${jadwal.waktuMulai}-${jadwal.waktuSelesai} WIB.`,
    });

    const updated = {
      ...reg,
      statusSeleksi: 'Wawancara Dijadwalkan',
      tahapSeleksi: 'wawancara',
      jadwalWawancara: jadwal,
      riwayatTahapan: riwayat,
    };

    updateRegistration(updated);
    refresh();
    return { success: true, registration: updated };
  }

  // 4. Menandai Wawancara Selesai
  function selesaikanWawancara(regId, catatanPelaksanaan = '') {
    const reg = getRegistrations().find((r) => r.id === regId);
    if (!reg) return { success: false, message: 'Data pendaftar tidak ditemukan.' };
    if (!reg.jadwalWawancara) {
      return { success: false, message: 'Pendaftar belum memiliki jadwal wawancara.' };
    }

    const now = new Date().toISOString();
    const jadwal = {
      ...reg.jadwalWawancara,
      statusWawancara: 'Selesai',
      updatedAt: now,
    };

    const riwayat = Array.isArray(reg.riwayatTahapan) ? [...reg.riwayatTahapan] : [];
    riwayat.push({
      tahap: 'Pelaksanaan Wawancara Selesai',
      waktu: now,
      status: 'Wawancara Selesai',
      keterangan: catatanPelaksanaan || 'Sesi wawancara bersama tim penguji UK-PSM telah selesai dilaksanakan.',
    });

    const updated = {
      ...reg,
      statusSeleksi: 'Wawancara Selesai',
      jadwalWawancara: jadwal,
      riwayatTahapan: riwayat,
    };

    updateRegistration(updated);
    refresh();
    return { success: true, registration: updated };
  }

  // 5. Penilaian Wawancara oleh Admin UK-PSM (Internal, Rahasia)
  function simpanPenilaianWawancara(regId, nilaiData) {
    const reg = getRegistrations().find((r) => r.id === regId);
    if (!reg) return { success: false, message: 'Data pendaftar tidak ditemukan.' };
    if (!reg.jadwalWawancara || reg.jadwalWawancara.statusWawancara !== 'Selesai') {
      return {
        success: false,
        message: 'Penilaian hanya dapat diberikan setelah sesi wawancara berstatus Selesai.',
      };
    }

    const m = Number(nilaiData.motivasi);
    const k = Number(nilaiData.komunikasi);
    const ks = Number(nilaiData.kerjaSama);
    const km = Number(nilaiData.komitmen);
    const kmb = Number(nilaiData.kesesuaianMinat);

    const nilaiTotal = m + k + ks + km + kmb;
    const nilaiRataRata = parseFloat((nilaiTotal / 5).toFixed(1));

    const penilaian = {
      id: reg.penilaianWawancara?.id || generateId('eval'),
      motivasi: m,
      komunikasi: k,
      kerjaSama: ks,
      komitmen: km,
      kesesuaianMinat: kmb,
      nilaiTotal,
      nilaiRataRata,
      catatanPenilai: nilaiData.catatanPenilai || '',
      statusPenilaian: 'Sudah Dinilai',
      dinilaiPada: new Date().toISOString(),
    };

    const updated = {
      ...reg,
      penilaianWawancara: penilaian,
    };

    updateRegistration(updated);
    refresh();
    return { success: true, registration: updated };
  }

  // 6. Penetapan Keputusan Seleksi Akhir oleh Admin UK-PSM
  function tetapkanKeputusanAkhir(regId, statusBaru, catatanUntukRelawan = '') {
    const reg = getRegistrations().find((r) => r.id === regId);
    if (!reg) return { success: false, message: 'Data pendaftar tidak ditemukan.' };

    // Validasi: Wajib sudah wawancara dan dinilai
    if (!reg.penilaianWawancara || reg.penilaianWawancara.statusPenilaian !== 'Sudah Dinilai') {
      return {
        success: false,
        message: 'Keputusan akhir hanya dapat ditetapkan setelah kandidat diwawancarai dan dinilai secara lengkap.',
      };
    }

    if (statusBaru === 'Lolos Seleksi Akhir') {
      const event = getEventById(reg.eventId);
      if (event) {
        const accepted = getRegistrationsByEvent(reg.eventId).filter(
          (r) => r.statusSeleksi === 'Lolos Seleksi Akhir' && r.id !== regId
        ).length;
        if (accepted >= event.kuota) {
          return { success: false, message: 'Kuota penerimaan volunteer untuk program kerja ini sudah penuh.' };
        }
      }
    }

    const now = new Date().toISOString();
    const generalStatus = statusBaru === 'Lolos Seleksi Akhir' ? 'Diterima' : 'Ditolak';

    const keputusanAkhir = {
      keputusan: statusBaru,
      catatanUntukRelawan: catatanUntukRelawan || (
        statusBaru === 'Lolos Seleksi Akhir'
          ? 'Selamat! Anda dinyatakan lolos seleksi volunteer kepanitiaan UK-PSM.'
          : 'Terima kasih atas partisipasi Anda dalam rangkaian seleksi UK-PSM.'
      ),
      ditetapkanPada: now,
    };

    // Tetap jaga status publikasi (default false jika belum pernah diumumkan)
    const pengumuman = reg.pengumuman || { dipublikasikan: false, tanggalPublikasi: null };

    const updated = {
      ...reg,
      status: generalStatus,
      statusSeleksi: statusBaru,
      tahapSeleksi: 'selesai',
      keputusanAkhir,
      pengumuman,
    };

    updateRegistration(updated);
    refresh();
    return { success: true, registration: updated };
  }

  // 7. Pengumuman Hasil Seleksi: Publikasi ke Relawan
  function publikasikanPengumuman(eventId, regIds = null) {
    const now = new Date().toISOString();
    const allRegs = getRegistrations();

    let updatedCount = 0;
    const nextRegs = allRegs.map((reg) => {
      // Filter berdasarkan eventId dan regIds
      if (reg.eventId !== eventId) return reg;
      if (regIds && !regIds.includes(reg.id)) return reg;

      // Hanya kandidat yang sudah memiliki keputusan akhir yang dapat dipublikasikan
      if (!reg.keputusanAkhir) return reg;

      const riwayat = Array.isArray(reg.riwayatTahapan) ? [...reg.riwayatTahapan] : [];
      if (!riwayat.some((r) => r.tahap === 'Pengumuman Hasil Seleksi')) {
        riwayat.push({
          tahap: 'Pengumuman Hasil Seleksi',
          waktu: now,
          status: reg.statusSeleksi,
          keterangan: `Keputusan seleksi resmi dipublikasikan oleh panitia UK-PSM: ${reg.keputusanAkhir.keputusan}.`,
        });
      }

      updatedCount++;
      return {
        ...reg,
        pengumuman: {
          dipublikasikan: true,
          tanggalPublikasi: now,
        },
        riwayatTahapan: riwayat,
      };
    });

    if (updatedCount === 0) {
      return {
        success: false,
        message: 'Tidak ada kandidat dengan keputusan akhir tersimpan yang dapat dipublikasikan.',
      };
    }

    localStorage.setItem('vh_registrations', JSON.stringify(nextRegs));
    refresh();
    return { success: true, updatedCount };
  }

  // Batalkan publikasi pengumuman (jika panitia perlu revisi)
  function batalkanPublikasiPengumuman(eventId, regIds = null) {
    const allRegs = getRegistrations();
    const nextRegs = allRegs.map((reg) => {
      if (reg.eventId !== eventId) return reg;
      if (regIds && !regIds.includes(reg.id)) return reg;
      return {
        ...reg,
        pengumuman: {
          dipublikasikan: false,
          tanggalPublikasi: null,
        },
      };
    });
    localStorage.setItem('vh_registrations', JSON.stringify(nextRegs));
    refresh();
    return { success: true };
  }

  // Koordinator: terima/tolak pendaftar (kompatibilitas lama)
  function ubahStatusPendaftaran(regId, statusBaru, catatan = '') {
    const reg = getRegistrations().find((r) => r.id === regId);
    if (!reg) return { success: false, message: 'Pendaftaran tidak ditemukan.' };

    if (statusBaru === 'Diterima') {
      return tetapkanKeputusanAkhir(regId, 'Lolos Seleksi Akhir', catatan);
    } else if (statusBaru === 'Ditolak') {
      return seleksiAdministrasi(regId, false, catatan);
    }

    updateRegistration({ ...reg, status: statusBaru, catatan });
    refresh();
    return { success: true };
  }

  // Koordinator: catat partisipasi selesai
  function tandaiPartisipasiSelesai(regId, catatan = '') {
    const reg = getRegistrations().find((r) => r.id === regId);
    if (!reg) return { success: false, message: 'Pendaftaran tidak ditemukan.' };
    if (reg.status !== 'Diterima' && reg.statusSeleksi !== 'Lolos Seleksi Akhir') {
      return { success: false, message: 'Hanya relawan berstatus Lolos / Diterima yang bisa ditandai selesai.' };
    }
    updateRegistration({
      ...reg,
      partisipasiSelesai: true,
      status: 'Selesai',
      catatan: catatan || 'Partisipasi kepanitiaan telah selesai dan diverifikasi panitia.',
    });
    refresh();
    return { success: true };
  }

  // Koordinator: kelola kegiatan
  function buatKegiatan(data) {
    const event = { ...data, id: generateId('event'), createdAt: new Date().toISOString() };
    addEvent(event);
    refresh();
    return { success: true, event };
  }

  function editKegiatan(data) {
    updateEvent(data);
    refresh();
    return { success: true };
  }

  function hapusKegiatan(eventId) {
    deleteEvent(eventId);
    refresh();
    return { success: true };
  }

  function ubahStatusKegiatan(eventId, statusBaru) {
    const event = getEventById(eventId);
    if (!event) return { success: false, message: 'Program kerja tidak ditemukan.' };
    updateEvent({ ...event, status: statusBaru });
    refresh();
    return { success: true };
  }

  return (
    <VolunteerDataContext.Provider
      value={{
        events,
        registrations,
        users,
        statistik,
        refresh,
        daftarKegiatan,
        seleksiAdministrasi,
        simpanJadwalWawancara,
        selesaikanWawancara,
        simpanPenilaianWawancara,
        tetapkanKeputusanAkhir,
        publikasikanPengumuman,
        batalkanPublikasiPengumuman,
        ubahStatusPendaftaran,
        tandaiPartisipasiSelesai,
        buatKegiatan,
        editKegiatan,
        hapusKegiatan,
        ubahStatusKegiatan,
        getEventById,
        getRegistrationsByUser,
        getRegistrationsByEvent,
        getUserEventRegistration,
      }}
    >
      {children}
    </VolunteerDataContext.Provider>
  );
}

export function useVolunteerData() {
  const ctx = useContext(VolunteerDataContext);
  if (!ctx) throw new Error('useVolunteerData harus digunakan di dalam VolunteerDataProvider');
  return ctx;
}
