// utils/storage.js
// Utilitas penyimpanan data simulasi menggunakan localStorage dengan migrasi data seleksi UK-PSM

import { SEED_USERS, SEED_EVENTS, SEED_REGISTRATIONS } from '../data/seedData';

const KEYS = {
  USERS: 'vh_users',
  EVENTS: 'vh_events',
  REGISTRATIONS: 'vh_registrations',
  CURRENT_USER: 'vh_current_user',
  INITIALIZED: 'vh_initialized',
  SCHEMA_VERSION: 'vh_schema_version',
};

const CURRENT_SCHEMA = 4; // Versi 4: Inisialisasi sinkron + sinkronisasi jadwal kegiatan aktif UK-PSM

// Migrasi data pendaftaran yang tersimpan di localStorage agar kompatibel dengan skema seleksi UK-PSM
function migrateRegistrations(regs) {
  if (!Array.isArray(regs)) return [];
  return regs.map((reg) => {
    // Map status lama ke status seleksi baru jika belum ada
    let statusSeleksi = reg.statusSeleksi;
    if (!statusSeleksi) {
      if (reg.status === 'Diterima') statusSeleksi = 'Lolos Seleksi Akhir';
      else if (reg.status === 'Ditolak') statusSeleksi = 'Tidak Lolos Seleksi Administrasi';
      else if (reg.status === 'Selesai') statusSeleksi = 'Lolos Seleksi Akhir';
      else statusSeleksi = 'Menunggu Seleksi Administrasi';
    }

    const divisi = reg.divisi || reg.peranVolunteer || 'Acara';
    const jadwalWawancara = reg.jadwalWawancara || null;
    const penilaianWawancara = reg.penilaianWawancara || null;
    const keputusanAkhir = reg.keputusanAkhir || null;
    const pengumuman = reg.pengumuman || {
      dipublikasikan: reg.status === 'Diterima' || reg.status === 'Selesai',
      tanggalPublikasi: reg.status === 'Diterima' ? reg.tanggalDaftar : null,
    };

    const riwayatTahapan = Array.isArray(reg.riwayatTahapan) && reg.riwayatTahapan.length > 0
      ? reg.riwayatTahapan
      : [
          {
            tahap: 'Pendaftaran Berhasil',
            waktu: reg.tanggalDaftar || new Date().toISOString(),
            status: 'Menunggu Seleksi Administrasi',
            keterangan: 'Pendaftaran volunteer berhasil diajukan.',
          },
        ];

    return {
      ...reg,
      divisi,
      statusSeleksi,
      jadwalWawancara,
      penilaianWawancara,
      keputusanAkhir,
      pengumuman,
      riwayatTahapan,
    };
  });
}

// Inisialisasi dan migrasi aman
export function initializeData() {
  const initialized = localStorage.getItem(KEYS.INITIALIZED);
  const schemaVersion = parseInt(localStorage.getItem(KEYS.SCHEMA_VERSION) || '1', 10);

  if (initialized && schemaVersion >= CURRENT_SCHEMA) {
    return;
  }

  if (!initialized) {
    localStorage.setItem(KEYS.USERS, JSON.stringify(SEED_USERS));
    localStorage.setItem(KEYS.EVENTS, JSON.stringify(SEED_EVENTS));
    localStorage.setItem(KEYS.REGISTRATIONS, JSON.stringify(SEED_REGISTRATIONS));
    localStorage.setItem(KEYS.INITIALIZED, 'true');
    localStorage.setItem(KEYS.SCHEMA_VERSION, String(CURRENT_SCHEMA));
    return;
  }

  // Jika skema versi lama, lakukan migrasi tanpa menghapus data pengguna
  try {
    if (schemaVersion < 2) {
      const existingRegs = JSON.parse(localStorage.getItem(KEYS.REGISTRATIONS) || '[]');
      const migratedRegs = migrateRegistrations(existingRegs);
      // Jika kosong atau pengguna hanya punya seed lama, perbarui dengan data seleksi UK-PSM lengkap
      if (migratedRegs.length === 0 || !migratedRegs.some(r => r.jadwalWawancara || r.statusSeleksi?.includes('Wawancara'))) {
        localStorage.setItem(KEYS.REGISTRATIONS, JSON.stringify(SEED_REGISTRATIONS));
        localStorage.setItem(KEYS.EVENTS, JSON.stringify(SEED_EVENTS));
      } else {
        localStorage.setItem(KEYS.REGISTRATIONS, JSON.stringify(migratedRegs));
      }
    }

    if (schemaVersion < 4) {
      const now = new Date();
      const seedEventMap = new Map(SEED_EVENTS.map((ev) => [ev.id, ev]));
      const existingEvents = JSON.parse(localStorage.getItem(KEYS.EVENTS) || '[]');
      if (Array.isArray(existingEvents) && existingEvents.length > 0) {
        const updatedEvents = existingEvents.map((ev) => {
          const seedEv = seedEventMap.get(ev.id);
          if (
            seedEv &&
            ev.status === 'Dibuka' &&
            (!ev.batasAkhirPendaftaran || new Date(ev.batasAkhirPendaftaran) < now)
          ) {
            return {
              ...ev,
              tanggalMulai: seedEv.tanggalMulai,
              tanggalSelesai: seedEv.tanggalSelesai,
              tanggalBukaRekrutmen: seedEv.tanggalBukaRekrutmen,
              batasAkhirPendaftaran: seedEv.batasAkhirPendaftaran,
            };
          }
          return ev;
        });
        localStorage.setItem(KEYS.EVENTS, JSON.stringify(updatedEvents));
      } else {
        localStorage.setItem(KEYS.EVENTS, JSON.stringify(SEED_EVENTS));
      }
    }

    localStorage.setItem(KEYS.SCHEMA_VERSION, String(CURRENT_SCHEMA));
  } catch {
    localStorage.setItem(KEYS.REGISTRATIONS, JSON.stringify(SEED_REGISTRATIONS));
    localStorage.setItem(KEYS.EVENTS, JSON.stringify(SEED_EVENTS));
    localStorage.setItem(KEYS.SCHEMA_VERSION, String(CURRENT_SCHEMA));
  }
}

