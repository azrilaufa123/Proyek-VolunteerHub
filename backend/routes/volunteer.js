const express = require('express');
const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// Seluruh endpoint di router ini hanya dapat diakses oleh role RELAWAN
router.use(authenticateToken, authorizeRoles('RELAWAN'));

const VOLUNTEER_REGISTRATION_INCLUDE = {
  event: {
    select: {
      id: true,
      title: true,
      description: true,
      location: true,
      eventDate: true,
      quota: true,
      status: true,
    },
  },
  interviewSchedule: {
    select: {
      id: true,
      scheduledAt: true,
      endTime: true,
      method: true,
      location: true,
      meetingLink: true,
      interviewerName: true,
      notes: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      assessment: {
        select: { id: true },
      },
    },
  },
};

function parsePositiveIntId(rawId) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) return null;
  return id;
}

function formatWibDateParts(dateValue) {
  if (!dateValue) return { date: '', startTime: '' };
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return { date: '', startTime: '' };
  const wib = new Date(d.getTime() + 7 * 60 * 60 * 1000);
  const yyyy = wib.getUTCFullYear();
  const mm = String(wib.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(wib.getUTCDate()).padStart(2, '0');
  const hh = String(wib.getUTCHours()).padStart(2, '0');
  const min = String(wib.getUTCMinutes()).padStart(2, '0');
  return { date: `${yyyy}-${mm}-${dd}`, startTime: `${hh}:${min}` };
}

function mapVolunteerStatusLabel(reg) {
  const isPublished = Boolean(reg.announcementPublished);

  // Keputusan akhir hanya ditampilkan ke relawan setelah resmi dipublikasikan koordinator
  if ((reg.status === 'ACCEPTED' || reg.status === 'REJECTED') && isPublished) {
    return reg.status === 'ACCEPTED' ? 'Lolos Seleksi Akhir' : 'Tidak Lolos Seleksi Akhir';
  }

  if (reg.status === 'ADMINISTRATIVE_FAILED') {
    return 'Tidak Lolos Seleksi Administrasi';
  }

  if (
    reg.status === 'ACCEPTED' ||
    reg.status === 'REJECTED' ||
    reg.interviewSchedule?.assessment ||
    reg.interviewSchedule?.status === 'COMPLETED'
  ) {
    return 'Wawancara Selesai';
  }

  if (reg.interviewSchedule?.status === 'CANCELLED') {
    return 'Wawancara Dibatalkan';
  }

  if (
    reg.status === 'INTERVIEW' ||
    (reg.status === 'ADMINISTRATIVE_PASSED' && reg.interviewSchedule)
  ) {
    return 'Wawancara Dijadwalkan';
  }

  if (reg.status === 'ADMINISTRATIVE_PASSED') {
    return 'Lolos Seleksi Administrasi';
  }

  return 'Menunggu Seleksi Administrasi';
}

function resolveStageLabel(reg) {
  if (reg.announcementPublished && (reg.status === 'ACCEPTED' || reg.status === 'REJECTED')) {
    return 'Pengumuman';
  }
  if (
    reg.status === 'INTERVIEW' ||
    reg.interviewSchedule ||
    reg.status === 'ACCEPTED' ||
    reg.status === 'REJECTED'
  ) {
    return 'Wawancara';
  }
  return 'Administrasi';
}

function formatVolunteerRegistration(reg) {
  const isPublished = Boolean(reg.announcementPublished);
  const statusLabel = mapVolunteerStatusLabel(reg);
  const sch = reg.interviewSchedule;
  const dateParts = sch ? formatWibDateParts(sch.scheduledAt) : { date: '', startTime: '' };

  return {
    id: reg.id,
    volunteerId: reg.volunteerId,
    eventId: reg.eventId,
    division: reg.division || 'Umum',
    motivation: reg.motivation || '',
    adminNotes: reg.adminNotes || '',
    adminReviewedAt: reg.adminReviewedAt || null,
    // Catatan & status akhir baru dibuka ke relawan jika sudah dipublikasikan
    finalNotes: isPublished ? reg.finalNotes || '' : '',
    finalDecidedAt: isPublished ? reg.finalDecidedAt || null : null,
    announcementPublished: isPublished,
    announcementPublishedAt: isPublished ? reg.announcementPublishedAt || null : null,
    finalDecision: isPublished && (reg.status === 'ACCEPTED' || reg.status === 'REJECTED')
      ? reg.status
      : null,
    statusLabel,
    stageLabel: resolveStageLabel(reg),
    appliedAt: reg.appliedAt,
    updatedAt: reg.updatedAt,
    event: reg.event
      ? {
          id: reg.event.id,
          title: reg.event.title,
          description: reg.event.description,
          location: reg.event.location || 'Kampus',
          eventDate: reg.event.eventDate,
          quota: reg.event.quota,
          status: reg.event.status,
        }
      : null,
    interviewSchedule: sch
      ? {
          id: sch.id,
          scheduledAt: sch.scheduledAt,
          date: dateParts.date,
          startTime: dateParts.startTime,
          endTime: sch.endTime || '',
          method: sch.method || (sch.meetingLink ? 'Daring' : 'Tatap Muka'),
          location: sch.location || '',
          meetingLink: sch.meetingLink || '',
          interviewerName: sch.interviewerName || '',
          notes: sch.notes || '',
          status: sch.status,
          createdAt: sch.createdAt,
          updatedAt: sch.updatedAt,
        }
      : null,
  };
}

function createVolunteerToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
    },
    process.env.JWT_SECRET,
    { expiresIn: '2h' }
  );
}

