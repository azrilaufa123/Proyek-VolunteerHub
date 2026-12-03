// pages/coordinator/Reports.jsx
import { useState, useMemo } from 'react';
import {
  BarChart3, Download, Filter, Calendar, Users, CheckCircle, XCircle, Clock,
  Layers, RotateCcw, Award, Globe, FileCheck2, Megaphone
} from 'lucide-react';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import { useVolunteerData } from '../../context/VolunteerDataContext';
import { getRekapitulasi, exportRekapCSV, exportPendaftarCSV } from '../../utils/reportHelpers';

export default function Reports({ embedded = false }) {
  const { events, registrations } = useVolunteerData();
  const allEvents = events();
  const allRegistrations = registrations();

  const [filterEventId, setFilterEventId] = useState('');
  const [filterKategori, setFilterKategori] = useState('');

  // Kategori list
  const kategoriList = useMemo(() => {
    return Array.from(new Set(allEvents.map((e) => e.kategori)));
  }, [allEvents]);

  // Data Rekapitulasi aktual
  const { ringkasan, rekapPerKegiatan } = useMemo(() => {
    return getRekapitulasi(filterEventId || null, filterKategori || null);
  }, [filterEventId, filterKategori]);

  const filteredRegistrations = useMemo(() => {
    let regs = allRegistrations;
    if (filterEventId) regs = regs.filter((r) => r.eventId === filterEventId);
    return regs;
  }, [allRegistrations, filterEventId]);

  function handleExportRekap() {
    exportRekapCSV(rekapPerKegiatan);
  }

  function handleExportSeleksiLengkap() {
    exportPendaftarCSV(filteredRegistrations);
  }

  function handleReset() {
    setFilterEventId('');
    setFilterKategori('');
  }

  return (
    <div id="rekapitulasi" className={embedded ? 'space-y-6 pt-2 border-t border-amber-200/70' : 'space-y-8 max-w-7xl mx-auto'}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          {embedded ? (
            <h2 className="text-xl font-black text-gray-950">Rekapitulasi & Laporan Seleksi UK-PSM</h2>
          ) : (
            <h1 className="page-title">Rekapitulasi & Laporan Seleksi UK-PSM</h1>
          )}
          <p className="text-sm text-gray-500 mt-1">
            Data analitik pendaftaran, hasil tahapan seleksi kepanitiaan paduan suara dan musik, serta ekspor laporan CSV.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleExportRekap}
            className="btn-secondary inline-flex items-center gap-2 text-xs font-bold py-2.5 shadow-sm"
          >
            <Download size={15} />
            <span>Ekspor Ringkasan CSV</span>
          </button>
          <button
            onClick={handleExportSeleksiLengkap}
            className="btn-primary inline-flex items-center gap-2 text-xs font-bold py-2.5 shadow-sm"
          >
            <Download size={15} />
            <span>Ekspor Detail Seleksi CSV</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="card space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="form-label text-xs" htmlFor="filter-event">
              Filter Program Kerja UK-PSM
            </label>
            <select
              id="filter-event"
              value={filterEventId}
              onChange={(e) => setFilterEventId(e.target.value)}
              className="form-input text-xs"
            >
              <option value="">Semua Program Kerja</option>
              {allEvents.map((evt) => (
                <option key={evt.id} value={evt.id}>
                  {evt.nama}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="form-label text-xs" htmlFor="filter-kategori">
              Filter Kategori Kegiatan
            </label>
            <select
              id="filter-kategori"
              value={filterKategori}
              onChange={(e) => setFilterKategori(e.target.value)}
              className="form-input text-xs"
            >
              <option value="">Semua Kategori</option>
              {kategoriList.map((kat) => (
                <option key={kat} value={kat}>
                  {kat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {(filterEventId || filterKategori) && (
          <div className="flex justify-end pt-2 border-t border-gray-100">
            <button
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 text-xs text-rose-600 hover:text-rose-700 font-bold"
            >
              <RotateCcw size={13} />
              <span>Reset Filter Laporan</span>
            </button>
          </div>
        )}
      </div>

      {/* Ringkasan Statistik Seleksi */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <StatCard
          icon={Users}
          label="Total Pendaftar"
          value={ringkasan.totalPendaftaran}
          color="yellow"
          sub="Seluruh pengajuan masuk"
        />
        <StatCard
          icon={FileCheck2}
          label="Lolos Administrasi"
          value={ringkasan.lolosAdministrasi}
          color="green"
          sub={`${ringkasan.menungguAdministrasi} menunggu verifikasi`}
        />
        <StatCard
          icon={Calendar}
          label="Wawancara Dijadwalkan"
          value={ringkasan.wawancaraDijadwalkan}
          color="blue"
          sub={`${ringkasan.wawancaraSelesai} wawancara selesai`}
        />
        <StatCard
          icon={Award}
          label="Lolos Seleksi Akhir"
          value={ringkasan.lolosSeleksiAkhir}
          color="green"
          sub={`${ringkasan.tidakLolosSeleksiAkhir} tidak lolos akhir`}
        />
        <StatCard
          icon={Globe}
          label="Hasil Diumumkan"
          value={ringkasan.hasilDiumumkan}
          color="purple"
          sub="Tampil di akun relawan"
        />
      </div>

      {/* Visual Perbandingan Distribusi Seleksi */}
      <div className="card space-y-6">
        <div>
          <h2 className="text-base font-bold text-gray-900">Distribusi Status Seleksi Kandidat</h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Perbandingan persentase kandidat Lolos Seleksi Akhir, Menunggu/Sedang Proses, dan Tidak Lolos.
          </p>
        </div>

        {ringkasan.totalPendaftaran > 0 ? (
          <div className="space-y-4">
            {/* Visual multi-segment bar */}
            <div className="h-6 w-full rounded-xl overflow-hidden flex bg-gray-100 shadow-inner">
              <div
                style={{
                  width: `${(ringkasan.lolosSeleksiAkhir / ringkasan.totalPendaftaran) * 100}%`,
                }}
                className="bg-emerald-500 transition-all duration-500"
                title={`Lolos Seleksi Akhir: ${ringkasan.lolosSeleksiAkhir}`}
              />
              <div
                style={{
                  width: `${((ringkasan.totalPendaftaran - ringkasan.lolosSeleksiAkhir - ringkasan.tidakLolosAdministrasi - ringkasan.tidakLolosSeleksiAkhir) / ringkasan.totalPendaftaran) * 100}%`,
                }}
                className="bg-amber-400 transition-all duration-500"
                title="Sedang Berproses Seleksi"
              />
              <div
                style={{
                  width: `${((ringkasan.tidakLolosAdministrasi + ringkasan.tidakLolosSeleksiAkhir) / ringkasan.totalPendaftaran) * 100}%`,
                }}
                className="bg-rose-500 transition-all duration-500"
                title={`Tidak Lolos: ${ringkasan.tidakLolosAdministrasi + ringkasan.tidakLolosSeleksiAkhir}`}
              />
            </div>

            {/* Legend & Breakdown */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div className="p-4 bg-emerald-50/70 rounded-xl border border-emerald-200">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-3 h-3 rounded-full bg-emerald-500" />
                  <span className="text-xs font-bold text-emerald-900">Lolos Seleksi Akhir</span>
                </div>
                <p className="text-xl font-black text-emerald-950">{ringkasan.lolosSeleksiAkhir}</p>
                <p className="text-[11px] text-emerald-700">
                  {((ringkasan.lolosSeleksiAkhir / ringkasan.totalPendaftaran) * 100).toFixed(1)}% dari total
                </p>
              </div>

              <div className="p-4 bg-amber-50/70 rounded-xl border border-amber-200">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-3 h-3 rounded-full bg-amber-400" />
                  <span className="text-xs font-bold text-amber-900">Sedang Berproses (Adm / Wawancara)</span>
                </div>
                <p className="text-xl font-black text-amber-950">
                  {ringkasan.totalPendaftaran - ringkasan.lolosSeleksiAkhir - ringkasan.tidakLolosAdministrasi - ringkasan.tidakLolosSeleksiAkhir}
                </p>
                <p className="text-[11px] text-amber-800">
                  Tahap administrasi atau penjadwalan wawancara
                </p>
              </div>

              <div className="p-4 bg-rose-50/70 rounded-xl border border-rose-200">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-3 h-3 rounded-full bg-rose-500" />
                  <span className="text-xs font-bold text-rose-900">Tidak Lolos (Adm / Akhir)</span>
                </div>
                <p className="text-xl font-black text-rose-950">
                  {ringkasan.tidakLolosAdministrasi + ringkasan.tidakLolosSeleksiAkhir}
                </p>
                <p className="text-[11px] text-rose-700">
                  {(((ringkasan.tidakLolosAdministrasi + ringkasan.tidakLolosSeleksiAkhir) / ringkasan.totalPendaftaran) * 100).toFixed(1)}% dari total
                </p>
              </div>
            </div>
          </div>
        ) : (
          <p className="text-xs text-gray-500 text-center py-6">
            Belum ada data pendaftaran yang tercatat untuk dibuatkan grafik perbandingan.
          </p>
        )}
      </div>

      {/* Tabel Rekapitulasi Per Program Kerja */}
      <div className="card p-0 overflow-hidden space-y-4">
        <div className="p-5 pb-0">
          <h2 className="text-base font-bold text-gray-900">Rincian Seleksi Per Program Kerja</h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Tabel rincian tahapan seleksi administrasi, wawancara, hingga pengumuman per kegiatan.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-gray-50 font-bold uppercase tracking-wider text-gray-600 border-b border-gray-100">
              <tr>
                <th className="px-5 py-3.5">Program Kerja</th>
                <th className="px-5 py-3.5">Kategori</th>
                <th className="px-5 py-3.5 text-center">Total</th>
                <th className="px-5 py-3.5 text-center text-amber-800">Menunggu Adm</th>
                <th className="px-5 py-3.5 text-center text-emerald-700">Lolos Adm</th>
                <th className="px-5 py-3.5 text-center text-rose-700">Gagal Adm</th>
                <th className="px-5 py-3.5 text-center text-indigo-700">Wawancara</th>
                <th className="px-5 py-3.5 text-center text-emerald-800">Lolos Akhir</th>
                <th className="px-5 py-3.5 text-center text-purple-800">Diumumkan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rekapPerKegiatan.map((item) => (
                <tr key={item.eventId} className="hover:bg-amber-50/20 transition-colors">
                  <td className="px-5 py-3.5 font-bold text-gray-900">{item.namaKegiatan}</td>
                  <td className="px-5 py-3.5 text-gray-600">{item.kategori}</td>
                  <td className="px-5 py-3.5 text-center font-bold text-gray-900">
                    {item.totalPendaftar}
                  </td>
                  <td className="px-5 py-3.5 text-center font-bold text-amber-800">
                    {item.menungguAdministrasi}
                  </td>
                  <td className="px-5 py-3.5 text-center font-bold text-emerald-700">
                    {item.lolosAdministrasi}
                  </td>
                  <td className="px-5 py-3.5 text-center font-bold text-rose-700">
                    {item.tidakLolosAdministrasi}
                  </td>
                  <td className="px-5 py-3.5 text-center font-bold text-indigo-700">
                    {item.wawancaraDijadwalkan}
                  </td>
                  <td className="px-5 py-3.5 text-center font-bold text-emerald-800">
                    {item.lolosSeleksiAkhir}
                  </td>
                  <td className="px-5 py-3.5 text-center font-bold text-purple-800">
                    {item.hasilDiumumkan}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
