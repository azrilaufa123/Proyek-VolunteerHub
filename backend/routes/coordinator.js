const express = require('express');
const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// Seluruh endpoint di router ini hanya dapat diakses oleh role KOORDINATOR
router.use(authenticateToken, authorizeRoles('KOORDINATOR'));

const ALLOWED_EVENT_STATUSES = ['DRAFT', 'OPEN', 'CLOSED'];
const ALLOWED_ADMIN_STATUSES = ['PENDING', 'ADMINISTRATIVE_PASSED', 'ADMINISTRATIVE_FAILED'];
const ALLOWED_INTERVIEW_METHODS = ['Tatap Muka', 'Daring'];
const ALLOWED_INTERVIEW_STATUSES = ['SCHEDULED', 'COMPLETED', 'CANCELLED'];
const ALLOWED_REGISTRATION_STATUSES = [
  'PENDING',
  'ADMINISTRATIVE_PASSED',
  'ADMINISTRATIVE_FAILED',
  'INTERVIEW',
  'ACCEPTED',
  'REJECTED',
];

const REGISTRATION_INCLUDE = {
  volunteer: {
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      skills: true,
      createdAt: true,
    },
  },
  event: {
    select: {
      id: true,
      title: true,
      location: true,
      eventDate: true,
      quota: true,
      status: true,
    },
  },
  interviewSchedule: {
    include: {
      assessment: true,
    },
  },
};

function parsePositiveIntId(rawId) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) return null;
  return id;
}

function formatCoordinatorEvent(evt) {
  const regs = Array.isArray(evt.registrations) ? evt.registrations : [];
  return {
    id: evt.id,
    title: evt.title,
    description: evt.description,
    location: evt.location || '',
    eventDate: evt.eventDate,
    quota: evt.quota,
    status: evt.status,
    coordinatorId: evt.coordinatorId,
    coordinator: evt.coordinator || null,
    totalRegistrations: regs.length,
    acceptedRegistrations: regs.filter((r) => r.status === 'ACCEPTED').length,
    createdAt: evt.createdAt,
    updatedAt: evt.updatedAt,
  };
}