// GET /api/volunteer/dashboard
router.get('/dashboard', async (req, res) => {
  try {
    const [myRegs, openEvents] = await Promise.all([
      prisma.registration.findMany({
        where: { volunteerId: req.user.id },
        include: VOLUNTEER_REGISTRATION_INCLUDE,
        orderBy: { appliedAt: 'desc' },
      }),
      prisma.event.findMany({
        where: { status: 'OPEN' },
        select: {
          id: true,
          title: true,
          description: true,
          location: true,
          eventDate: true,
          quota: true,
          status: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const formattedRegs = myRegs.map(formatVolunteerRegistration);

    const stats = {
      total: formattedRegs.length,
      menunggu: formattedRegs.filter(
        (r) => r.statusLabel === 'Menunggu Seleksi Administrasi'
      ).length,
      wawancara: formattedRegs.filter(
        (r) => r.interviewSchedule?.status === 'SCHEDULED'
      ).length,
      lolos: formattedRegs.filter(
        (r) => r.statusLabel === 'Lolos Seleksi Akhir'
      ).length,
    };

    const publishedAnnouncements = formattedRegs.filter((r) => r.announcementPublished);
    const upcomingInterviews = formattedRegs.filter(
      (r) => r.interviewSchedule?.status === 'SCHEDULED'
    );
    const recentRegistrations = formattedRegs.slice(0, 5);

    const registeredEventIds = new Set(formattedRegs.map((r) => r.eventId));
    const recommendations = openEvents
      .filter((e) => !registeredEventIds.has(e.id))
      .slice(0, 3);

    return res.json({
      status: 'success',
      data: {
        stats,
        publishedAnnouncements,
        upcomingInterviews,
        recentRegistrations,
        recommendations,
      },
    });
  } catch (error) {
    console.error('Volunteer dashboard error:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal memuat dashboard relawan dari database',
    });
  }
});

// GET /api/volunteer/registrations?search=...&status=...&sort=desc|asc
router.get('/registrations', async (req, res) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    const statusFilter = typeof req.query.status === 'string' ? req.query.status.trim() : 'Semua';
    const sort = req.query.sort === 'asc' ? 'asc' : 'desc';

    const myRegs = await prisma.registration.findMany({
      where: { volunteerId: req.user.id },
      include: VOLUNTEER_REGISTRATION_INCLUDE,
      orderBy: { appliedAt: sort },
    });

    const formatted = myRegs.map(formatVolunteerRegistration);

    const filtered = formatted.filter((reg) => {
      if (statusFilter && statusFilter !== 'Semua' && reg.statusLabel !== statusFilter) {
        return false;
      }
      if (search) {
        const hay = `${reg.event?.title || ''} ${reg.division || ''}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    return res.json({
      status: 'success',
      data: filtered,
    });
  } catch (error) {
    console.error('Volunteer registrations list error:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal memuat daftar pendaftaran relawan',
    });
  }
});

// POST /api/volunteer/registrations
router.post('/registrations', async (req, res) => {
  try {
    const eventId = parsePositiveIntId(req.body?.eventId);
    if (!eventId) {
      return res.status(400).json({
        status: 'error',
        message: 'Program kerja tidak valid',
      });
    }

    const division =
      typeof req.body?.division === 'string' ? req.body.division.trim() : '';
    if (!division) {
      return res.status(400).json({
        status: 'error',
        message: 'Pilih divisi atau posisi volunteer yang diminati.',
      });
    }
    if (division.length > 100) {
      return res.status(400).json({
        status: 'error',
        message: 'Nama divisi maksimal 100 karakter.',
      });
    }

    const rawMotivation = req.body?.motivation;
    if (
      rawMotivation !== undefined &&
      rawMotivation !== null &&
      typeof rawMotivation !== 'string'
    ) {
      return res.status(400).json({
        status: 'error',
        message: 'Alasan mendaftar harus berupa teks.',
      });
    }
    const motivation = typeof rawMotivation === 'string' ? rawMotivation.trim() : '';
    if (motivation.length > 2000) {
      return res.status(400).json({
        status: 'error',
        message: 'Alasan mendaftar maksimal 2000 karakter.',
      });
    }

    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: {
        registrations: {
          select: { id: true, status: true, volunteerId: true },
        },
      },
    });

    if (!event || event.status === 'DRAFT') {
      return res.status(404).json({
        status: 'error',
        message: 'Program kerja tidak ditemukan.',
      });
    }

    if (event.status !== 'OPEN') {
      return res.status(400).json({
        status: 'error',
        message: 'Pendaftaran untuk program kerja ini sudah ditutup.',
      });
    }

    const acceptedCount = event.registrations.filter((r) => r.status === 'ACCEPTED').length;
    if (acceptedCount >= event.quota) {
      return res.status(400).json({
        status: 'error',
        message: 'Kuota penerimaan volunteer untuk program kerja ini sudah terpenuhi.',
      });
    }

    const alreadyRegistered = event.registrations.some(
      (r) => r.volunteerId === req.user.id
    );
    if (alreadyRegistered) {
      return res.status(409).json({
        status: 'error',
        message: 'Anda sudah pernah mendaftar pada program kerja ini.',
      });
    }

    const created = await prisma.registration.create({
      data: {
        volunteerId: req.user.id,
        eventId,
        division,
        motivation: motivation || null,
        status: 'PENDING',
      },
      include: VOLUNTEER_REGISTRATION_INCLUDE,
    });

    return res.status(201).json({
      status: 'success',
      message: 'Pendaftaran berhasil dikirim ke panitia UK-PSM.',
      data: formatVolunteerRegistration(created),
    });
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(409).json({
        status: 'error',
        message: 'Anda sudah pernah mendaftar pada program kerja ini.',
      });
    }
    console.error('Volunteer create registration error:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal mengirim pendaftaran volunteer',
    });
  }
});

// GET /api/volunteer/history
router.get('/history', async (req, res) => {
  try {
    const acceptedRegs = await prisma.registration.findMany({
      where: {
        volunteerId: req.user.id,
        status: 'ACCEPTED',
        announcementPublished: true,
      },
      include: VOLUNTEER_REGISTRATION_INCLUDE,
      orderBy: { updatedAt: 'desc' },
    });

    const history = acceptedRegs.map((reg) => {
      const formatted = formatVolunteerRegistration(reg);
      const eventTime = formatted.event?.eventDate
        ? new Date(formatted.event.eventDate).getTime()
        : null;
      const isCompleted =
        formatted.event?.status === 'CLOSED' ||
        (eventTime !== null && eventTime < Date.now());

      return {
        ...formatted,
        participationStatus: isCompleted ? 'Partisipasi Selesai' : 'Diterima (Aktif)',
        isCompleted,
      };
    });

    return res.json({
      status: 'success',
      data: history,
    });
  } catch (error) {
    console.error('Volunteer history error:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal memuat riwayat kegiatan relawan',
    });
  }
});

// PUT /api/volunteer/profile
router.put('/profile', async (req, res) => {
  try {
    const rawName = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const rawEmail =
      typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const rawPhone =
      typeof req.body?.phone === 'string' ? req.body.phone.replace(/\s+/g, '').trim() : '';

    let skillsArray = [];
    if (Array.isArray(req.body?.skills)) {
      skillsArray = req.body.skills
        .map((s) => (typeof s === 'string' ? s.trim() : ''))
        .filter(Boolean);
    } else if (typeof req.body?.skills === 'string') {
      skillsArray = req.body.skills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }

    const errors = [];
    if (!rawName) {
      errors.push('Nama lengkap wajib diisi.');
    } else if (rawName.length < 2 || rawName.length > 120) {
      errors.push('Nama lengkap harus terdiri dari 2 sampai 120 karakter.');
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!rawEmail) {
      errors.push('Alamat email wajib diisi.');
    } else if (!emailRegex.test(rawEmail) || rawEmail.length > 150) {
      errors.push('Format alamat email tidak valid.');
    }

    const phoneRegex = /^(\+62|62|0)[0-9]{8,12}$/;
    if (!rawPhone) {
      errors.push('Nomor HP wajib diisi.');
    } else if (!phoneRegex.test(rawPhone)) {
      errors.push('Format nomor HP tidak valid. Contoh: 081234567890.');
    }

    if (skillsArray.length === 0) {
      errors.push('Pilih minimal satu keahlian atau minat.');
    }

    const skillsText = skillsArray.join(', ');
    if (skillsText.length > 500) {
      errors.push('Daftar keahlian maksimal 500 karakter.');
    }

    if (errors.length > 0) {
      return res.status(400).json({
        status: 'error',
        message: errors[0],
        errors,
      });
    }

    const existingEmailOwner = await prisma.user.findFirst({
      where: {
        email: rawEmail,
        NOT: { id: req.user.id },
      },
      select: { id: true },
    });

    if (existingEmailOwner) {
      return res.status(409).json({
        status: 'error',
        message: 'Email tersebut sudah digunakan oleh akun lain.',
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        status: 'error',
        message: 'Konfigurasi autentikasi belum tersedia.',
      });
    }

    const updatedUser = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        name: rawName,
        email: rawEmail,
        phone: rawPhone,
        skills: skillsText,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        skills: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    const token = createVolunteerToken(updatedUser);

    return res.json({
      status: 'success',
      message: 'Data profil relawan berhasil disimpan.',
      data: {
        user: updatedUser,
        token,
      },
    });
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({
        status: 'error',
        message: 'Akun relawan tidak ditemukan.',
      });
    }
    if (error.code === 'P2002') {
      return res.status(409).json({
        status: 'error',
        message: 'Email tersebut sudah digunakan oleh akun lain.',
      });
    }
    console.error('Volunteer update profile error:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal menyimpan perubahan profil relawan.',
    });
  }
});

module.exports = router;
