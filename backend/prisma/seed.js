const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  const coordinatorPassword = await bcrypt.hash('koordinator123', 12);
  const coordinator = await prisma.user.upsert({
    where: { email: 'koordinator@volunteerhub.id' },
    update: {},
    create: {
      name: 'Budi Santoso',
      email: 'koordinator@volunteerhub.id',
      phone: '081234567890',
      password: coordinatorPassword,
      skills: 'Manajemen Acara, Kepemimpinan Tim',
      role: 'KOORDINATOR',
    },
  });

  const volunteerSeeds = [
    {
      name: 'Siti Rahma',
      email: 'relawan@volunteerhub.id',
      phone: '085678901234',
      passwordPlain: 'relawan123',
      skills: 'Acara, Humas',
    },
    {
      name: 'Dian Permata',
      email: 'dian@example.com',
      phone: '087890123456',
      passwordPlain: 'dian1234',
      skills: 'Publikasi dan Dokumentasi, Multimedia',
    },
    {
      name: 'Reza Firmansyah',
      email: 'reza@example.com',
      phone: '082345678901',
      passwordPlain: 'reza1234',
      skills: 'Stage Crew, Perlengkapan',
    },
  ];

  const volunteersByEmail = {};
  for (const v of volunteerSeeds) {
    const hashedPassword = await bcrypt.hash(v.passwordPlain, 12);
    const user = await prisma.user.upsert({
      where: { email: v.email },
      update: {},
      create: {
        name: v.name,
        email: v.email,
        phone: v.phone,
        password: hashedPassword,
        skills: v.skills,
        role: 'RELAWAN',
      },
    });
    volunteersByEmail[v.email] = user;
  }

  const eventSeeds = [
    {
      title: 'Konser Tahunan Paduan Suara UK-PSM: Harmoni Nusantara',
      description:
        'Konser tahunan UK-PSM yang membawakan aransemen paduan suara lagu daerah dan nasional Indonesia bersama orkestra mahasiswa.',
      location: 'Auditorium Utama Kampus, Gedung Teater Seni',
      eventDate: new Date('2027-05-18T18:30:00.000Z'),
      quota: 30,
      status: 'OPEN',
    },
    {
      title: 'Pentas Musik Kampus & Akustik Senja UK-PSM',
      description:
        'Pentas musik akustik ruang terbuka yang menampilkan ansambel vokal dan mini-orchestra UK-PSM.',
      location: 'Plaza Taman Budaya Kampus',
      eventDate: new Date('2027-06-08T16:00:00.000Z'),
      quota: 20,
      status: 'OPEN',
    },
  ];

  const eventsByTitle = {};
  for (const evt of eventSeeds) {
    let existing = await prisma.event.findFirst({
      where: { title: evt.title },
    });
    if (!existing) {
      existing = await prisma.event.create({
        data: {
          ...evt,
          coordinatorId: coordinator.id,
        },
      });
    }
    eventsByTitle[evt.title] = existing;
  }

  const regSeeds = [
    {
      volunteerEmail: 'relawan@volunteerhub.id',
      eventTitle: 'Konser Tahunan Paduan Suara UK-PSM: Harmoni Nusantara',
      division: 'Acara',
      motivation:
        'Berpengalaman menyusun rundown acara konser kampus dan koordinasi talent di belakang panggung.',
      status: 'PENDING',
      adminNotes: null,
      adminReviewedAt: null,
    },
    {
      volunteerEmail: 'dian@example.com',
      eventTitle: 'Konser Tahunan Paduan Suara UK-PSM: Harmoni Nusantara',
      division: 'Publikasi dan Dokumentasi',
      motivation:
        'Terbiasa mengerjakan desain publikasi media sosial serta dokumentasi foto dan video pertunjukan seni.',
      status: 'PENDING',
      adminNotes: null,
      adminReviewedAt: null,
    },
    {
      volunteerEmail: 'reza@example.com',
      eventTitle: 'Pentas Musik Kampus & Akustik Senja UK-PSM',
      division: 'Stage Crew',
      motivation:
        'Memiliki pengalaman setting sound system, mic condenser, dan tata lampu panggung akustik.',
      status: 'ADMINISTRATIVE_PASSED',
      adminNotes:
        'Kualifikasi teknis tata suara dan panggung sangat sesuai kebutuhan divisi Stage Crew.',
      adminReviewedAt: new Date(),
    },
  ];

  const relawanUji = await prisma.user.findUnique({
    where: { email: 'relawan.uji@example.com' },
  });
  if (relawanUji) {
    volunteersByEmail['relawan.uji@example.com'] = relawanUji;
    regSeeds.push({
      volunteerEmail: 'relawan.uji@example.com',
      eventTitle: 'Pentas Musik Kampus & Akustik Senja UK-PSM',
      division: 'Humas',
      motivation: 'Ingin berpartisipasi membantu publikasi dan hubungan tamu undangan.',
      status: 'ADMINISTRATIVE_FAILED',
      adminNotes: 'Berkas pengalaman kehumasan belum memenuhi kriteria minimum panitia.',
      adminReviewedAt: new Date(),
    });
  }

  for (const r of regSeeds) {
    const volunteer = volunteersByEmail[r.volunteerEmail];
    const event = eventsByTitle[r.eventTitle];
    if (!volunteer || !event) continue;

    await prisma.registration.upsert({
      where: {
        volunteerId_eventId: {
          volunteerId: volunteer.id,
          eventId: event.id,
        },
      },
      update: {},
      create: {
        volunteerId: volunteer.id,
        eventId: event.id,
        division: r.division,
        motivation: r.motivation,
        status: r.status,
        adminNotes: r.adminNotes,
        adminReviewedAt: r.adminReviewedAt,
      },
    });
  }

  console.log('Seed data PostgreSQL selesai.');
}

main()
  .catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