function validateEventPayload(body) {
  const errors = [];
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const location = typeof body.location === 'string' ? body.location.trim() : '';
  const status = typeof body.status === 'string' ? body.status.trim().toUpperCase() : 'DRAFT';
  const quota = Number(body.quota);

  if (!title) errors.push('Nama program kerja wajib diisi.');
  else if (title.length < 3) errors.push('Nama program kerja minimal 3 karakter.');

  if (!description) errors.push('Deskripsi program kerja wajib diisi.');
  if (!location) errors.push('Lokasi pelaksanaan wajib diisi.');

  if (!Number.isInteger(quota) || quota < 1) {
    errors.push('Kuota relawan harus berupa bilangan bulat minimal 1.');
  }

  let parsedDate = null;
  if (!body.eventDate) {
    errors.push('Tanggal pelaksanaan wajib diisi.');
  } else {
    parsedDate = new Date(body.eventDate);
    if (Number.isNaN(parsedDate.getTime())) {
      errors.push('Format tanggal pelaksanaan tidak valid.');
    }
  }

  if (!ALLOWED_EVENT_STATUSES.includes(status)) {
    errors.push('Status kegiatan harus berupa DRAFT, OPEN, atau CLOSED.');
  }

  return {
    errors,
    data: {
      title,
      description,
      location,
      quota,
      eventDate: parsedDate,
      status,
    },
  };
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

function parseTimeToMinutes(timeStr) {
  if (typeof timeStr !== 'string' || !/^\d{2}:\d{2}$/.test(timeStr)) return null;
  const [h, m] = timeStr.split(':').map(Number);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

function isValidHttpUrl(urlStr) {
  try {
    const parsed = new URL(urlStr);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function validateInterviewPayload(body) {
  const errors = [];
  const date = typeof body.date === 'string' ? body.date.trim() : '';
  const startTime = typeof body.startTime === 'string' ? body.startTime.trim() : '';
  const endTime = typeof body.endTime === 'string' ? body.endTime.trim() : '';
  const method = typeof body.method === 'string' ? body.method.trim() : 'Tatap Muka';
  const location = typeof body.location === 'string' ? body.location.trim() : '';
  const meetingLink = typeof body.meetingLink === 'string' ? body.meetingLink.trim() : '';
  const interviewerName =
    typeof body.interviewerName === 'string' ? body.interviewerName.trim() : '';
  const notes = typeof body.notes === 'string' ? body.notes.trim() : '';

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    errors.push('Tanggal wawancara wajib diisi dengan format YYYY-MM-DD.');
  }

  const startMin = parseTimeToMinutes(startTime);
  const endMin = parseTimeToMinutes(endTime);
  if (startMin === null) errors.push('Waktu mulai wawancara wajib diisi (HH:MM).');
  if (endMin === null) errors.push('Waktu selesai wawancara wajib diisi (HH:MM).');
  if (startMin !== null && endMin !== null && endMin <= startMin) {
    errors.push('Waktu selesai harus lebih akhir dari waktu mulai.');
  }

  let scheduledAt = null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(date) && startMin !== null) {
    scheduledAt = new Date(`${date}T${startTime}:00+07:00`);
    if (Number.isNaN(scheduledAt.getTime())) {
      errors.push('Kombinasi tanggal dan waktu wawancara tidak valid.');
    }
  }

  if (!ALLOWED_INTERVIEW_METHODS.includes(method)) {
    errors.push('Metode wawancara harus Tatap Muka atau Daring.');
  } else if (method === 'Tatap Muka' && !location) {
    errors.push('Lokasi ruangan wawancara wajib diisi untuk metode Tatap Muka.');
  } else if (method === 'Daring') {
    if (!meetingLink) {
      errors.push('Tautan rapat daring wajib diisi untuk metode Daring.');
    } else if (!isValidHttpUrl(meetingLink)) {
      errors.push('Format tautan rapat daring tidak valid (gunakan awalan https://).');
    }
  }

  if (!interviewerName) {
    errors.push('Nama pewawancara wajib diisi.');
  } else if (interviewerName.length > 120) {
    errors.push('Nama pewawancara maksimal 120 karakter.');
  }

  if (notes.length > 1000) {
    errors.push('Catatan wawancara maksimal 1000 karakter.');
  }

  return {
    errors,
    data: {
      date,
      startTime,
      endTime,
      scheduledAt,
      method,
      location: method === 'Tatap Muka' ? location : null,
      meetingLink: method === 'Daring' ? meetingLink : null,
      interviewerName,
      notes: notes || null,
    },
  };
}

function formatInterviewAssessment(ass) {
  if (!ass) return null;
  return {
    id: ass.id,
    interviewScheduleId: ass.interviewScheduleId,
    motivasi: ass.motivationScore,
    komunikasi: ass.communicationScore,
    kerjaSama: ass.teamworkScore,
    komitmen: ass.commitmentScore,
    kesesuaianMinat: ass.fitScore,
    score: ass.score,
    comments: ass.comments || '',
    recommendation: ass.recommendation || '',
    createdAt: ass.createdAt,
    updatedAt: ass.updatedAt,
  };
}

function formatInterviewSchedule(sch) {
  if (!sch) return null;
  const { date, startTime } = formatWibDateParts(sch.scheduledAt);
  return {
    id: sch.id,
    registrationId: sch.registrationId,
    scheduledAt: sch.scheduledAt,
    date,
    startTime,
    endTime: sch.endTime || '',
    method: sch.method || (sch.meetingLink ? 'Daring' : 'Tatap Muka'),
    location: sch.location || '',
    meetingLink: sch.meetingLink || '',
    interviewerName: sch.interviewerName || '',
    notes: sch.notes || '',
    status: sch.status || 'SCHEDULED',
    createdAt: sch.createdAt,
    updatedAt: sch.updatedAt,
    hasAssessment: Boolean(sch.assessment),
    assessment: formatInterviewAssessment(sch.assessment),
  };
}

function formatCoordinatorRegistration(reg) {
  const rawSkills = reg.volunteer?.skills;
  const skillsList =
    typeof rawSkills === 'string' && rawSkills.trim()
      ? rawSkills.split(',').map((s) => s.trim()).filter(Boolean)
      : [];

  return {
    id: reg.id,
    volunteerId: reg.volunteerId,
    eventId: reg.eventId,
    division: reg.division || 'Umum',
    motivation: reg.motivation || '',
    adminNotes: reg.adminNotes || '',
    adminReviewedAt: reg.adminReviewedAt || null,
    finalNotes: reg.finalNotes || '',
    finalDecidedAt: reg.finalDecidedAt || null,
    announcementPublished: Boolean(reg.announcementPublished),
    announcementPublishedAt: reg.announcementPublishedAt || null,
    hasFinalDecision: reg.status === 'ACCEPTED' || reg.status === 'REJECTED',
    status: reg.status,
    statusLabel: mapRegistrationStatusLabel(reg),
    appliedAt: reg.appliedAt,
    updatedAt: reg.updatedAt,
    volunteer: reg.volunteer
      ? {
          id: reg.volunteer.id,
          name: reg.volunteer.name,
          email: reg.volunteer.email,
          phone: reg.volunteer.phone,
          skills: skillsList,
          skillsText: reg.volunteer.skills || '',
          createdAt: reg.volunteer.createdAt,
        }
      : null,
    event: reg.event
      ? {
          id: reg.event.id,
          title: reg.event.title,
          location: reg.event.location || '',
          eventDate: reg.event.eventDate,
          quota: reg.event.quota,
          status: reg.event.status,
        }
      : null,
    interviewSchedule: formatInterviewSchedule(reg.interviewSchedule),
  };
}

function mapRegistrationStatusLabel(reg) {
  if (reg.status === 'ACCEPTED') return 'Lolos Seleksi Akhir';
  if (reg.status === 'REJECTED') return 'Tidak Lolos Seleksi Akhir';
  if (reg.status === 'ADMINISTRATIVE_FAILED') return 'Tidak Lolos Seleksi Administrasi';
  if (
    reg.interviewSchedule?.assessment ||
    reg.interviewSchedule?.status === 'COMPLETED'
  ) {
    return 'Wawancara Selesai';
  }
  if (
    reg.status === 'INTERVIEW' ||
    (reg.status === 'ADMINISTRATIVE_PASSED' && reg.interviewSchedule)
  ) {
    return 'Wawancara Dijadwalkan';
  }
  if (reg.status === 'ADMINISTRATIVE_PASSED') return 'Lolos Seleksi Administrasi';
  return 'Menunggu Seleksi Administrasi';
}

function computeRegistrationStats(registrations) {
  const totalPendaftar = registrations.length;
  let menungguAdministrasi = 0;
  let lolosAdministrasi = 0;
  let tidakLolosAdministrasi = 0;
  let wawancaraDijadwalkan = 0;
  let wawancaraSelesai = 0;
  let belumKeputusanAkhir = 0;
  let lolosSeleksiAkhir = 0;
  let tidakLolosSeleksiAkhir = 0;
  let hasilDiumumkan = 0;

  for (const reg of registrations) {
    const hasSchedule = Boolean(reg.interviewSchedule);
    const hasAssessment = Boolean(reg.interviewSchedule?.assessment);
    const scheduleCompleted = reg.interviewSchedule?.status === 'COMPLETED';
    const isInterviewDone =
      hasAssessment ||
      scheduleCompleted ||
      (hasSchedule && (reg.status === 'ACCEPTED' || reg.status === 'REJECTED'));

    if (reg.status === 'PENDING') {
      menungguAdministrasi += 1;
    }

    if (reg.status === 'ADMINISTRATIVE_PASSED' && !hasSchedule) {
      lolosAdministrasi += 1;
    }

    if (reg.status === 'ADMINISTRATIVE_FAILED') {
      tidakLolosAdministrasi += 1;
    }

    if (
      hasSchedule &&
      !isInterviewDone &&
      reg.interviewSchedule?.status !== 'CANCELLED' &&
      (reg.status === 'INTERVIEW' || reg.status === 'ADMINISTRATIVE_PASSED')
    ) {
      wawancaraDijadwalkan += 1;
    }

    if (isInterviewDone) {
      wawancaraSelesai += 1;
    }

    if (hasAssessment && reg.status !== 'ACCEPTED' && reg.status !== 'REJECTED') {
      belumKeputusanAkhir += 1;
    }

    if (reg.status === 'ACCEPTED') {
      lolosSeleksiAkhir += 1;
    }

    if (reg.status === 'REJECTED') {
      tidakLolosSeleksiAkhir += 1;
    }

    if (reg.announcementPublished) {
      hasilDiumumkan += 1;
    }
  }

  return {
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
  };
}

// GET /api/coordinator/dashboard?eventId=Semua|<id>
router.get('/dashboard', async (req, res) => {
  try {
    const rawEventId = req.query.eventId;
    let parsedEventId = null;

    if (rawEventId && rawEventId !== 'Semua') {
      parsedEventId = Number(rawEventId);
      if (!Number.isInteger(parsedEventId) || parsedEventId <= 0) {
        return res.status(400).json({
          status: 'error',
          message: 'Parameter eventId tidak valid',
        });
      }
    }

    const registrationWhere = parsedEventId ? { eventId: parsedEventId } : {};

    const [events, registrations, totalVolunteers, totalAllRegistrations] =
      await Promise.all([
        prisma.event.findMany({
          select: {
            id: true,
            title: true,
            status: true,
            eventDate: true,
            quota: true,
          },
          orderBy: { createdAt: 'desc' },
        }),
        prisma.registration.findMany({
          where: registrationWhere,
          include: {
            volunteer: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
            event: {
              select: {
                id: true,
                title: true,
              },
            },
            interviewSchedule: {
              include: {
                assessment: true,
              },
            },
          },
          orderBy: { appliedAt: 'desc' },
        }),
        prisma.user.count({ where: { role: 'RELAWAN' } }),
        prisma.registration.count(),
      ]);

    const stats = computeRegistrationStats(registrations);

    const recentApplications = registrations.slice(0, 5).map((reg) => ({
      id: reg.id,
      volunteerId: reg.volunteerId,
      volunteerName: reg.volunteer?.name || 'Relawan',
      volunteerEmail: reg.volunteer?.email || '',
      eventId: reg.eventId,
      eventTitle: reg.event?.title || '-',
      division: reg.division || 'Umum',
      appliedAt: reg.appliedAt,
      status: reg.status,
      statusLabel: mapRegistrationStatusLabel(reg),
    }));

    return res.json({
      status: 'success',
      message: 'Akses dashboard koordinator berhasil',
      data: {
        coordinator: {
          id: req.user.id,
          email: req.user.email,
          role: req.user.role,
        },
        selectedEventId: parsedEventId ? String(parsedEventId) : 'Semua',
        summary: {
          totalEvents: events.length,
          totalRegistrations: totalAllRegistrations,
          totalVolunteers,
        },
        events,
        stats,
        recentApplications,
      },
    });
  } catch (error) {
    console.error('Coordinator dashboard error:', error.message);

    return res.status(500).json({
      status: 'error',
      message: 'Gagal memuat statistik dashboard koordinator',
    });
  }
});

// GET /api/coordinator/events?search=...&status=...
router.get('/events', async (req, res) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const status = typeof req.query.status === 'string' ? req.query.status.trim().toUpperCase() : '';

    if (status && status !== 'SEMUA' && !ALLOWED_EVENT_STATUSES.includes(status)) {
      return res.status(400).json({
        status: 'error',
        message: 'Parameter status tidak valid',
      });
    }

    const where = {};
    if (status && status !== 'SEMUA') {
      where.status = status;
    }
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { location: { contains: search, mode: 'insensitive' } },
      ];
    }

    const events = await prisma.event.findMany({
      where,
      include: {
        coordinator: {
          select: { id: true, name: true, email: true },
        },
        registrations: {
          select: { id: true, status: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({
      status: 'success',
      data: events.map(formatCoordinatorEvent),
    });
  } catch (error) {
    console.error('Coordinator events list error:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal mengambil daftar program kerja',
    });
  }
});

// GET /api/coordinator/events/:id
router.get('/events/:id', async (req, res) => {
  try {
    const eventId = parsePositiveIntId(req.params.id);
    if (!eventId) {
      return res.status(400).json({
        status: 'error',
        message: 'ID program kerja tidak valid',
      });
    }

    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: {
        coordinator: {
          select: { id: true, name: true, email: true },
        },
        registrations: {
          select: { id: true, status: true },
        },
      },
    });

    if (!event) {
      return res.status(404).json({
        status: 'error',
        message: 'Program kerja tidak ditemukan',
      });
    }

    return res.json({
      status: 'success',
      data: formatCoordinatorEvent(event),
    });
  } catch (error) {
    console.error('Coordinator event detail error:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal mengambil detail program kerja',
    });
  }
});