// Reset data ke kondisi awal seed (untuk demonstrasi ulang)
export function resetData() {
  localStorage.setItem(KEYS.USERS, JSON.stringify(SEED_USERS));
  localStorage.setItem(KEYS.EVENTS, JSON.stringify(SEED_EVENTS));
  localStorage.setItem(KEYS.REGISTRATIONS, JSON.stringify(SEED_REGISTRATIONS));
  localStorage.setItem(KEYS.SCHEMA_VERSION, String(CURRENT_SCHEMA));
  localStorage.removeItem(KEYS.CURRENT_USER);
}

// === USERS ===
export function getUsers() {
  initializeData();
  const data = localStorage.getItem(KEYS.USERS);
  return data ? JSON.parse(data) : [];
}

export function saveUsers(users) {
  localStorage.setItem(KEYS.USERS, JSON.stringify(users));
}

export function getUserById(id) {
  return getUsers().find((u) => u.id === id) || null;
}

export function getUserByEmail(email) {
  return getUsers().find((u) => u.email === email) || null;
}

export function addUser(user) {
  const users = getUsers();
  users.push(user);
  saveUsers(users);
}

export function updateUser(updatedUser) {
  const users = getUsers().map((u) => (u.id === updatedUser.id ? updatedUser : u));
  saveUsers(users);
}

// === EVENTS ===
export function getEvents() {
  initializeData();
  const data = localStorage.getItem(KEYS.EVENTS);
  return data ? JSON.parse(data) : [];
}

export function saveEvents(events) {
  localStorage.setItem(KEYS.EVENTS, JSON.stringify(events));
}

export function getEventById(id) {
  return getEvents().find((e) => e.id === id) || null;
}

export function addEvent(event) {
  const events = getEvents();
  events.push(event);
  saveEvents(events);
}

export function updateEvent(updatedEvent) {
  const events = getEvents().map((e) => (e.id === updatedEvent.id ? updatedEvent : e));
  saveEvents(events);
}

export function deleteEvent(eventId) {
  const events = getEvents().filter((e) => e.id !== eventId);
  saveEvents(events);
  // Hapus semua pendaftaran terkait
  const registrations = getRegistrations().filter((r) => r.eventId !== eventId);
  saveRegistrations(registrations);
}

// === REGISTRATIONS ===
export function getRegistrations() {
  initializeData();
  const data = localStorage.getItem(KEYS.REGISTRATIONS);
  if (!data) return [];
  try {
    const parsed = JSON.parse(data);
    return migrateRegistrations(parsed);
  } catch {
    return [];
  }
}

export function saveRegistrations(registrations) {
  localStorage.setItem(KEYS.REGISTRATIONS, JSON.stringify(registrations));
}

export function getRegistrationById(id) {
  return getRegistrations().find((r) => r.id === id) || null;
}

export function getRegistrationsByUser(userId) {
  return getRegistrations().filter((r) => r.userId === userId);
}

export function getRegistrationsByEvent(eventId) {
  return getRegistrations().filter((r) => r.eventId === eventId);
}

export function getUserEventRegistration(userId, eventId) {
  return getRegistrations().find((r) => r.userId === userId && r.eventId === eventId) || null;
}

export function addRegistration(registration) {
  const registrations = getRegistrations();
  registrations.push(registration);
  saveRegistrations(registrations);
}

export function updateRegistration(updatedReg) {
  const registrations = getRegistrations().map((r) =>
    r.id === updatedReg.id ? updatedReg : r
  );
  saveRegistrations(registrations);
}

