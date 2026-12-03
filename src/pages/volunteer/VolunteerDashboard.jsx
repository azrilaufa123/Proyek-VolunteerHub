// pages/volunteer/VolunteerDashboard.jsx
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList, CheckCircle2, Clock, XCircle, ArrowRight, Calendar, Search, Sparkles,
  Award, Megaphone, MapPin, Video, ExternalLink, Music2
} from 'lucide-react';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import { useAuth } from '../../context/AuthContext';
import { useVolunteerData } from '../../context/VolunteerDataContext';
import { formatDate } from '../../utils/dateHelpers';

export default function VolunteerDashboard() {
  const { currentUser } = useAuth();
  const { registrations, events, getEventById } = useVolunteerData();

  const allRegistrations = registrations();
  const allEvents = events();

  // Filter pendaftaran milik user yang login
  const myRegistrations = useMemo(() => {
    if (!currentUser) return [];
    return allRegistrations.filter((r) => r.userId === currentUser.id);
  }, [allRegistrations, currentUser]);

  // Statistik user
  const stats = useMemo(() => {
    const total = myRegistrations.length;
    const menunggu = myRegistrations.filter(
      (r) => r.statusSeleksi === 'Menunggu Seleksi Administrasi' || (!r.statusSeleksi && r.status === 'Menunggu')
    ).length;
    const wawancara = myRegistrations.filter(
      (r) => r.statusSeleksi === 'Wawancara Dijadwalkan' || (r.jadwalWawancara && r.jadwalWawancara.statusWawancara === 'Terjadwal')
    ).length;
    const lolos = myRegistrations.filter(
      (r) => r.statusSeleksi === 'Lolos Seleksi Akhir' || r.status === 'Diterima' || r.partisipasiSelesai
    ).length;

    return { total, menunggu, wawancara, lolos };
  }, [myRegistrations]);

  // Pengumuman yang sudah dipublikasikan untuk akun ini
  const publishedAnnouncements = useMemo(() => {
    return myRegistrations.filter(
      (r) => r.pengumuman && r.pengumuman.dipublikasikan
    );
  }, [myRegistrations]);

  // Jadwal wawancara aktif mendatang
  const upcomingInterviews = useMemo(() => {
    return myRegistrations.filter(
      (r) => r.jadwalWawancara && r.jadwalWawancara.statusWawancara === 'Terjadwal'
    );
  }, [myRegistrations]);

  // Pendaftaran terbaru (ambil 5)
  const recentRegistrations = useMemo(() => {
    return [...myRegistrations]
      .sort((a, b) => new Date(b.tanggalDaftar) - new Date(a.tanggalDaftar))
      .slice(0, 5);
  }, [myRegistrations]);

  // Rekomendasi kegiatan berdasarkan kegiatan dibuka
  const recommendations = useMemo(() => {
    const registeredEventIds = new Set(myRegistrations.map((r) => r.eventId));
    return allEvents
      .filter((e) => e.status === 'Dibuka' && !registeredEventIds.has(e.id))
      .slice(0, 3);
  }, [allEvents, myRegistrations]);

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Sapaan Header */}
      <div className="bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 rounded-3xl p-6 sm:p-8 text-gray-950 shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 border border-amber-300">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gray-950/10 text-gray-950 text-xs font-bold border border-gray-950/10">
            <Sparkles size={14} />
            <span>Dashboard Relawan UK-PSM</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Selamat datang, {currentUser?.nama}!
          </h1>
          <p className="text-gray-900 text-xs sm:text-sm max-w-xl leading-relaxed font-medium">
            Pantau proses seleksi administrasi, jadwal wawancara, dan pengumuman hasil kepanitiaan paduan suara dan musik Anda di sini.
          </p>
        </div>

        <Link
          to="/relawan/cari-kegiatan"
          className="bg-gray-950 text-white hover:bg-gray-900 text-sm font-bold flex items-center gap-2 whitespace-nowrap px-5 py-2.5 rounded-xl shadow-md transition-colors"
        >
          <Search size={16} />
          <span>Cari Program Kerja</span>
        </Link>
      </div>

      {/* Bagian Pengumuman Hasil Seleksi Resmi (Jika sudah ada publikasi) */}
      {publishedAnnouncements.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
            <Megaphone size={16} className="text-amber-600" />
            <span>Pengumuman Hasil Seleksi Resmi</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {publishedAnnouncements.map((reg) => {
              const event = getEventById(reg.eventId);
              const isLolos = reg.statusSeleksi === 'Lolos Seleksi Akhir';

              return (
                <div
                  key={reg.id}
                  className={`p-5 rounded-2xl border shadow-sm flex flex-col justify-between ${isLolos
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                      : 'bg-rose-50 border-rose-300 text-rose-950'
                    }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-white/70">
                        {isLolos ? 'Dinyatakan Lolos' : 'Belum Lolos'}
                      </span>
                      <span className="text-[11px] opacity-75 font-semibold">
                        Diumumkan: {formatDate(reg.pengumuman.tanggalPublikasi)}
                      </span>
                    </div>
                    <h3 className="font-extrabold text-base">{event?.nama}</h3>
                    <p className="text-xs font-semibold">
                      Posisi Divisi: <strong>{reg.divisi || reg.peranVolunteer || 'Acara'}</strong>
                    </p>
                    {reg.keputusanAkhir?.catatanUntukRelawan && (
                      <p className="text-xs italic bg-white/60 p-2.5 rounded-xl mt-1 leading-relaxed">
                        "{reg.keputusanAkhir.catatanUntukRelawan}"
                      </p>
                    )}
                  </div>

                  <div className="pt-3 mt-3 border-t border-black/10 flex justify-end">
                    <Link
                      to="/relawan/pendaftaran"
                      className="text-xs font-bold underline flex items-center gap-1"
                    >
                      <span>Lihat Riwayat Lengkap</span>
                      <ArrowRight size={13} />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Bagian Jadwal Wawancara Mendatang (Jika ada jadwal aktif) */}
      {upcomingInterviews.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-indigo-900 flex items-center gap-1.5">
            <Calendar size={16} className="text-indigo-600" />
            <span>Jadwal Wawancara Mendatang</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {upcomingInterviews.map((reg) => {
              const event = getEventById(reg.eventId);
              const sch = reg.jadwalWawancara;

              return (
                <div
                  key={reg.id}
                  className="card p-5 border-l-4 border-indigo-500 bg-white shadow-sm space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 bg-indigo-100 text-indigo-900 font-bold rounded text-xs flex items-center gap-1">
                      {sch.metode === 'Tatap Muka' ? <MapPin size={12} /> : <Video size={12} />}
                      <span>Wawancara {sch.metode}</span>
                    </span>
                    <span className="text-xs font-bold text-gray-800">
                      {sch.tanggal}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-bold text-gray-900 text-sm line-clamp-1">{event?.nama}</h3>
                    <p className="text-xs text-amber-800 font-semibold mt-0.5">
                      Waktu: {sch.waktuMulai} - {sch.waktuSelesai} WIB
                    </p>
                  </div>

                  <div className="text-xs text-gray-600 bg-gray-50 p-2.5 rounded-xl">
                    <p className="font-semibold text-gray-700">
                      {sch.metode === 'Tatap Muka' ? 'Lokasi:' : 'Tautan Rapat Daring:'}
                    </p>
                    {sch.metode === 'Tatap Muka' ? (
                      <p className="mt-0.5 text-gray-900 font-bold">{sch.lokasi}</p>
                    ) : (
                      <a
                        href={sch.tautanRapat}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-0.5 text-blue-600 font-bold hover:underline inline-flex items-center gap-1"
                      >
                        <span>Buka Tautan Rapat</span>
                        <ExternalLink size={12} />
                      </a>
                    )}
                  </div>

                  {sch.catatan && (
                    <p className="text-[11px] text-gray-500 italic">
                      Catatan Panitia: "{sch.catatan}"
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Kartu Statistik Ringkas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={ClipboardList}
          label="Total Pengajuan"
          value={stats.total}
          color="yellow"
          sub="Semua kegiatan yang didaftar"
        />
        <StatCard
          icon={Clock}
          label="Menunggu Administrasi"
          value={stats.menunggu}
          color="yellow"
          sub="Sedang diverifikasi berkas"
        />
        <StatCard
          icon={Calendar}
          label="Wawancara Aktif"
          value={stats.wawancara}
          color="blue"
          sub="Jadwal telah ditetapkan"
        />
        <StatCard
          icon={CheckCircle2}
          label="Lolos Seleksi Akhir"
          value={stats.lolos}
          color="green"
          sub="Diterima sebagai volunteer"
        />
      </div>

            {/* Tabel Status Pendaftaran Terbaru */}
            <div className="card space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-gray-900 text-base">Pendaftaran Terakhir Anda</h3>
                  <p className="text-xs text-gray-500 mt-0.5">Pantau tahapan seleksi kepanitiaan secara real-time</p>
                </div>
                <Link
                  to="/relawan/pendaftaran"
                  className="text-xs font-bold text-amber-700 hover:underline flex items-center gap-1"
                >
                  <span>Lihat Semua ({myRegistrations.length})</span>
                  <ArrowRight size={14} />
                </Link>
              </div>

                    {recentRegistrations.length === 0 ? (
                      <EmptyState
                        icon={ClipboardList}
                        title="Belum ada pendaftaran"
                        description="Anda belum mendaftar pada program kerja apa pun. Jelajahi program kerja UK-PSM sekarang."
                        actionLabel="Cari Program Kerja"
                        actionTo="/relawan/cari-kegiatan"
                      />
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm text-gray-700">
                          <thead className="bg-gray-50 text-xs font-bold uppercase tracking-wider text-gray-600 border-b border-gray-100">
                            <tr>
                              <th className="px-4 py-3">Program Kerja</th>
                              <th className="px-4 py-3">Divisi</th>
                              <th className="px-4 py-3">Tanggal Daftar</th>
                              <th className="px-4 py-3">Status Seleksi</th>
                              <th className="px-4 py-3 text-center">Aksi</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100">
                            {recentRegistrations.map((reg) => {
                              const event = getEventById(reg.eventId);
                              return (
                    <tr key={reg.id} className="hover:bg-amber-50/20 transition-colors">
                      <td className="px-4 py-3 font-bold text-gray-900">
                        {event?.nama || 'Program Kerja'}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-700">
                        <span className="px-2 py-0.5 bg-gray-100 rounded font-semibold">
                          {reg.divisi || reg.peranVolunteer || 'Acara'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">
                        {formatDate(reg.tanggalDaftar)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <StatusBadge status={reg.statusSeleksi || reg.status} />
                      </td>
                      <td className="px-4 py-3 text-center whitespace-nowrap">
                        <Link
                          to="/relawan/pendaftaran"
                          className="text-xs font-bold text-amber-700 hover:text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg"
                        >
                          Detail
                        </Link>
                      </td>
                    </tr>
                              );
                            })}
                        </tbody>
                      </table>
          </div>
        )}
            </div>

              {/* Program Kerja Rekomendasi */}
              {recommendations.length > 0 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-bold text-gray-900 text-base">Program Kerja UK-PSM Terbuka</h3>
                        <p className="text-xs text-gray-500 mt-0.5">Program kerja yang masih membuka pendaftaran volunteer</p>
                      </div>
                      <Link
                        to="/relawan/cari-kegiatan"
                        className="text-xs font-bold text-amber-700 hover:underline flex items-center gap-1"
                      >
                        <span>Lihat Semua Program</span>
                        <ArrowRight size={14} />
                      </Link>
                  </div>

                              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                                {recommendations.map((event) => (
                                  <div
                                    key={event.id}
                                    className="card flex flex-col justify-between hover:border-amber-300 transition-all p-5 shadow-sm"
                                  >
                                    <div className="space-y-3">
                                      <div className="flex items-center justify-between">
                                        <span className="text-[11px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded">
                                          {event.kategori}
                                        </span>
                                        <span className="text-[11px] text-gray-500 font-medium">
                                          Kuota: {event.kuota}
                                        </span>
                                      </div>
                                      <h4 className="font-extrabold text-gray-900 text-sm line-clamp-2">
                                        {event.nama}
                                      </h4>
                                      <p className="text-xs text-gray-600 line-clamp-2 leading-relaxed">
                                        {event.deskripsi}
                                      </p>
                                    </div>

                                    <div className="pt-4 mt-4 border-t border-gray-100 flex items-center justify-between">
                                      <span className="text-[11px] font-semibold text-gray-500">
                                        {formatDate(event.tanggalMulai)}
                                      </span>
                                      <Link
                                        to={`/kegiatan/${event.id}`}
                                        className="btn-primary text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 shadow-sm"
                                      >
                                        <span>Daftar</span>
                                        <ArrowRight size={12} />
                                      </Link>
                                    </div>
                                    </div>
            ))}
                                  </div>
        </div>
      )}
                        </div>
                      );
}