// POST /api/coordinator/events
router.post('/events', async (req, res) => {
  try {
    const { errors, data } = validateEventPayload(req.body || {});
    if (errors.length > 0) {
      return res.status(400).json({
        status: 'error',
        message: errors[0],
        errors,
      });
    }

    const coordinator = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { id: true, role: true },
    });

    if (!coordinator || coordinator.role !== 'KOORDINATOR') {
      return res.status(403).json({
        status: 'error',
        message: 'Akun koordinator tidak valid untuk membuat program kerja',
      });
    }

    const created = await prisma.event.create({
      data: {
        ...data,
        coordinatorId: coordinator.id,
      },
      include: {
        coordinator: {
          select: { id: true, name: true, email: true },
        },
        registrations: {
          select: { id: true, status: true },
        },
      },
    });

    return res.status(201).json({
      status: 'success',
      message: 'Program kerja baru berhasil dibuat',
      data: formatCoordinatorEvent(created),
    });
  } catch (error) {
    console.error('Coordinator create event error:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal membuat program kerja baru',
    });
  }
});

// PUT /api/coordinator/events/:id
router.put('/events/:id', async (req, res) => {
  try {
    const eventId = parsePositiveIntId(req.params.id);
    if (!eventId) {
      return res.status(400).json({
        status: 'error',
        message: 'ID program kerja tidak valid',
      });
    }

    const existing = await prisma.event.findUnique({
      where: { id: eventId },
      include: {
        registrations: {
          select: { id: true, status: true },
        },
      },
    });

    if (!existing) {
      return res.status(404).json({
        status: 'error',
        message: 'Program kerja tidak ditemukan',
      });
    }

    const { errors, data } = validateEventPayload(req.body || {});
    if (errors.length > 0) {
      return res.status(400).json({
        status: 'error',
        message: errors[0],
        errors,
      });
    }

    const acceptedCount = existing.registrations.filter((r) => r.status === 'ACCEPTED').length;
    if (data.quota < acceptedCount) {
      return res.status(400).json({
        status: 'error',
        message: `Kuota tidak boleh kurang dari jumlah relawan yang sudah diterima (${acceptedCount}).`,
      });
    }

    const updated = await prisma.event.update({
      where: { id: eventId },
      data,
      include: {
        coordinator: {
          select: { id: true, name: true, email: true },
        },
        registrations: {
          select: { id: true, status: true },
        },
      },
    });

    return res.json({
      status: 'success',
      message: 'Program kerja berhasil diperbarui',
      data: formatCoordinatorEvent(updated),
    });
  } catch (error) {
    console.error('Coordinator update event error:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal memperbarui program kerja',
    });
  }
});

// PATCH /api/coordinator/events/:id/status
router.patch('/events/:id/status', async (req, res) => {
  try {
    const eventId = parsePositiveIntId(req.params.id);
    if (!eventId) {
      return res.status(400).json({
        status: 'error',
        message: 'ID program kerja tidak valid',
      });
    }

    const status = typeof req.body?.status === 'string' ? req.body.status.trim().toUpperCase() : '';
    if (!ALLOWED_EVENT_STATUSES.includes(status)) {
      return res.status(400).json({
        status: 'error',
        message: 'Status kegiatan harus berupa DRAFT, OPEN, atau CLOSED.',
      });
    }

    const existing = await prisma.event.findUnique({ where: { id: eventId } });
    if (!existing) {
      return res.status(404).json({
        status: 'error',
        message: 'Program kerja tidak ditemukan',
      });
    }

    const updated = await prisma.event.update({
      where: { id: eventId },
      data: { status },
      include: {
        coordinator: {
          select: { id: true, name: true, email: true },
        },
        registrations: {
          select: { id: true, status: true },
        },
      },
    });

    return res.json({
      status: 'success',
      message: 'Status program kerja berhasil diperbarui',
      data: formatCoordinatorEvent(updated),
    });
  } catch (error) {
    console.error('Coordinator status event error:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal mengubah status program kerja',
    });
  }
});

// DELETE /api/coordinator/events/:id
router.delete('/events/:id', async (req, res) => {
  try {
    const eventId = parsePositiveIntId(req.params.id);
    if (!eventId) {
      return res.status(400).json({
        status: 'error',
        message: 'ID program kerja tidak valid',
      });
    }

    const existing = await prisma.event.findUnique({ where: { id: eventId } });
    if (!existing) {
      return res.status(404).json({
        status: 'error',
        message: 'Program kerja tidak ditemukan',
      });
    }

    await prisma.$transaction(async (tx) => {
      const regs = await tx.registration.findMany({
        where: { eventId },
        select: { id: true, interviewSchedule: { select: { id: true } } },
      });

      const scheduleIds = regs
        .map((r) => r.interviewSchedule?.id)
        .filter((id) => typeof id === 'number');

      if (scheduleIds.length > 0) {
        await tx.interviewAssessment.deleteMany({
          where: { interviewScheduleId: { in: scheduleIds } },
        });
        await tx.interviewSchedule.deleteMany({
          where: { id: { in: scheduleIds } },
        });
      }

      if (regs.length > 0) {
        await tx.registration.deleteMany({
          where: { eventId },
        });
      }

      await tx.event.delete({
        where: { id: eventId },
      });
    });

    return res.json({
      status: 'success',
      message: 'Program kerja dan pendaftaran terkait berhasil dihapus',
    });
  } catch (error) {
    console.error('Coordinator delete event error:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal menghapus program kerja',
    });
  }
});

// GET /api/coordinator/registrations?search=...&eventId=...&status=...&sort=desc|asc
router.get('/registrations', async (req, res) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const rawEventId = typeof req.query.eventId === 'string' ? req.query.eventId.trim() : '';
    const rawStatus = typeof req.query.status === 'string' ? req.query.status.trim().toUpperCase() : '';
    const sort = req.query.sort === 'asc' ? 'asc' : 'desc';

    const where = {};

    if (rawEventId && rawEventId.toUpperCase() !== 'SEMUA') {
      const parsedEventId = parsePositiveIntId(rawEventId);
      if (!parsedEventId) {
        return res.status(400).json({
          status: 'error',
          message: 'Parameter eventId tidak valid',
        });
      }
      where.eventId = parsedEventId;
    }

    if (rawStatus && rawStatus !== 'SEMUA') {
      if (rawStatus === 'MENUNGGU' || rawStatus === 'PENDING') {
        where.status = 'PENDING';
      } else if (rawStatus === 'LOLOS_ADMINISTRASI') {
        where.status = {
          in: ['ADMINISTRATIVE_PASSED', 'INTERVIEW', 'ACCEPTED', 'REJECTED'],
        };
      } else if (rawStatus === 'TIDAK_LOLOS' || rawStatus === 'ADMINISTRATIVE_FAILED') {
        where.status = 'ADMINISTRATIVE_FAILED';
      } else if (ALLOWED_REGISTRATION_STATUSES.includes(rawStatus)) {
        where.status = rawStatus;
      } else {
        return res.status(400).json({
          status: 'error',
          message: 'Parameter status pendaftar tidak valid',
        });
      }
    }

    if (search) {
      where.OR = [
        { division: { contains: search, mode: 'insensitive' } },
        { volunteer: { name: { contains: search, mode: 'insensitive' } } },
        { volunteer: { email: { contains: search, mode: 'insensitive' } } },
        { event: { title: { contains: search, mode: 'insensitive' } } },
      ];
    }

    const [registrations, events, allStatusRows] = await Promise.all([
      prisma.registration.findMany({
        where,
        include: REGISTRATION_INCLUDE,
        orderBy: { appliedAt: sort },
      }),
      prisma.event.findMany({
        select: { id: true, title: true, status: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.registration.findMany({
        select: { status: true },
      }),
    ]);

    const counts = {
      total: allStatusRows.length,
      pending: allStatusRows.filter((r) => r.status === 'PENDING').length,
      administrativePassed: allStatusRows.filter((r) =>
        ['ADMINISTRATIVE_PASSED', 'INTERVIEW', 'ACCEPTED', 'REJECTED'].includes(r.status)
      ).length,
      administrativeFailed: allStatusRows.filter((r) => r.status === 'ADMINISTRATIVE_FAILED').length,
    };

    return res.json({
      status: 'success',
      data: {
        registrations: registrations.map(formatCoordinatorRegistration),
        events,
        counts,
      },
    });
  } catch (error) {
    console.error('Coordinator registrations list error:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal mengambil daftar pendaftar',
    });
  }
});

