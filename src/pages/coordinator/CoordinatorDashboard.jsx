// pages/coordinator/CoordinatorDashboard.jsx
import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowRight, Sparkles, FileCheck2, Calendar, Award, Megaphone, BarChart3, AlertTriangle
} from 'lucide-react';
import StatusBadge from '../../components/StatusBadge';
import Reports from './Reports';
import { useAuth } from '../../context/AuthContext';
import { formatDate } from '../../utils/dateHelpers';
import { getCoordinatorDashboardRequest } from '../../utils/api';

const EMPTY_STATS = {
  totalPendaftar: 0,
  menungguAdministrasi: 0,
  lolosAdministrasi: 0,
  tidakLolosAdministrasi: 0,
  wawancaraDijadwalkan: 0,
  wawancaraSelesai: 0,
  belumKeputusanAkhir: 0,
  lolosSeleksiAkhir: 0,
  tidakLolosSeleksiAkhir: 0,
  hasilDiumumkan: 0,
};

export default function CoordinatorDashboard() {
  const { currentUser, logout } = useAuth();
  const location = useLocation();

  const [filterEventId, setFilterEventId] = useState('Semua');
  const [events, setEvents] = useState([]);
  const [stats, setStats] = useState(EMPTY_STATS);
  const [recentApplications, setRecentApplications] = useState([]);
  const [loadingStats, setLoadingStats] = useState(true);
  const [fetchError, setFetchError] = useState('');

  useEffect(() => {
    if (location.hash === '#rekapitulasi') {
      const el = document.getElementById('rekapitulasi');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  }, [location.hash]);

  useEffect(() => {
    let active = true;
    setLoadingStats(true);
    setFetchError('');

    getCoordinatorDashboardRequest(filterEventId).then((res) => {
      if (!active) return;

      if (res.status === 401 || res.status === 403) {
        logout();
        return;
      }

      if (res.ok && res.data) {
        setEvents(Array.isArray(res.data.events) ? res.data.events : []);
        setStats(res.data.stats || EMPTY_STATS);
        setRecentApplications(Array.isArray(res.data.recentApplications) ? res.data.recentApplications : []);
      } else {
        setEvents([]);
        setStats(EMPTY_STATS);
        setRecentApplications([]);
        setFetchError(res.message || 'Gagal memuat statistik dashboard dari database.');
      }

      setLoadingStats(false);
    });

    return () => {
      active = false;
    };
  }, [filterEventId, logout]);

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Sapaan Header */}
      <div className="bg-gray-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 border border-amber-400/20">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/10 text-amber-400 text-xs font-bold border border-amber-400/20">
            <Sparkles size={14} />
            <span>Panel Koordinator & Panitia Seleksi UK-PSM</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            Selamat datang, <span className="text-amber-400">{currentUser?.nama}</span>!
          </h1>
          <p className="text-gray-400 text-xs sm:text-sm max-w-xl leading-relaxed">
            Pantau alur seleksi pendaftaran relawan kepanitiaan paduan suara dan musik: verifikasi berkas, atur jadwal wawancara, nilai penguji, hingga publikasi pengumuman.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/koordinator/pendaftar?tab=administrasi"
            className="btn-primary text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shadow-md py-2.5"
          >
            <FileCheck2 size={16} />
            <span>Seleksi Administrasi ({stats.menungguAdministrasi})</span>
          </Link>
          <Link
            to="/koordinator/jadwal-wawancara"
            className="bg-gray-900 hover:bg-gray-800 text-amber-300 text-xs font-bold px-3.5 py-2.5 rounded-xl flex items-center gap-1.5 transition-colors border border-amber-400/30"
          >
            <Calendar size={16} />
            <span>Jadwal Wawancara</span>
          </Link>
        </div>
      </div>

      {/* Filter Per Program Kerja */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
        <div className="flex items-center gap-2 text-xs font-bold text-gray-700">
          <BarChart3 size={16} className="text-amber-500" />
          <span>Filter Statistik Program Kerja UK-PSM:</span>
        </div>
        <div className="w-full sm:w-80">
          <select
            value={filterEventId}
            onChange={(e) => setFilterEventId(e.target.value)}
            disabled={loadingStats}
            className="w-full form-input py-2 text-xs font-semibold"
          >
            <option value="Semua">Semua Program Kerja UK-PSM</option>
            {events.map((evt) => (
              <option key={evt.id} value={String(evt.id)}>
                {evt.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {fetchError && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
          <AlertTriangle size={16} className="shrink-0" />
          <span>{fetchError}</span>
        </div>
      )}

      {/* 10 Statistik Seleksi UK-PSM Grid */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
          <span>Statistik Lengkap Tahapan Rekrutmen</span>
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
          {/* 1. Total Pendaftar */}
          <div className="card p-4 border-l-4 border-amber-400">
            <p className="text-xs text-gray-500 font-medium">Total Pendaftar</p>
            <p className="text-2xl font-black text-gray-950 mt-1">{stats.totalPendaftar}</p>
            <p className="text-[11px] text-gray-400 mt-0.5">Seluruh pelamar masuk</p>
          </div>

          {/* 2. Menunggu Administrasi */}
          <div className="card p-4 border-l-4 border-amber-300">
            <p className="text-xs text-gray-500 font-medium">Menunggu Administrasi</p>
            <p className="text-2xl font-black text-amber-700 mt-1">{stats.menungguAdministrasi}</p>
            <p className="text-[11px] text-gray-400 mt-0.5">Perlu verifikasi berkas</p>
          </div>

          {/* 3. Lolos Administrasi */}
          <div className="card p-4 border-l-4 border-emerald-400">
            <p className="text-xs text-gray-500 font-medium">Lolos Administrasi</p>
            <p className="text-2xl font-black text-emerald-700 mt-1">{stats.lolosAdministrasi}</p>
            <p className="text-[11px] text-gray-400 mt-0.5">Siap ke wawancara</p>
          </div>

          {/* 4. Tidak Lolos Administrasi */}
          <div className="card p-4 border-l-4 border-rose-300">
            <p className="text-xs text-gray-500 font-medium">Tidak Lolos Administrasi</p>
            <p className="text-2xl font-black text-rose-700 mt-1">{stats.tidakLolosAdministrasi}</p>
            <p className="text-[11px] text-gray-400 mt-0.5">Berkas tidak memenuhi</p>
          </div>

          {/* 5. Wawancara Dijadwalkan */}
          <div className="card p-4 border-l-4 border-indigo-400">
            <p className="text-xs text-gray-500 font-medium">Wawancara Dijadwalkan</p>
            <p className="text-2xl font-black text-indigo-700 mt-1">{stats.wawancaraDijadwalkan}</p>
            <p className="text-[11px] text-gray-400 mt-0.5">Menunggu hari H</p>
          </div>

          {/* 6. Wawancara Selesai */}
          <div className="card p-4 border-l-4 border-blue-400">
            <p className="text-xs text-gray-500 font-medium">Wawancara Selesai</p>
            <p className="text-2xl font-black text-blue-700 mt-1">{stats.wawancaraSelesai}</p>
            <p className="text-[11px] text-gray-400 mt-0.5">Telah diuji panitia</p>
          </div>

          {/* 7. Belum Keputusan Akhir */}
          <div className="card p-4 border-l-4 border-orange-400">
            <p className="text-xs text-gray-500 font-medium">Belum Keputusan Akhir</p>
            <p className="text-2xl font-black text-orange-700 mt-1">{stats.belumKeputusanAkhir}</p>
            <p className="text-[11px] text-gray-400 mt-0.5">Perlu diputuskan</p>
          </div>

          {/* 8. Lolos Seleksi Akhir */}
          <div className="card p-4 border-l-4 border-emerald-500">
            <p className="text-xs text-gray-500 font-medium">Lolos Seleksi Akhir</p>
            <p className="text-2xl font-black text-emerald-600 mt-1">{stats.lolosSeleksiAkhir}</p>
            <p className="text-[11px] text-gray-400 mt-0.5">Calon relawan terpilih</p>
          </div>

          {/* 9. Tidak Lolos Seleksi Akhir */}
          <div className="card p-4 border-l-4 border-rose-400">
            <p className="text-xs text-gray-500 font-medium">Tidak Lolos Seleksi Akhir</p>
            <p className="text-2xl font-black text-rose-600 mt-1">{stats.tidakLolosSeleksiAkhir}</p>
            <p className="text-[11px] text-gray-400 mt-0.5">Tidak terpilih</p>
          </div>

          {/* 10. Pengumuman Dipublikasikan */}
          <div className="card p-4 border-l-4 border-purple-400">
            <p className="text-xs text-gray-500 font-medium">Hasil Diumumkan</p>
            <p className="text-2xl font-black text-purple-700 mt-1">{stats.hasilDiumumkan}</p>
            <p className="text-[11px] text-gray-400 mt-0.5">Muncul di relawan</p>
          </div>
        </div>
      </div>

      {/* Alur Cepat Tahapan Seleksi (Quick Navigation Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          to="/koordinator/pendaftar?tab=administrasi"
          className="card hover:border-amber-400 transition-all group p-5 flex flex-col justify-between"
        >
          <div>
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-900 flex items-center justify-center mb-3">
              <FileCheck2 size={20} />
            </div>
            <h4 className="font-bold text-gray-900 text-sm group-hover:text-amber-700 transition-colors">
              1. Seleksi Administrasi
            </h4>
            <p className="text-xs text-gray-500 mt-1">
              Verifikasi kelengkapan berkas dan tentukan kandidat yang lolos ke tahap wawancara.
            </p>
          </div>
          <div className="flex items-center gap-1 text-xs font-bold text-amber-700 mt-4">
            <span>Buka Seleksi</span>
            <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
          </div>
        </Link>

        <Link
          to="/koordinator/jadwal-wawancara"
          className="card hover:border-amber-400 transition-all group p-5 flex flex-col justify-between"
        >
          <div>
            <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-900 flex items-center justify-center mb-3">
              <Calendar size={20} />
            </div>
            <h4 className="font-bold text-gray-900 text-sm group-hover:text-indigo-700 transition-colors">
              2. Jadwal Wawancara
            </h4>
            <p className="text-xs text-gray-500 mt-1">
              Atur waktu sesi tatap muka atau tautan daring serta hindari bentrok waktu antar kandidat.
            </p>
          </div>
          <div className="flex items-center gap-1 text-xs font-bold text-indigo-700 mt-4">
            <span>Kelola Jadwal</span>
            <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
          </div>
        </Link>

        <Link
          to="/koordinator/jadwal-wawancara?tab=penilaian"
          className="card hover:border-amber-400 transition-all group p-5 flex flex-col justify-between"
        >
          <div>
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-900 flex items-center justify-center mb-3">
              <Award size={20} />
            </div>
            <h4 className="font-bold text-gray-900 text-sm group-hover:text-emerald-700 transition-colors">
              3. Penilaian Wawancara
            </h4>
            <p className="text-xs text-gray-500 mt-1">
              Input nilai skala 1–5 berdasarkan 5 kriteria rubrik UK-PSM dengan perhitungan otomatis.
            </p>
          </div>
          <div className="flex items-center gap-1 text-xs font-bold text-emerald-700 mt-4">
            <span>Input Nilai</span>
            <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
          </div>
        </Link>

        <Link
          to="/koordinator/pendaftar?tab=pengumuman"
          className="card hover:border-amber-400 transition-all group p-5 flex flex-col justify-between"
        >
          <div>
            <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-900 flex items-center justify-center mb-3">
              <Megaphone size={20} />
            </div>
            <h4 className="font-bold text-gray-900 text-sm group-hover:text-purple-700 transition-colors">
              4. Pengumuman Hasil
            </h4>
            <p className="text-xs text-gray-500 mt-1">
              Tetapkan keputusan akhir secara terpisah, lalu publikasikan hasil kelulusan ke relawan.
            </p>
          </div>
          <div className="flex items-center gap-1 text-xs font-bold text-purple-700 mt-4">
            <span>Buka Pengumuman</span>
            <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
          </div>
        </Link>
      </div>

      {/* Tabel Pendaftaran Terbaru */}
      <div className="card space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-gray-900 text-base">Pendaftaran Terbaru</h3>
            <p className="text-xs text-gray-500 mt-0.5">Pengajuan volunteer yang baru masuk ke sistem</p>
          </div>
          <Link
            to="/koordinator/pendaftar"
            className="text-xs font-bold text-amber-700 hover:underline flex items-center gap-1"
          >
            <span>Lihat Semua Pendaftar</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-700">
            <thead className="bg-gray-50 text-xs font-bold uppercase tracking-wider text-gray-600 border-b border-gray-100">
              <tr>
                <th className="px-4 py-3">Nama Pendaftar</th>
                <th className="px-4 py-3">Program Kerja & Divisi</th>
                <th className="px-4 py-3">Tanggal Pengajuan</th>
                <th className="px-4 py-3">Status Saat Ini</th>
                <th className="px-4 py-3 text-center">Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {recentApplications.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-xs text-gray-500">
                    {loadingStats
                      ? 'Memuat data pendaftaran dari database...'
                      : 'Belum ada data pendaftaran pada program kerja ini.'}
                  </td>
                </tr>
              ) : (
                recentApplications.map((reg) => (
                  <tr key={reg.id} className="hover:bg-amber-50/20 transition-colors">
                    <td className="px-4 py-3 font-bold text-gray-900">
                      {reg.volunteerName}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-gray-800 line-clamp-1">{reg.eventTitle}</p>
                      <span className="text-[11px] text-gray-500">{reg.volunteerEmail}</span>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">
                      {formatDate(reg.appliedAt)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <StatusBadge status={reg.statusLabel} />
                    </td>
                    <td className="px-4 py-3 text-center whitespace-nowrap">
                      <Link
                        to="/koordinator/pendaftar?tab=administrasi"
                        className="text-xs font-bold text-amber-700 hover:text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg"
                      >
                        Periksa
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Rekapitulasi & Laporan Seleksi (dipindahkan ke Beranda) */}
      <Reports embedded />
    </div>
  );
}
