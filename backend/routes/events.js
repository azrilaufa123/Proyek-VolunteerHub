const express = require('express');
const { PrismaClient } = require('@prisma/client');

const router = express.Router();
const prisma = new PrismaClient();

const DEFAULT_POSTER =
  'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1000&q=80';

function parsePositiveIntId(rawId) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) return null;
  return id;
}

function formatPublicEvent(evt) {
  const regs = Array.isArray(evt.registrations) ? evt.registrations : [];
  const acceptedRegistrations = regs.filter((r) => r.status === 'ACCEPTED').length;
  return {
    id: evt.id,
    title: evt.title,
    description: evt.description,
    location: evt.location || 'Kampus',
    eventDate: evt.eventDate,
    quota: evt.quota,
    status: evt.status,
    poster: DEFAULT_POSTER,
    organization: 'Unit Kegiatan Paduan Suara dan Musik (UK-PSM)',
    coordinatorName: evt.coordinator?.name || 'Panitia UK-PSM',
    totalRegistrations: regs.length,
    acceptedRegistrations,
    createdAt: evt.createdAt,
    updatedAt: evt.updatedAt,
  };
}

// GET /api/events?search=...&status=...&lokasi=...&sort=terbaru|terdekat
router.get('/', async (req, res) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    const rawStatus = typeof req.query.status === 'string' ? req.query.status.trim().toUpperCase() : '';
    const lokasi = typeof req.query.lokasi === 'string' ? req.query.lokasi.trim().toLowerCase() : '';
    const sort = req.query.sort === 'terdekat' ? 'terdekat' : 'terbaru';

    const [allPublishedEvents, totalVolunteers] = await Promise.all([
      prisma.event.findMany({
        where: {
          status: { in: ['OPEN', 'CLOSED'] },
        },
        include: {
          coordinator: {
            select: { name: true },
          },
          registrations: {
            select: { id: true, status: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count({ where: { role: 'RELAWAN' } }),
    ]);

    const formattedAll = allPublishedEvents.map(formatPublicEvent);

    const locationSet = new Set();
    formattedAll.forEach((evt) => {
      if (evt.location) {
        const part = evt.location.split(',')[1]?.trim() || evt.location.trim();
        if (part) locationSet.add(part);
      }
    });
    const availableLocations = Array.from(locationSet).sort((a, b) => a.localeCompare(b, 'id'));

    const statusMap = {
      DIBUKA: 'OPEN',
      OPEN: 'OPEN',
      DITUTUP: 'CLOSED',
      CLOSED: 'CLOSED',
    };
    const normalizedStatus = statusMap[rawStatus] || null;

    let filtered = formattedAll.filter((evt) => {
      if (normalizedStatus && evt.status !== normalizedStatus) return false;
      if (lokasi && lokasi !== 'semua' && !evt.location.toLowerCase().includes(lokasi)) {
        return false;
      }
      if (search) {
        const hay = `${evt.title} ${evt.description} ${evt.location}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    if (sort === 'terdekat') {
      filtered = [...filtered].sort((a, b) => {
        const timeA = a.eventDate ? new Date(a.eventDate).getTime() : Number.MAX_SAFE_INTEGER;
        const timeB = b.eventDate ? new Date(b.eventDate).getTime() : Number.MAX_SAFE_INTEGER;
        return timeA - timeB;
      });
    }

    const now = Date.now();
    const completedEvents = formattedAll.filter(
      (evt) =>
        evt.status === 'CLOSED' ||
        (evt.eventDate && new Date(evt.eventDate).getTime() < now)
    ).length;

    return res.json({
      status: 'success',
      data: {
        events: filtered,
        availableLocations,
        stats: {
          totalKegiatan: formattedAll.length,
          totalRelawan: totalVolunteers,
          kegiatanSelesai: completedEvents,
        },
      },
    });
  } catch (error) {
    console.error('Public events list error:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal memuat daftar program kerja dari database',
    });
  }
});

// GET /api/events/:id
router.get('/:id', async (req, res) => {
  try {
    const eventId = parsePositiveIntId(req.params.id);
    if (!eventId) {
      return res.status(400).json({
        status: 'error',
        message: 'ID program kerja tidak valid',
      });
    }

    const evt = await prisma.event.findFirst({
      where: {
        id: eventId,
        status: { in: ['OPEN', 'CLOSED'] },
      },
      include: {
        coordinator: {
          select: { name: true },
        },
        registrations: {
          select: { id: true, status: true },
        },
      },
    });

    if (!evt) {
      return res.status(404).json({
        status: 'error',
        message: 'Program kerja tidak ditemukan atau belum dipublikasikan',
      });
    }

    return res.json({
      status: 'success',
      data: formatPublicEvent(evt),
    });
  } catch (error) {
    console.error('Public event detail error:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal memuat detail program kerja',
    });
  }
});

module.exports = router;