// GET /api/coordinator/registrations/:id
router.get('/registrations/:id', async (req, res) => {
  try {
    const registrationId = parsePositiveIntId(req.params.id);
    if (!registrationId) {
      return res.status(400).json({
        status: 'error',
        message: 'ID pendaftaran tidak valid',
      });
    }

    const registration = await prisma.registration.findUnique({
      where: { id: registrationId },
      include: REGISTRATION_INCLUDE,
    });

    if (!registration) {
      return res.status(404).json({
        status: 'error',
        message: 'Data pendaftar tidak ditemukan',
      });
    }

    return res.json({
      status: 'success',
      data: formatCoordinatorRegistration(registration),
    });
  } catch (error) {
    console.error('Coordinator registration detail error:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal mengambil detail pendaftar',
    });
  }
});

// PATCH /api/coordinator/registrations/:id/administration
router.patch('/registrations/:id/administration', async (req, res) => {
  try {
    const registrationId = parsePositiveIntId(req.params.id);
    if (!registrationId) {
      return res.status(400).json({
        status: 'error',
        message: 'ID pendaftaran tidak valid',
      });
    }

    const nextStatus =
      typeof req.body?.status === 'string' ? req.body.status.trim().toUpperCase() : '';
    if (!ALLOWED_ADMIN_STATUSES.includes(nextStatus)) {
      return res.status(400).json({
        status: 'error',
        message:
          'Status verifikasi administrasi harus berupa PENDING, ADMINISTRATIVE_PASSED, atau ADMINISTRATIVE_FAILED.',
      });
    }

    const rawNotes = req.body?.adminNotes;
    if (rawNotes !== undefined && rawNotes !== null && typeof rawNotes !== 'string') {
      return res.status(400).json({
        status: 'error',
        message: 'Catatan verifikasi administrasi harus berupa teks.',
      });
    }

    const adminNotes = typeof rawNotes === 'string' ? rawNotes.trim() : '';
    if (adminNotes.length > 1000) {
      return res.status(400).json({
        status: 'error',
        message: 'Catatan verifikasi administrasi maksimal 1000 karakter.',
      });
    }

    const existing = await prisma.registration.findUnique({
      where: { id: registrationId },
      include: {
        interviewSchedule: { select: { id: true } },
      },
    });

    if (!existing) {
      return res.status(404).json({
        status: 'error',
        message: 'Data pendaftar tidak ditemukan',
      });
    }

    if (
      existing.interviewSchedule ||
      ['INTERVIEW', 'ACCEPTED', 'REJECTED'].includes(existing.status)
    ) {
      return res.status(400).json({
        status: 'error',
        message:
          'Status administrasi tidak dapat diubah karena kandidat sudah memasuki tahap wawancara atau keputusan akhir.',
      });
    }

    const updated = await prisma.registration.update({
      where: { id: registrationId },
      data: {
        status: nextStatus,
        adminNotes: adminNotes || null,
        adminReviewedAt: nextStatus === 'PENDING' ? null : new Date(),
      },
      include: REGISTRATION_INCLUDE,
    });

    return res.json({
      status: 'success',
      message: 'Status verifikasi administrasi berhasil diperbarui',
      data: formatCoordinatorRegistration(updated),
    });
  } catch (error) {
    console.error('Coordinator update administration error:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal menyimpan verifikasi administrasi',
    });
  }
});

// Helper cek bentrok jadwal wawancara aktif pada tanggal dan pewawancara yang sama
async function hasInterviewConflict({ date, startTime, endTime, interviewerName, excludeScheduleId = null }) {
  const newStart = parseTimeToMinutes(startTime);
  const newEnd = parseTimeToMinutes(endTime);
  if (newStart === null || newEnd === null) return false;

  const activeSchedules = await prisma.interviewSchedule.findMany({
    where: {
      status: 'SCHEDULED',
      ...(excludeScheduleId ? { id: { not: excludeScheduleId } } : {}),
    },
    select: {
      id: true,
      scheduledAt: true,
      endTime: true,
      interviewerName: true,
    },
  });

  const normalizedInterviewer = interviewerName.trim().toLowerCase();

  return activeSchedules.some((sch) => {
    const parts = formatWibDateParts(sch.scheduledAt);
    if (parts.date !== date) return false;

    const schInterviewer = (sch.interviewerName || '').trim().toLowerCase();
    if (schInterviewer && normalizedInterviewer && schInterviewer !== normalizedInterviewer) {
      return false;
    }

    const existStart = parseTimeToMinutes(parts.startTime);
    const existEnd = parseTimeToMinutes(sch.endTime) ?? (existStart !== null ? existStart + 30 : null);
    if (existStart === null || existEnd === null) return false;

    return newStart < existEnd && newEnd > existStart;
  });
}

// GET /api/coordinator/interviews?search=...&eventId=...&status=...&date=YYYY-MM-DD
router.get('/interviews', async (req, res) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    const rawEventId = typeof req.query.eventId === 'string' ? req.query.eventId.trim() : '';
    const rawStatus = typeof req.query.status === 'string' ? req.query.status.trim().toUpperCase() : '';
    const rawDate = typeof req.query.date === 'string' ? req.query.date.trim() : '';

    let parsedEventId = null;
    if (rawEventId && rawEventId.toUpperCase() !== 'SEMUA') {
      parsedEventId = parsePositiveIntId(rawEventId);
      if (!parsedEventId) {
        return res.status(400).json({
          status: 'error',
          message: 'Parameter eventId tidak valid',
        });
      }
    }

    const [eligibleRegs, events, coordinators] = await Promise.all([
      prisma.registration.findMany({
        where: {
          status: {
            in: ['ADMINISTRATIVE_PASSED', 'INTERVIEW', 'ACCEPTED', 'REJECTED'],
          },
          ...(parsedEventId ? { eventId: parsedEventId } : {}),
        },
        include: REGISTRATION_INCLUDE,
        orderBy: { appliedAt: 'desc' },
      }),
      prisma.event.findMany({
        select: { id: true, title: true, status: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.findMany({
        where: { role: 'KOORDINATOR' },
        select: { id: true, name: true, email: true },
        orderBy: { name: 'asc' },
      }),
    ]);

    const formattedAll = eligibleRegs.map(formatCoordinatorRegistration);

    const counts = {
      eligible: formattedAll.length,
      unscheduled: formattedAll.filter((r) => !r.interviewSchedule).length,
      scheduled: formattedAll.filter((r) => r.interviewSchedule?.status === 'SCHEDULED').length,
      completed: formattedAll.filter(
        (r) => r.interviewSchedule?.status === 'COMPLETED' || r.interviewSchedule?.hasAssessment
      ).length,
      cancelled: formattedAll.filter((r) => r.interviewSchedule?.status === 'CANCELLED').length,
      pendingAssessment: formattedAll.filter(
        (r) => r.interviewSchedule?.status === 'COMPLETED' && !r.interviewSchedule?.hasAssessment
      ).length,
      assessed: formattedAll.filter((r) => r.interviewSchedule?.hasAssessment).length,
    };

    const filtered = formattedAll.filter((reg) => {
      if (search) {
        const hay = [
          reg.volunteer?.name,
          reg.volunteer?.email,
          reg.division,
          reg.event?.title,
          reg.interviewSchedule?.interviewerName,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(search)) return false;
      }

      if (rawStatus && rawStatus !== 'SEMUA') {
        if (rawStatus === 'BELUM_DIJADWALKAN') {
          if (reg.interviewSchedule) return false;
        } else if (ALLOWED_INTERVIEW_STATUSES.includes(rawStatus)) {
          if (reg.interviewSchedule?.status !== rawStatus) return false;
        } else if (rawStatus === 'BELUM_DINILAI') {
          const done =
            reg.interviewSchedule?.status === 'COMPLETED' || reg.interviewSchedule?.hasAssessment;
          if (!done || reg.interviewSchedule?.hasAssessment) return false;
        } else if (rawStatus === 'SUDAH_DINILAI') {
          if (!reg.interviewSchedule?.hasAssessment) return false;
        }
      }

      if (rawDate) {
        if (reg.interviewSchedule?.date !== rawDate) return false;
      }

      return true;
    });

    filtered.sort((a, b) => {
      if (a.interviewSchedule && b.interviewSchedule) {
        return new Date(a.interviewSchedule.scheduledAt) - new Date(b.interviewSchedule.scheduledAt);
      }
      if (a.interviewSchedule) return -1;
      if (b.interviewSchedule) return 1;
      return new Date(b.appliedAt) - new Date(a.appliedAt);
    });

    return res.json({
      status: 'success',
      data: {
        items: filtered,
        unscheduledCandidates: formattedAll.filter((r) => !r.interviewSchedule),
        events,
        interviewers: coordinators,
        counts,
      },
    });
  } catch (error) {
    console.error('Coordinator interviews list error:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal mengambil data jadwal dan penilaian wawancara',
    });
  }
});

