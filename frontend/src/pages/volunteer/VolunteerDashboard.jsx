// pages/volunteer/VolunteerDashboard.jsx
import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList, CheckCircle2, Clock, ArrowRight, Calendar, Search, Sparkles,
  Megaphone, MapPin, Video, ExternalLink, AlertCircle
} from 'lucide-react';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import { useAuth } from '../../context/AuthContext';
import { formatDate } from '../../utils/dateHelpers';
import { getVolunteerDashboardRequest } from '../../utils/api';

const EMPTY_STATS = {
  total: 0,
  menunggu: 0,
  wawancara: 0,
  lolos: 0,
};

export default function VolunteerDashboard() {
  const { currentUser, logout } = useAuth();

  const [stats, setStats] = useState(EMPTY_STATS);
  const [publishedAnnouncements, setPublishedAnnouncements] = useState([]);
  const [upcomingInterviews, setUpcomingInterviews] = useState([]);
  const [recentRegistrations, setRecentRegistrations] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await getVolunteerDashboardRequest();

    if (res.status === 401 || res.status === 403) {
      setLoading(false);
      logout();
      return;
    }

    if (res.ok && res.data) {
      setStats(res.data.stats || EMPTY_STATS);
      setPublishedAnnouncements(
        Array.isArray(res.data.publishedAnnouncements) ? res.data.publishedAnnouncements : []
      );
      setUpcomingInterviews(
        Array.isArray(res.data.upcomingInterviews) ? res.data.upcomingInterviews : []
      );
      setRecentRegistrations(
        Array.isArray(res.data.recentRegistrations) ? res.data.recentRegistrations : []
      );
      setRecommendations(
        Array.isArray(res.data.recommendations) ? res.data.recommendations : []
      );
    } else {
      setError(res.message || 'Gagal memuat dashboard relawan dari database.');
    }
    setLoading(false);
  }, [logout]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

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

      {error && (
        <div className="p-4 rounded-2xl border border-rose-200 bg-rose-50 text-rose-800 text-xs font-semibold flex items-center gap-2">
          <AlertCircle size={16} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Bagian Pengumuman Hasil Seleksi Resmi */}
      {publishedAnnouncements.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
            <Megaphone size={16} className="text-amber-600" />
            <span>Pengumuman Hasil Seleksi Resmi</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {publishedAnnouncements.map((reg) => {
              const isLolos = reg.finalDecision === 'ACCEPTED';

              return (
                <div
                  key={reg.id}
                  className={`p-5 rounded-2xl border shadow-sm flex flex-col justify-between ${
                    isLolos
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
                        Diumumkan: {formatDate(reg.announcementPublishedAt)}
                      </span>
                    </div>
                    <h3 className="font-extrabold text-base">{reg.event?.title || '-'}</h3>
                    <p className="text-xs font-semibold">
                      Posisi Divisi: <strong>{reg.division || 'Umum'}</strong>
                    </p>
                    {reg.finalNotes && (
                      <p className="text-xs italic bg-white/60 p-2.5 rounded-xl mt-1 leading-relaxed">
                        "{reg.finalNotes}"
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

      {/* Bagian Jadwal Wawancara Mendatang */}
      {upcomingInterviews.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-indigo-900 flex items-center gap-1.5">
            <Calendar size={16} className="text-indigo-600" />
            <span>Jadwal Wawancara Mendatang</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {upcomingInterviews.map((reg) => {
              const sch = reg.interviewSchedule;

              return (
                <div
                  key={reg.id}
                  className="card p-5 border-l-4 border-indigo-500 bg-white shadow-sm space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 bg-indigo-100 text-indigo-900 font-bold rounded text-xs flex items-center gap-1">
                      {sch.method === 'Tatap Muka' ? <MapPin size={12} /> : <Video size={12} />}
                      <span>Wawancara {sch.method}</span>
                    </span>
                    <span className="text-xs font-bold text-gray-800">{sch.date}</span>
                  </div>

                  <div>
                    <h3 className="font-bold text-gray-900 text-sm line-clamp-1">
                      {reg.event?.title || '-'}
                    </h3>
                    <p className="text-xs text-amber-800 font-semibold mt-0.5">
                      Waktu: {sch.startTime}
                      {sch.endTime ? ` - ${sch.endTime}` : ''} WIB
                    </p>
                    {sch.interviewerName && (
                      <p className="text-[11px] text-gray-500 mt-0.5">
                        Pewawancara: {sch.interviewerName}
                      </p>
                    )}
                  </div>

                  <div className="text-xs text-gray-600 bg-gray-50 p-2.5 rounded-xl">
                    <p className="font-semibold text-gray-700">
                      {sch.method === 'Tatap Muka' ? 'Lokasi:' : 'Tautan Rapat Daring:'}
                    </p>
                    {sch.method === 'Tatap Muka' ? (
                      <p className="mt-0.5 text-gray-900 font-bold">{sch.location || '-'}</p>
                    ) : (
                      <a
                        href={sch.meetingLink}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-0.5 text-blue-600 font-bold hover:underline inline-flex items-center gap-1"
                      >
                        <span>Buka Tautan Rapat</span>
                        <ExternalLink size={12} />
                      </a>
                    )}
                  </div>

                  {sch.notes && (
                    <p className="text-[11px] text-gray-500 italic">
                      Catatan Panitia: "{sch.notes}"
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
            <p className="text-xs text-gray-500 mt-0.5">
              Pantau tahapan seleksi kepanitiaan langsung dari database
            </p>
          </div>
          <Link
            to="/relawan/pendaftaran"
            className="text-xs font-bold text-amber-700 hover:underline flex items-center gap-1"
          >
            <span>Lihat Semua ({stats.total})</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        {loading ? (
          <div className="py-10 text-center text-xs text-gray-500">
            Memuat data pendaftaran dari database...
          </div>
        ) : recentRegistrations.length === 0 ? (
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
                {recentRegistrations.map((reg) => (
                  <tr key={reg.id} className="hover:bg-amber-50/20 transition-colors">
                    <td className="px-4 py-3 font-bold text-gray-900">
                      {reg.event?.title || 'Program Kerja'}
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-700">
                      <span className="px-2 py-0.5 bg-gray-100 rounded font-semibold">
                        {reg.division || 'Umum'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">
                      {formatDate(reg.appliedAt)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <StatusBadge status={reg.statusLabel} />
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
                ))}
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
              <p className="text-xs text-gray-500 mt-0.5">
                Program kerja yang masih membuka pendaftaran volunteer
              </p>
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
                      UK-PSM
                    </span>
                    <span className="text-[11px] text-gray-500 font-medium">
                      Kuota: {event.quota}
                    </span>
                  </div>
                  <h4 className="font-extrabold text-gray-900 text-sm line-clamp-2">
                    {event.title}
                  </h4>
                  <p className="text-xs text-gray-600 line-clamp-2 leading-relaxed">
                    {event.description}
                  </p>
                </div>

                <div className="pt-4 mt-4 border-t border-gray-100 flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-gray-500">
                    {formatDate(event.eventDate)}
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