// Validasi bentrok jadwal wawancara aktif
export function isJadwalBentrok(tanggal, waktuMulai, waktuSelesai, excludeRegId = null) {
  const regs = getRegistrations();
  const tMulai = parseInt(waktuMulai.replace(':', ''), 10);
  const tSelesai = parseInt(waktuSelesai.replace(':', ''), 10);

  return regs.some((r) => {
    if (excludeRegId && r.id === excludeRegId) return false;
    if (!r.jadwalWawancara || r.jadwalWawancara.statusWawancara === 'Selesai') return false;
    if (r.jadwalWawancara.tanggal !== tanggal) return false;

    const existMulai = parseInt(r.jadwalWawancara.waktuMulai.replace(':', ''), 10);
    const existSelesai = parseInt(r.jadwalWawancara.waktuSelesai.replace(':', ''), 10);

    // Overlap: waktu mulai kandidat baru < waktu selesai yang ada AND waktu selesai kandidat baru > waktu mulai yang ada
    return tMulai < existSelesai && tSelesai > existMulai;
  });
}

// === AUTH SESSION ===
export function getCurrentUser() {
  const data = localStorage.getItem(KEYS.CURRENT_USER);
  if (!data) return null;
  const userId = JSON.parse(data);
  return getUserById(userId);
}

export function setCurrentUser(userId) {
  localStorage.setItem(KEYS.CURRENT_USER, JSON.stringify(userId));
}

export function clearCurrentUser() {
  localStorage.removeItem(KEYS.CURRENT_USER);
}

// === STATISTIK KEPANITIAAN & SELEKSI UK-PSM ===
export function getStatistik(filterEventId = null) {
  const events = getEvents();
  let registrations = getRegistrations();
  const users = getUsers();

  if (filterEventId && filterEventId !== 'Semua') {
    registrations = registrations.filter((r) => r.eventId === filterEventId);
  }

  const totalKegiatan = events.length;
  const kegiatanDibuka = events.filter((e) => e.status === 'Dibuka').length;
  const kegiatanSelesai = events.filter((e) => e.status === 'Selesai').length;
  const totalRelawan = users.filter((u) => u.role === 'relawan').length;

  // Statistik Alur Seleksi UK-PSM
  const totalPendaftar = registrations.length;
  const menungguAdministrasi = registrations.filter(
    (r) => r.statusSeleksi === 'Menunggu Seleksi Administrasi' || r.status === 'Menunggu'
  ).length;
  const lolosAdministrasi = registrations.filter(
    (r) => r.statusSeleksi === 'Lolos Seleksi Administrasi' || r.statusSeleksi === 'Menunggu Wawancara'
  ).length;
  const tidakLolosAdministrasi = registrations.filter(
    (r) => r.statusSeleksi === 'Tidak Lolos Seleksi Administrasi'
  ).length;

  const wawancaraDijadwalkan = registrations.filter(
    (r) => r.statusSeleksi === 'Wawancara Dijadwalkan' || (r.jadwalWawancara && r.jadwalWawancara.statusWawancara === 'Terjadwal')
  ).length;
  const wawancaraSelesai = registrations.filter(
    (r) => r.statusSeleksi === 'Wawancara Selesai' || (r.jadwalWawancara && r.jadwalWawancara.statusWawancara === 'Selesai')
  ).length;

  const belumKeputusanAkhir = registrations.filter(
    (r) => !r.keputusanAkhir && (r.statusSeleksi === 'Wawancara Selesai' || r.penilaianWawancara)
  ).length;

  const lolosSeleksiAkhir = registrations.filter(
    (r) => r.statusSeleksi === 'Lolos Seleksi Akhir' || (r.keputusanAkhir && r.keputusanAkhir.keputusan === 'Lolos Seleksi Akhir')
  ).length;
  const tidakLolosSeleksiAkhir = registrations.filter(
    (r) => r.statusSeleksi === 'Tidak Lolos Seleksi Akhir' || (r.keputusanAkhir && r.keputusanAkhir.keputusan === 'Tidak Lolos Seleksi Akhir')
  ).length;

  const hasilDiumumkan = registrations.filter(
    (r) => r.pengumuman && r.pengumuman.dipublikasikan
  ).length;

  const partisipasiSelesai = registrations.filter((r) => r.partisipasiSelesai).length;

  return {
    totalKegiatan,
    kegiatanDibuka,
    kegiatanSelesai,
    totalRelawan,
    totalPendaftar,
    menungguAdministrasi,
    lolosAdministrasi,
    tidakLolosAdministrasi,
    wawancaraDijadwalkan,
    wawancaraSelesai,
    belumKeputusanAkhir,
    lolosSeleksiAkhir,
    tidakLolosSeleksiAkhir,
    hasilDiumumkan,
    partisipasiSelesai,
  };
}