// POST /api/coordinator/interviews
router.post('/interviews', async (req, res) => {
  try {
    const registrationId = parsePositiveIntId(req.body?.registrationId);
    if (!registrationId) {
      return res.status(400).json({
        status: 'error',
        message: 'Pilih kandidat pendaftaran yang valid.',
      });
    }

    const { errors, data } = validateInterviewPayload(req.body || {});
    if (errors.length > 0) {
      return res.status(400).json({
        status: 'error',
        message: errors[0],
        errors,
      });
    }

    const existingReg = await prisma.registration.findUnique({
      where: { id: registrationId },
      include: { interviewSchedule: { select: { id: true } } },
    });

    if (!existingReg) {
      return res.status(404).json({
        status: 'error',
        message: 'Data pendaftar tidak ditemukan',
      });
    }

    if (existingReg.status !== 'ADMINISTRATIVE_PASSED' && existingReg.status !== 'INTERVIEW') {
      return res.status(400).json({
        status: 'error',
        message: 'Hanya kandidat yang lolos seleksi administrasi yang dapat dijadwalkan wawancara.',
      });
    }

    if (existingReg.interviewSchedule) {
      return res.status(409).json({
        status: 'error',
        message: 'Kandidat ini sudah memiliki jadwal wawancara. Gunakan fitur ubah jadwal.',
      });
    }

    const conflict = await hasInterviewConflict({
      date: data.date,
      startTime: data.startTime,
      endTime: data.endTime,
      interviewerName: data.interviewerName,
    });

    if (conflict) {
      return res.status(409).json({
        status: 'error',
        message: `Jadwal bentrok dengan sesi wawancara aktif pewawancara "${data.interviewerName}" pada tanggal ${data.date}.`,
      });
    }

    const updatedReg = await prisma.$transaction(async (tx) => {
      await tx.interviewSchedule.create({
        data: {
          registrationId,
          scheduledAt: data.scheduledAt,
          endTime: data.endTime,
          method: data.method,
          location: data.location,
          meetingLink: data.meetingLink,
          interviewerName: data.interviewerName,
          notes: data.notes,
          status: 'SCHEDULED',
        },
      });

      return tx.registration.update({
        where: { id: registrationId },
        data: { status: 'INTERVIEW' },
        include: REGISTRATION_INCLUDE,
      });
    });

    return res.status(201).json({
      status: 'success',
      message: 'Jadwal wawancara berhasil dibuat dan disimpan ke database',
      data: formatCoordinatorRegistration(updatedReg),
    });
  } catch (error) {
    console.error('Coordinator create interview error:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal menyimpan jadwal wawancara',
    });
  }
});

// PUT /api/coordinator/interviews/:id
router.put('/interviews/:id', async (req, res) => {
  try {
    const scheduleId = parsePositiveIntId(req.params.id);
    if (!scheduleId) {
      return res.status(400).json({
        status: 'error',
        message: 'ID jadwal wawancara tidak valid',
      });
    }

    const existingSchedule = await prisma.interviewSchedule.findUnique({
      where: { id: scheduleId },
      include: {
        registration: { select: { id: true, status: true } },
        assessment: { select: { id: true } },
      },
    });

    if (!existingSchedule) {
      return res.status(404).json({
        status: 'error',
        message: 'Jadwal wawancara tidak ditemukan',
      });
    }

    const { errors, data } = validateInterviewPayload(req.body || {});
    if (errors.length > 0) {
      return res.status(400).json({
        status: 'error',
        message: errors[0],
        errors,
      });
    }

    const requestedStatus =
      typeof req.body?.status === 'string' && req.body.status.trim()
        ? req.body.status.trim().toUpperCase()
        : existingSchedule.status;

    if (!ALLOWED_INTERVIEW_STATUSES.includes(requestedStatus)) {
      return res.status(400).json({
        status: 'error',
        message: 'Status wawancara harus SCHEDULED, COMPLETED, atau CANCELLED.',
      });
    }

    if (existingSchedule.assessment && requestedStatus === 'CANCELLED') {
      return res.status(400).json({
        status: 'error',
        message: 'Jadwal yang sudah memiliki penilaian wawancara tidak dapat dibatalkan.',
      });
    }

    if (requestedStatus === 'SCHEDULED') {
      const conflict = await hasInterviewConflict({
        date: data.date,
        startTime: data.startTime,
        endTime: data.endTime,
        interviewerName: data.interviewerName,
        excludeScheduleId: scheduleId,
      });

      if (conflict) {
        return res.status(409).json({
          status: 'error',
          message: `Jadwal bentrok dengan sesi wawancara aktif pewawancara "${data.interviewerName}" pada tanggal ${data.date}.`,
        });
      }
    }

    const updatedSchedule = await prisma.interviewSchedule.update({
      where: { id: scheduleId },
      data: {
        scheduledAt: data.scheduledAt,
        endTime: data.endTime,
        method: data.method,
        location: data.location,
        meetingLink: data.meetingLink,
        interviewerName: data.interviewerName,
        notes: data.notes,
        status: requestedStatus,
      },
    });

    const refreshedReg = await prisma.registration.findUnique({
      where: { id: updatedSchedule.registrationId },
      include: REGISTRATION_INCLUDE,
    });

    return res.json({
      status: 'success',
      message: 'Jadwal wawancara berhasil diperbarui',
      data: formatCoordinatorRegistration(refreshedReg),
    });
  } catch (error) {
    console.error('Coordinator update interview error:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal memperbarui jadwal wawancara',
    });
  }
});

// PATCH /api/coordinator/interviews/:id/status
router.patch('/interviews/:id/status', async (req, res) => {
  try {
    const scheduleId = parsePositiveIntId(req.params.id);
    if (!scheduleId) {
      return res.status(400).json({
        status: 'error',
        message: 'ID jadwal wawancara tidak valid',
      });
    }

    const nextStatus =
      typeof req.body?.status === 'string' ? req.body.status.trim().toUpperCase() : '';
    if (!ALLOWED_INTERVIEW_STATUSES.includes(nextStatus)) {
      return res.status(400).json({
        status: 'error',
        message: 'Status wawancara harus SCHEDULED, COMPLETED, atau CANCELLED.',
      });
    }

    const existingSchedule = await prisma.interviewSchedule.findUnique({
      where: { id: scheduleId },
      include: {
        assessment: { select: { id: true } },
        registration: { select: { id: true, status: true } },
      },
    });

    if (!existingSchedule) {
      return res.status(404).json({
        status: 'error',
        message: 'Jadwal wawancara tidak ditemukan',
      });
    }

    if (existingSchedule.assessment && nextStatus !== 'COMPLETED') {
      return res.status(400).json({
        status: 'error',
        message: 'Wawancara yang sudah memiliki penilaian harus tetap berstatus COMPLETED.',
      });
    }

    const rawNotes = req.body?.notes;
    if (rawNotes !== undefined && rawNotes !== null && typeof rawNotes !== 'string') {
      return res.status(400).json({
        status: 'error',
        message: 'Catatan pelaksanaan harus berupa teks.',
      });
    }

    const trimmedNotes = typeof rawNotes === 'string' ? rawNotes.trim() : '';
    if (trimmedNotes.length > 1000) {
      return res.status(400).json({
        status: 'error',
        message: 'Catatan pelaksanaan maksimal 1000 karakter.',
      });
    }

    const updateData = { status: nextStatus };
    if (rawNotes !== undefined) {
      updateData.notes = trimmedNotes || null;
    }

    await prisma.interviewSchedule.update({
      where: { id: scheduleId },
      data: updateData,
    });

    const refreshedReg = await prisma.registration.findUnique({
      where: { id: existingSchedule.registrationId },
      include: REGISTRATION_INCLUDE,
    });

    return res.json({
      status: 'success',
      message: 'Status wawancara berhasil diperbarui',
      data: formatCoordinatorRegistration(refreshedReg),
    });
  } catch (error) {
    console.error('Coordinator status interview error:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal memperbarui status wawancara',
    });
  }
});

