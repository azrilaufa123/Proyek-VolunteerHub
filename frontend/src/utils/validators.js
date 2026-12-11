// utils/validators.js

export function validateEmail(email) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
}

export function validatePhone(phone) {
  const re = /^(\+62|62|0)[0-9]{8,12}$/;
  return re.test(phone.replace(/\s/g, ''));
}

export function validateUrl(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

export function validatePassword(password) {
  return typeof password === 'string' && password.length >= 8;
}

export function validateRequired(value) {
  return value !== null && value !== undefined && String(value).trim() !== '';
}

export function validateRegisterForm(data) {
  const errors = {};

  if (!validateRequired(data.nama)) {
    errors.nama = 'Nama lengkap wajib diisi.';
  }
  if (!validateRequired(data.email)) {
    errors.email = 'Email wajib diisi.';
  } else if (!validateEmail(data.email)) {
    errors.email = 'Format email tidak valid.';
  }
  if (!validateRequired(data.noHp)) {
    errors.noHp = 'Nomor HP wajib diisi.';
  } else if (!validatePhone(data.noHp)) {
    errors.noHp = 'Format nomor HP tidak valid. Contoh: 081234567890';
  }
  if (!validateRequired(data.password)) {
    errors.password = 'Password wajib diisi.';
  } else if (!validatePassword(data.password)) {
    errors.password = 'Password minimal 8 karakter.';
  }
  if (!validateRequired(data.konfirmasiPassword)) {
    errors.konfirmasiPassword = 'Konfirmasi password wajib diisi.';
  } else if (data.password !== data.konfirmasiPassword) {
    errors.konfirmasiPassword = 'Password dan konfirmasi password tidak sama.';
  }
  if (!data.keahlian || data.keahlian.length === 0) {
    errors.keahlian = 'Pilih minimal satu keahlian atau minat.';
  }

  return errors;
}

export function validateEventForm(data) {
  const errors = {};
  const allowedStatuses = ['DRAFT', 'OPEN', 'CLOSED'];

  if (!validateRequired(data.title)) {
    errors.title = 'Nama program kerja wajib diisi.';
  } else if (String(data.title).trim().length < 3) {
    errors.title = 'Nama program kerja minimal 3 karakter.';
  }

  if (!validateRequired(data.description)) {
    errors.description = 'Deskripsi program kerja wajib diisi.';
  }

  if (!validateRequired(data.location)) {
    errors.location = 'Lokasi pelaksanaan wajib diisi.';
  }

  if (!validateRequired(data.eventDate)) {
    errors.eventDate = 'Tanggal pelaksanaan wajib diisi.';
  } else if (Number.isNaN(new Date(data.eventDate).getTime())) {
    errors.eventDate = 'Format tanggal pelaksanaan tidak valid.';
  }

  const quotaNum = Number(data.quota);
  if (!validateRequired(data.quota) || !Number.isInteger(quotaNum) || quotaNum < 1) {
    errors.quota = 'Kuota relawan harus berupa bilangan bulat minimal 1.';
  }

  if (!allowedStatuses.includes(String(data.status || '').toUpperCase())) {
    errors.status = 'Status kegiatan harus berupa Draft, Dibuka, atau Ditutup.';
  }

  return errors;
}

export function validateJadwalWawancara(data) {
  const errors = {};

  if (!validateRequired(data.tanggal)) {
    errors.tanggal = 'Tanggal wawancara wajib diisi.';
  }
  if (!validateRequired(data.waktuMulai)) {
    errors.waktuMulai = 'Waktu mulai wajib diisi.';
  }
  if (!validateRequired(data.waktuSelesai)) {
    errors.waktuSelesai = 'Waktu selesai wajib diisi.';
  }

  if (data.waktuMulai && data.waktuSelesai) {
    const start = parseInt(data.waktuMulai.replace(':', ''), 10);
    const end = parseInt(data.waktuSelesai.replace(':', ''), 10);
    if (end <= start) {
      errors.waktuSelesai = 'Waktu selesai harus lebih akhir dari waktu mulai.';
    }
  }

  if (data.metode === 'Tatap Muka') {
    if (!validateRequired(data.lokasi)) {
      errors.lokasi = 'Lokasi ruangan wawancara wajib diisi untuk metode tatap muka.';
    }
  } else if (data.metode === 'Daring') {
    if (!validateRequired(data.tautanRapat)) {
      errors.tautanRapat = 'Tautan rapat daring wajib diisi.';
    } else if (!validateUrl(data.tautanRapat)) {
      errors.tautanRapat = 'Format tautan rapat tidak valid (gunakan awalan https://).';
    }
  }

  if (!validateRequired(data.pewawancara)) {
    errors.pewawancara = 'Nama pewawancara wajib diisi.';
  }

  return errors;
}

export function validatePenilaianWawancara(data) {
  const errors = {};
  const fields = ['motivasi', 'komunikasi', 'kerjaSama', 'komitmen', 'kesesuaianMinat'];

  fields.forEach((f) => {
    const val = Number(data[f]);
    if (!val || val < 1 || val > 5) {
      errors[f] = 'Seluruh kriteria penilaian wajib diisi dengan skala 1-5.';
    }
  });

  return errors;
}