// DELETE /api/coordinator/interviews/:id
router.delete('/interviews/:id', async (req, res) => {
  try {
    const scheduleId = parsePositiveIntId(req.params.id);
    if (!scheduleId) {
      return res.status(400).json({
        status: 'error',
        message: 'ID jadwal wawancara tidak valid',
      });
    }

    const existingSchedule = await prisma.interviewSchedule.findUnique({
      where: { id: scheduleId },
      include: {
        registration: { select: { id: true, status: true } },
        assessment: { select: { id: true } },
      },
    });

    if (!existingSchedule) {
      return res.status(404).json({
        status: 'error',
        message: 'Jadwal wawancara tidak ditemukan',
      });
    }

    if (
      existingSchedule.registration?.status === 'ACCEPTED' ||
      existingSchedule.registration?.status === 'REJECTED'
    ) {
      return res.status(400).json({
        status: 'error',
        message: 'Jadwal wawancara tidak dapat dihapus karena kandidat sudah memiliki keputusan akhir.',
      });
    }

    await prisma.$transaction(async (tx) => {
      if (existingSchedule.assessment) {
        await tx.interviewAssessment.delete({
          where: { id: existingSchedule.assessment.id },
        });
      }

      await tx.interviewSchedule.delete({
        where: { id: scheduleId },
      });

      if (existingSchedule.registration?.status === 'INTERVIEW') {
        await tx.registration.update({
          where: { id: existingSchedule.registrationId },
          data: { status: 'ADMINISTRATIVE_PASSED' },
        });
      }
    });

    return res.json({
      status: 'success',
      message: 'Jadwal wawancara berhasil dihapus',
    });
  } catch (error) {
    console.error('Coordinator delete interview error:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal menghapus jadwal wawancara',
    });
  }
});

// PUT /api/coordinator/interviews/:id/assessment
router.put('/interviews/:id/assessment', async (req, res) => {
  try {
    const scheduleId = parsePositiveIntId(req.params.id);
    if (!scheduleId) {
      return res.status(400).json({
        status: 'error',
        message: 'ID jadwal wawancara tidak valid',
      });
    }

    const existingSchedule = await prisma.interviewSchedule.findUnique({
      where: { id: scheduleId },
      include: { registration: { select: { id: true, status: true } } },
    });

    if (!existingSchedule) {
      return res.status(404).json({
        status: 'error',
        message: 'Jadwal wawancara tidak ditemukan',
      });
    }

    if (existingSchedule.status === 'CANCELLED') {
      return res.status(400).json({
        status: 'error',
        message: 'Wawancara yang dibatalkan tidak dapat dinilai.',
      });
    }

    const scoreFields = [
      ['motivasi', 'motivationScore'],
      ['komunikasi', 'communicationScore'],
      ['kerjaSama', 'teamworkScore'],
      ['komitmen', 'commitmentScore'],
      ['kesesuaianMinat', 'fitScore'],
    ];

    const parsedScores = {};
    let total = 0;

    for (const [inputKey, dbKey] of scoreFields) {
      const val = Number(req.body?.[inputKey]);
      if (!Number.isInteger(val) || val < 1 || val > 5) {
        return res.status(400).json({
          status: 'error',
          message: 'Seluruh kriteria penilaian wajib diisi dengan bilangan bulat skala 1 hingga 5.',
        });
      }
      parsedScores[dbKey] = val;
      total += val;
    }

    const rawComments = req.body?.comments ?? req.body?.catatanPenilai;
    if (rawComments !== undefined && rawComments !== null && typeof rawComments !== 'string') {
      return res.status(400).json({
        status: 'error',
        message: 'Catatan penilaian harus berupa teks.',
      });
    }
    const comments = typeof rawComments === 'string' ? rawComments.trim() : '';
    if (comments.length > 2000) {
      return res.status(400).json({
        status: 'error',
        message: 'Catatan penilaian maksimal 2000 karakter.',
      });
    }

    const rawRecommendation = req.body?.recommendation;
    if (
      rawRecommendation !== undefined &&
      rawRecommendation !== null &&
      typeof rawRecommendation !== 'string'
    ) {
      return res.status(400).json({
        status: 'error',
        message: 'Rekomendasi penilaian harus berupa teks.',
      });
    }
    const average = Number((total / 5).toFixed(1));
    const defaultRec =
      average >= 4.0
        ? 'Direkomendasikan'
        : average >= 3.0
          ? 'Dipertimbangkan'
          : 'Tidak Direkomendasikan';
    const recommendation =
      typeof rawRecommendation === 'string' && rawRecommendation.trim()
        ? rawRecommendation.trim()
        : defaultRec;

    if (recommendation.length > 100) {
      return res.status(400).json({
        status: 'error',
        message: 'Rekomendasi maksimal 100 karakter.',
      });
    }

    await prisma.$transaction(async (tx) => {
      await tx.interviewAssessment.upsert({
        where: { interviewScheduleId: scheduleId },
        update: {
          ...parsedScores,
          score: average,
          comments: comments || null,
          recommendation,
        },
        create: {
          interviewScheduleId: scheduleId,
          ...parsedScores,
          score: average,
          comments: comments || null,
          recommendation,
        },
      });

      if (existingSchedule.status !== 'COMPLETED') {
        await tx.interviewSchedule.update({
          where: { id: scheduleId },
          data: { status: 'COMPLETED' },
        });
      }
    });

    const refreshedReg = await prisma.registration.findUnique({
      where: { id: existingSchedule.registrationId },
      include: REGISTRATION_INCLUDE,
    });

    return res.json({
      status: 'success',
      message: 'Penilaian wawancara berhasil disimpan ke database',
      data: formatCoordinatorRegistration(refreshedReg),
    });
  } catch (error) {
    console.error('Coordinator save assessment error:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal menyimpan penilaian wawancara',
    });
  }
});

function createCoordinatorToken(user) {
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

function formatAcceptedVolunteer(user) {
  const skillsList =
    typeof user.skills === 'string' && user.skills.trim()
      ? user.skills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

  const regs = Array.isArray(user.registrations)
    ? user.registrations.map((reg) => ({
        id: reg.id,
        eventId: reg.eventId,
        eventTitle: reg.event?.title || 'Kegiatan',
        eventLocation: reg.event?.location || '',
        eventDate: reg.event?.eventDate || null,
        eventStatus: reg.event?.status || '',
        division: reg.division || 'Umum',
        motivation: reg.motivation || '',
        status: reg.status,
        statusLabel: mapRegistrationStatusLabel(reg),
        appliedAt: reg.appliedAt,
        updatedAt: reg.updatedAt,
        isAccepted: reg.status === 'ACCEPTED',
        interviewScore: reg.interviewSchedule?.assessment?.score ?? null,
        recommendation: reg.interviewSchedule?.assessment?.recommendation || '',
      }))
    : [];

  const acceptedRegistrations = regs.filter((r) => r.status === 'ACCEPTED');

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone || '',
    skills: skillsList,
    skillsText: user.skills || '',
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    acceptedCount: acceptedRegistrations.length,
    totalRegistrations: regs.length,
    acceptedRegistrations,
    registrations: regs,
  };
}

// GET /api/coordinator/volunteers
router.get('/volunteers', async (req, res) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    const skill = typeof req.query.skill === 'string' ? req.query.skill.trim() : '';

    const acceptedUsers = await prisma.user.findMany({
      where: {
        role: 'RELAWAN',
        registrations: {
          some: {
            status: 'ACCEPTED',
          },
        },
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
        registrations: {
          include: {
            event: {
              select: {
                id: true,
                title: true,
                location: true,
                eventDate: true,
                status: true,
              },
            },
            interviewSchedule: {
              include: {
                assessment: true,
              },
            },
          },
          orderBy: { appliedAt: 'desc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const formattedVolunteers = acceptedUsers.map(formatAcceptedVolunteer);

    const skillSet = new Set();
    formattedVolunteers.forEach((vol) => {
      vol.skills.forEach((item) => skillSet.add(item));
    });
    const availableSkills = Array.from(skillSet).sort((a, b) => a.localeCompare(b, 'id'));

    const filteredVolunteers = formattedVolunteers.filter((vol) => {
      const matchSearch =
        !search ||
        vol.name.toLowerCase().includes(search) ||
        vol.email.toLowerCase().includes(search) ||
        vol.phone.toLowerCase().includes(search) ||
        vol.skillsText.toLowerCase().includes(search) ||
        vol.acceptedRegistrations.some(
          (r) =>
            r.eventTitle.toLowerCase().includes(search) ||
            r.division.toLowerCase().includes(search)
        );

      const matchSkill =
        !skill ||
        skill === 'Semua' ||
        vol.skills.some((item) => item.toLowerCase() === skill.toLowerCase());

      return matchSearch && matchSkill;
    });

    return res.json({
      status: 'success',
      data: {
        volunteers: filteredVolunteers,
        availableSkills,
        total: filteredVolunteers.length,
      },
    });
  } catch (error) {
    console.error('Coordinator volunteers error:', error.message);

    return res.status(500).json({
      status: 'error',
      message: 'Gagal mengambil data relawan diterima',
    });
  }
});

// PUT /api/coordinator/profile
router.put('/profile', async (req, res) => {
  try {
    const rawName = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    const rawEmail = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const rawPhone =
      typeof req.body.phone === 'string' ? req.body.phone.replace(/\s+/g, '').trim() : '';
    const hasSkills = Object.prototype.hasOwnProperty.call(req.body || {}, 'skills');
    const rawSkills =
      hasSkills && typeof req.body.skills === 'string' ? req.body.skills.trim() : null;

    const errors = [];
    if (!rawName) {
      errors.push('Nama lengkap koordinator wajib diisi.');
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

    if (hasSkills && rawSkills && rawSkills.length > 500) {
      errors.push('Keahlian maksimal 500 karakter.');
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

    const updateData = {
      name: rawName,
      email: rawEmail,
      phone: rawPhone,
    };
    if (hasSkills) {
      updateData.skills = rawSkills || null;
    }

    const updatedUser = await prisma.user.update({
      where: { id: req.user.id },
      data: updateData,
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

    const token = createCoordinatorToken(updatedUser);

    return res.json({
      status: 'success',
      message: 'Data profil koordinator berhasil disimpan.',
      data: {
        user: updatedUser,
        token,
      },
    });
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({
        status: 'error',
        message: 'Akun koordinator tidak ditemukan.',
      });
    }
    if (error.code === 'P2002') {
      return res.status(409).json({
        status: 'error',
        message: 'Email tersebut sudah digunakan oleh akun lain.',
      });
    }
    console.error('Coordinator update profile error:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal menyimpan perubahan profil koordinator.',
    });
  }
});

// GET /api/coordinator/announcements?search=...&eventId=...&published=Semua|PUBLISHED|UNPUBLISHED
router.get('/announcements', async (req, res) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    const rawEventId = typeof req.query.eventId === 'string' ? req.query.eventId.trim() : '';
    const rawPublished =
      typeof req.query.published === 'string' ? req.query.published.trim().toUpperCase() : 'SEMUA';

    let parsedEventId = null;
    if (rawEventId && rawEventId.toUpperCase() !== 'SEMUA') {
      parsedEventId = parsePositiveIntId(rawEventId);
      if (!parsedEventId) {
        return res.status(400).json({
          status: 'error',
          message: 'Parameter eventId tidak valid',
        });
      }
    }

    const [evaluatedRegs, events] = await Promise.all([
      prisma.registration.findMany({
        where: {
          OR: [
            { interviewSchedule: { is: { assessment: { isNot: null } } } },
            { status: { in: ['ACCEPTED', 'REJECTED'] } },
          ],
        },
        include: REGISTRATION_INCLUDE,
        orderBy: { appliedAt: 'desc' },
      }),
      prisma.event.findMany({
        select: { id: true, title: true, status: true, quota: true },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const formattedAll = evaluatedRegs.map(formatCoordinatorRegistration);

    const counts = {
      totalEvaluated: formattedAll.length,
      pendingDecision: formattedAll.filter((r) => !r.hasFinalDecision).length,
      decided: formattedAll.filter((r) => r.hasFinalDecision).length,
      published: formattedAll.filter((r) => r.hasFinalDecision && r.announcementPublished).length,
      pendingPublish: formattedAll.filter((r) => r.hasFinalDecision && !r.announcementPublished)
        .length,
    };

    const filtered = formattedAll.filter((reg) => {
      if (parsedEventId && reg.eventId !== parsedEventId) return false;

      if (rawPublished === 'PUBLISHED' || rawPublished === 'DIUMUMKAN') {
        if (!reg.announcementPublished) return false;
      } else if (rawPublished === 'UNPUBLISHED' || rawPublished === 'BELUM_DIUMUMKAN') {
        if (reg.announcementPublished) return false;
      }

      if (search) {
        const hay = [
          reg.volunteer?.name,
          reg.volunteer?.email,
          reg.division,
          reg.event?.title,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(search)) return false;
      }

      return true;
    });

    filtered.sort((a, b) => {
      if (!a.hasFinalDecision && b.hasFinalDecision) return -1;
      if (a.hasFinalDecision && !b.hasFinalDecision) return 1;
      if (!a.announcementPublished && b.announcementPublished) return -1;
      if (a.announcementPublished && !b.announcementPublished) return 1;
      return new Date(b.appliedAt) - new Date(a.appliedAt);
    });

    return res.json({
      status: 'success',
      data: {
        items: filtered,
        events,
        counts,
      },
    });
  } catch (error) {
    console.error('Coordinator announcements list error:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal mengambil data pengumuman hasil seleksi',
    });
  }
});

// PATCH /api/coordinator/registrations/:id/final-decision
router.patch('/registrations/:id/final-decision', async (req, res) => {
  try {
    const registrationId = parsePositiveIntId(req.params.id);
    if (!registrationId) {
      return res.status(400).json({
        status: 'error',
        message: 'ID pendaftaran tidak valid',
      });
    }

    const decision =
      typeof req.body?.decision === 'string' ? req.body.decision.trim().toUpperCase() : '';
    if (decision !== 'ACCEPTED' && decision !== 'REJECTED') {
      return res.status(400).json({
        status: 'error',
        message: 'Keputusan akhir harus berupa ACCEPTED atau REJECTED.',
      });
    }

    const rawNotes = req.body?.finalNotes;
    if (rawNotes !== undefined && rawNotes !== null && typeof rawNotes !== 'string') {
      return res.status(400).json({
        status: 'error',
        message: 'Catatan keputusan akhir harus berupa teks.',
      });
    }

    const finalNotes = typeof rawNotes === 'string' ? rawNotes.trim() : '';
    if (finalNotes.length > 2000) {
      return res.status(400).json({
        status: 'error',
        message: 'Catatan keputusan akhir maksimal 2000 karakter.',
      });
    }

    const existing = await prisma.registration.findUnique({
      where: { id: registrationId },
      include: {
        event: { select: { id: true, title: true, quota: true } },
        interviewSchedule: {
          include: { assessment: { select: { id: true } } },
        },
      },
    });

    if (!existing) {
      return res.status(404).json({
        status: 'error',
        message: 'Data pendaftar tidak ditemukan',
      });
    }

    const hasAssessment = Boolean(existing.interviewSchedule?.assessment);
    const alreadyFinalized = existing.status === 'ACCEPTED' || existing.status === 'REJECTED';
    if (!hasAssessment && !alreadyFinalized) {
      return res.status(400).json({
        status: 'error',
        message:
          'Keputusan akhir hanya dapat ditetapkan setelah kandidat memiliki penilaian wawancara.',
      });
    }

    if (decision === 'ACCEPTED' && existing.event) {
      const acceptedCount = await prisma.registration.count({
        where: {
          eventId: existing.eventId,
          status: 'ACCEPTED',
          id: { not: registrationId },
        },
      });
      if (acceptedCount >= existing.event.quota) {
        return res.status(400).json({
          status: 'error',
          message: `Kuota penerimaan relawan (${existing.event.quota}) untuk program kerja ini sudah penuh.`,
        });
      }
    }

    const defaultNote =
      decision === 'ACCEPTED'
        ? `Selamat! Anda dinyatakan lolos sebagai volunteer panitia divisi ${
            existing.division || 'Acara'
          } kepanitiaan UK-PSM.`
        : 'Terima kasih atas antusiasme dan partisipasi Anda dalam seluruh rangkaian seleksi volunteer UK-PSM.';

    const updated = await prisma.registration.update({
      where: { id: registrationId },
      data: {
        status: decision,
        finalNotes: finalNotes || defaultNote,
        finalDecidedAt: new Date(),
      },
      include: REGISTRATION_INCLUDE,
    });

    return res.json({
      status: 'success',
      message: 'Keputusan akhir seleksi berhasil disimpan ke database',
      data: formatCoordinatorRegistration(updated),
    });
  } catch (error) {
    console.error('Coordinator final decision error:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal menyimpan keputusan akhir seleksi',
    });
  }
});

// PATCH /api/coordinator/announcements/publish
router.patch('/announcements/publish', async (req, res) => {
  try {
    const published = req.body?.published;
    if (typeof published !== 'boolean') {
      return res.status(400).json({
        status: 'error',
        message: 'Status publikasi harus berupa nilai boolean.',
      });
    }

    const rawRegIds = Array.isArray(req.body?.registrationIds) ? req.body.registrationIds : null;
    const parsedRegIds = rawRegIds
      ? rawRegIds.map(parsePositiveIntId).filter((id) => id !== null)
      : null;

    if (rawRegIds && parsedRegIds.length !== rawRegIds.length) {
      return res.status(400).json({
        status: 'error',
        message: 'Terdapat ID pendaftaran yang tidak valid.',
      });
    }

    const parsedEventId = req.body?.eventId ? parsePositiveIntId(req.body.eventId) : null;
    if (req.body?.eventId && !parsedEventId) {
      return res.status(400).json({
        status: 'error',
        message: 'ID program kerja tidak valid.',
      });
    }

    if ((!parsedRegIds || parsedRegIds.length === 0) && !parsedEventId) {
      return res.status(400).json({
        status: 'error',
        message: 'Tentukan kandidat atau program kerja yang akan dipublikasikan.',
      });
    }

    const where = {
      status: { in: ['ACCEPTED', 'REJECTED'] },
      ...(parsedEventId ? { eventId: parsedEventId } : {}),
      ...(parsedRegIds && parsedRegIds.length > 0 ? { id: { in: parsedRegIds } } : {}),
    };

    const result = await prisma.registration.updateMany({
      where,
      data: {
        announcementPublished: published,
        announcementPublishedAt: published ? new Date() : null,
      },
    });

    if (result.count === 0) {
      return res.status(400).json({
        status: 'error',
        message: 'Tidak ada kandidat dengan keputusan akhir tersimpan yang dapat diproses.',
      });
    }

    return res.json({
      status: 'success',
      message: published
        ? `Pengumuman hasil seleksi untuk ${result.count} kandidat resmi dipublikasikan.`
        : `Publikasi pengumuman untuk ${result.count} kandidat berhasil dibatalkan sementara.`,
      data: {
        updatedCount: result.count,
        published,
      },
    });
  } catch (error) {
    console.error('Coordinator publish announcement error:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal memperbarui status publikasi pengumuman',
    });
  }
});

// GET /api/coordinator/reports?eventId=...&eventStatus=...
router.get('/reports', async (req, res) => {
  try {
    const rawEventId = typeof req.query.eventId === 'string' ? req.query.eventId.trim() : '';
    const rawEventStatus =
      typeof req.query.eventStatus === 'string' ? req.query.eventStatus.trim().toUpperCase() : '';

    let parsedEventId = null;
    if (rawEventId && rawEventId.toUpperCase() !== 'SEMUA') {
      parsedEventId = parsePositiveIntId(rawEventId);
      if (!parsedEventId) {
        return res.status(400).json({
          status: 'error',
          message: 'Parameter eventId tidak valid',
        });
      }
    }

    if (
      rawEventStatus &&
      rawEventStatus !== 'SEMUA' &&
      !ALLOWED_EVENT_STATUSES.includes(rawEventStatus)
    ) {
      return res.status(400).json({
        status: 'error',
        message: 'Parameter eventStatus harus DRAFT, OPEN, atau CLOSED.',
      });
    }

    const [allEvents, allRegistrations] = await Promise.all([
      prisma.event.findMany({
        select: {
          id: true,
          title: true,
          location: true,
          eventDate: true,
          quota: true,
          status: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.registration.findMany({
        include: REGISTRATION_INCLUDE,
        orderBy: { appliedAt: 'desc' },
      }),
    ]);

    const filteredEvents = allEvents.filter((evt) => {
      if (parsedEventId && evt.id !== parsedEventId) return false;
      if (rawEventStatus && rawEventStatus !== 'SEMUA' && evt.status !== rawEventStatus) {
        return false;
      }
      return true;
    });

    const filteredEventIds = new Set(filteredEvents.map((e) => e.id));
    const filteredRegs = allRegistrations.filter((r) => filteredEventIds.has(r.eventId));

    const EVENT_STATUS_LABELS = {
      DRAFT: 'Draft',
      OPEN: 'Dibuka',
      CLOSED: 'Ditutup',
    };

    const rekapPerKegiatan = filteredEvents.map((evt) => {
      const eventRegs = filteredRegs.filter((r) => r.eventId === evt.id);
      const evtStats = computeRegistrationStats(eventRegs);
      return {
        eventId: evt.id,
        title: evt.title,
        location: evt.location || '',
        eventDate: evt.eventDate,
        quota: evt.quota,
        status: evt.status,
        statusLabel: EVENT_STATUS_LABELS[evt.status] || evt.status,
        ...evtStats,
      };
    });

    const ringkasan = {
      totalKegiatan: filteredEvents.length,
      ...computeRegistrationStats(filteredRegs),
    };

    const detailedRegistrations = filteredRegs.map((reg) => {
      const sch = formatInterviewSchedule(reg.interviewSchedule);
      return {
        id: reg.id,
        volunteerName: reg.volunteer?.name || '-',
        volunteerEmail: reg.volunteer?.email || '-',
        volunteerPhone: reg.volunteer?.phone || '-',
        volunteerSkills: reg.volunteer?.skills || '-',
        eventId: reg.eventId,
        eventTitle: reg.event?.title || '-',
        division: reg.division || 'Umum',
        appliedAt: reg.appliedAt,
        status: reg.status,
        statusLabel: mapRegistrationStatusLabel(reg),
        interviewScheduleText: sch
          ? `${sch.date} (${sch.startTime}${sch.endTime ? `-${sch.endTime}` : ''})`
          : '-',
        interviewScore: sch?.assessment?.score ?? null,
        finalDecisionLabel:
          reg.status === 'ACCEPTED'
            ? 'Lolos Seleksi Akhir'
            : reg.status === 'REJECTED'
              ? 'Tidak Lolos Seleksi Akhir'
              : '-',
        announcementPublished: Boolean(reg.announcementPublished),
      };
    });

    return res.json({
      status: 'success',
      data: {
        events: allEvents.map((e) => ({ id: e.id, title: e.title, status: e.status })),
        ringkasan,
        rekapPerKegiatan,
        registrations: detailedRegistrations,
      },
    });
  } catch (error) {
    console.error('Coordinator reports error:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal memuat laporan rekapitulasi seleksi',
    });
  }
});

module.exports = router;
