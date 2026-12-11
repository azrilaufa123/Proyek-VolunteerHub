// pages/volunteer/MyRegistrations.jsx
import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Modal, ModalHeader, ModalBody, ModalFooter } from 'flowbite-react';
import {
  ClipboardList, Calendar, MapPin, Eye, ArrowUpDown, Clock, Video, Award,
  AlertCircle, FileText, Megaphone, ExternalLink
} from 'lucide-react';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import SearchBar from '../../components/SearchBar';
import SelectionTimeline from '../../components/SelectionTimeline';
import { useAuth } from '../../context/AuthContext';
import { formatDate } from '../../utils/dateHelpers';
import { getVolunteerRegistrationsRequest } from '../../utils/api';

export default function MyRegistrations() {
  const { logout } = useAuth();

  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('Semua');
  const [sortOrder, setSortOrder] = useState('desc');
  const [selectedReg, setSelectedReg] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 250);
    return () => clearTimeout(t);
  }, [search]);

  const fetchRegistrations = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await getVolunteerRegistrationsRequest({
      search: debouncedSearch,
      status: statusFilter,
      sort: sortOrder,
    });

    if (res.status === 401 || res.status === 403) {
      setLoading(false);
      logout();
      return;
    }

    if (res.ok && Array.isArray(res.data)) {
      setRegistrations(res.data);
    } else {
      setRegistrations([]);
      setError(res.message || 'Gagal memuat data pendaftaran dari database.');
    }
    setLoading(false);
  }, [debouncedSearch, statusFilter, sortOrder, logout]);

  useEffect(() => {
    fetchRegistrations();
  }, [fetchRegistrations]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="page-title">Pendaftaran Saya</h1>
        <p className="text-sm text-gray-500 mt-1">
          Pantau seluruh pengajuan kepanitiaan UK-PSM, jadwal wawancara, dan pengumuman hasil seleksi akhir.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-2xl border border-rose-200 bg-rose-50 text-rose-800 text-xs font-semibold flex items-center gap-2">
          <AlertCircle size={16} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Filter and Search */}
      <div className="card space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-5">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Cari program kerja atau divisi..."
            />
          </div>

          <div className="sm:col-span-4">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full form-input py-2.5 text-xs font-semibold"
            >
              <option value="Semua">Semua Status Tahapan</option>
              <option value="Menunggu Seleksi Administrasi">Menunggu Seleksi Administrasi</option>
              <option value="Lolos Seleksi Administrasi">Lolos Seleksi Administrasi</option>
              <option value="Tidak Lolos Seleksi Administrasi">Tidak Lolos Seleksi Administrasi</option>
              <option value="Wawancara Dijadwalkan">Wawancara Dijadwalkan</option>
              <option value="Wawancara Selesai">Wawancara Selesai</option>
              <option value="Lolos Seleksi Akhir">Lolos Seleksi Akhir</option>
              <option value="Tidak Lolos Seleksi Akhir">Tidak Lolos Seleksi Akhir</option>
            </select>
          </div>

          <div className="sm:col-span-3">
            <button
              type="button"
              onClick={() => setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc')}
              className="w-full btn-secondary flex items-center justify-center gap-2 py-2.5 text-xs font-semibold"
            >
              <ArrowUpDown size={14} />
              <span>Tanggal: {sortOrder === 'desc' ? 'Terbaru' : 'Terlama'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Daftar Pengajuan */}
      {loading ? (
        <div className="card py-12 text-center text-sm text-gray-500">
          Memuat riwayat pendaftaran dari database...
        </div>
      ) : registrations.length === 0 ? (
        <div className="card py-12">
          <EmptyState
            icon={ClipboardList}
            title="Belum ada pendaftaran"
            description={
              search || statusFilter !== 'Semua'
                ? 'Tidak ada pendaftaran yang sesuai dengan pencarian atau filter Anda.'
                : 'Yuk, temukan program kerja UK-PSM yang menarik dan daftarkan dirimu sebagai volunteer.'
            }
            actionLabel={search || statusFilter !== 'Semua' ? 'Reset Pencarian' : 'Cari Program Kerja'}
            actionTo={search || statusFilter !== 'Semua' ? null : '/relawan/cari-kegiatan'}
            onAction={
              search || statusFilter !== 'Semua'
                ? () => {
                    setSearch('');
                    setDebouncedSearch('');
                    setStatusFilter('Semua');
                  }
                : null
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {registrations.map((reg) => {
            const sch = reg.interviewSchedule;
            const isAnnounced = Boolean(reg.announcementPublished);
            const isLolosAkhir = reg.finalDecision === 'ACCEPTED';

            return (
              <div
                key={reg.id}
                className="card flex flex-col justify-between hover:border-amber-300 transition-all shadow-sm"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <StatusBadge status={reg.statusLabel} />
                    <span className="text-[11px] font-semibold text-gray-500 whitespace-nowrap">
                      {formatDate(reg.appliedAt)}
                    </span>
                  </div>

                  <div>
                    <span className="text-[11px] font-bold text-amber-700 uppercase tracking-wider block">
                      UK-PSM
                    </span>
                    <h3 className="font-extrabold text-gray-900 text-base mt-0.5 line-clamp-2">
                      {reg.event?.title || 'Program Kerja'}
                    </h3>
                    <div className="mt-2 flex items-center gap-2">
                      <span className="px-2.5 py-0.5 bg-amber-50 text-amber-950 font-bold rounded-lg text-xs border border-amber-200">
                        Divisi: {reg.division || 'Umum'}
                      </span>
                    </div>
                  </div>

                  {isAnnounced && (
                    <div
                      className={`p-3 rounded-xl border text-xs ${
                        isLolosAkhir
                          ? 'bg-emerald-50 text-emerald-900 border-emerald-200 font-bold'
                          : 'bg-rose-50 text-rose-900 border-rose-200 font-bold'
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <Award size={15} />
                        <span>Pengumuman: {reg.statusLabel}</span>
                      </div>
                    </div>
                  )}

                  {!isAnnounced && sch && (
                    <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-xl text-xs text-indigo-950">
                      <div className="flex items-center gap-1 font-bold">
                        <Calendar size={13} className="text-indigo-600" />
                        <span>Wawancara {sch.method}</span>
                      </div>
                      <p className="text-[11px] text-indigo-800 mt-0.5">
                        {sch.date} ({sch.startTime}
                        {sch.endTime ? ` - ${sch.endTime}` : ''} WIB)
                      </p>
                    </div>
                  )}
                </div>

                <div className="pt-4 mt-4 border-t border-gray-100 flex items-center justify-between">
                  <span className="text-xs text-gray-500">
                    Tahap: <strong className="text-gray-800">{reg.stageLabel || 'Administrasi'}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedReg(reg)}
                    className="btn-primary text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 shadow-sm"
                  >
                    <Eye size={14} />
                    <span>Lihat Detail</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Detail Pendaftaran Relawan */}
      <Modal
        show={Boolean(selectedReg)}
        onClose={() => setSelectedReg(null)}
        size="2xl"
      >
        <ModalHeader className="bg-amber-50/50 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <ClipboardList size={20} className="text-amber-500" />
            <span className="font-extrabold text-gray-900">Detail Status Pendaftaran Volunteer</span>
          </div>
        </ModalHeader>
        <ModalBody>
          {selectedReg && (() => {
            const sch = selectedReg.interviewSchedule;
            const isAnnounced = Boolean(selectedReg.announcementPublished);
            const isLolosAkhir = selectedReg.finalDecision === 'ACCEPTED';
            const isLolosAdm =
              selectedReg.statusLabel !== 'Menunggu Seleksi Administrasi' &&
              selectedReg.statusLabel !== 'Tidak Lolos Seleksi Administrasi';

            return (
              <div className="space-y-6">
                <div className="p-4 bg-amber-50/60 border border-amber-200 rounded-2xl space-y-2">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className="px-2.5 py-0.5 bg-amber-400 text-gray-950 font-black rounded text-[11px]">
                      Kegiatan UK-PSM
                    </span>
                    <StatusBadge status={selectedReg.statusLabel} />
                  </div>
                  <h3 className="text-lg font-black text-gray-900">{selectedReg.event?.title}</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-gray-600 pt-1">
                    <p>
                      Divisi yang Dilamar:{' '}
                      <strong className="text-gray-900">{selectedReg.division || 'Umum'}</strong>
                    </p>
                    <p>
                      Tanggal Pengajuan:{' '}
                      <strong className="text-gray-900">{formatDate(selectedReg.appliedAt)}</strong>
                    </p>
                  </div>
                </div>

                {isAnnounced ? (
                  <div
                    className={`p-5 rounded-2xl border ${
                      isLolosAkhir
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                        : 'bg-rose-50 border-rose-300 text-rose-950'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <Megaphone
                        size={20}
                        className={isLolosAkhir ? 'text-emerald-700' : 'text-rose-700'}
                      />
                      <h4 className="font-extrabold text-sm sm:text-base">
                        Pengumuman Resmi Hasil Seleksi
                      </h4>
                    </div>

                    <p className="text-xs font-semibold mb-2">
                      Keputusan Panitia:{' '}
                      <span className="font-black underline">{selectedReg.statusLabel}</span>{' '}
                      (Diumumkan pada {formatDate(selectedReg.announcementPublishedAt)})
                    </p>

                    {selectedReg.finalNotes && (
                      <div className="p-3 bg-white/80 rounded-xl border border-emerald-200 text-xs text-gray-800 leading-relaxed">
                        <p className="font-bold text-[11px] text-gray-500 mb-0.5">
                          Catatan Resmi Panitia UK-PSM:
                        </p>
                        <p className="italic">"{selectedReg.finalNotes}"</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-4 bg-gray-50 border border-gray-200 rounded-2xl flex items-center gap-3 text-xs text-gray-600">
                    <Clock size={18} className="text-amber-500 shrink-0" />
                    <div>
                      <p className="font-bold text-gray-800">Status Keputusan Akhir</p>
                      <p className="text-[11px] text-gray-500">
                        Keputusan akhir masih diproses dan akan dipublikasikan secara resmi oleh panitia UK-PSM setelah seluruh tahapan seleksi rampung.
                      </p>
                    </div>
                  </div>
                )}

                <div className="border border-gray-200 rounded-2xl p-4 sm:p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                      <Calendar size={16} className="text-amber-500" />
                      <span>Informasi Jadwal Wawancara</span>
                    </h4>
                    {sch && (
                      <span className="px-2.5 py-0.5 bg-indigo-100 text-indigo-900 font-bold rounded text-xs">
                        {sch.status === 'COMPLETED'
                          ? 'Selesai'
                          : sch.status === 'CANCELLED'
                            ? 'Dibatalkan'
                            : 'Terjadwal'}
                      </span>
                    )}
                  </div>

                  {sch ? (
                    <div className="space-y-3 text-xs">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-gray-50 p-3.5 rounded-xl border border-gray-100">
                        <div>
                          <p className="text-gray-500 font-medium">Tanggal Pelaksanaan</p>
                          <p className="text-sm font-bold text-gray-900 mt-0.5">{sch.date}</p>
                        </div>
                        <div>
                          <p className="text-gray-500 font-medium">Waktu Sesi</p>
                          <p className="text-sm font-bold text-gray-900 mt-0.5">
                            {sch.startTime}
                            {sch.endTime ? ` - ${sch.endTime}` : ''} WIB
                          </p>
                        </div>
                        <div>
                          <p className="text-gray-500 font-medium">Metode Wawancara</p>
                          <p className="text-sm font-bold text-gray-900 mt-0.5 flex items-center gap-1.5">
                            {sch.method === 'Tatap Muka' ? (
                              <MapPin size={14} className="text-amber-600" />
                            ) : (
                              <Video size={14} className="text-blue-600" />
                            )}
                            <span>{sch.method}</span>
                          </p>
                        </div>
                        <div>
                          <p className="text-gray-500 font-medium">
                            {sch.method === 'Tatap Muka' ? 'Lokasi Ruangan' : 'Tautan Rapat Daring'}
                          </p>
                          {sch.method === 'Tatap Muka' ? (
                            <p className="text-sm font-bold text-gray-900 mt-0.5">
                              {sch.location || '-'}
                            </p>
                          ) : (
                            <a
                              href={sch.meetingLink}
                              target="_blank"
                              rel="noreferrer"
                              className="text-sm font-bold text-blue-600 hover:underline mt-0.5 inline-flex items-center gap-1 truncate max-w-full"
                            >
                              <span>Buka Google Meet / Zoom</span>
                              <ExternalLink size={13} />
                            </a>
                          )}
                        </div>
                      </div>

                      {sch.interviewerName && (
                        <p className="text-xs text-gray-600">
                          <strong>Pewawancara:</strong> {sch.interviewerName}
                        </p>
                      )}

                      {sch.notes && (
                        <div className="p-3 bg-indigo-50/60 border border-indigo-100 rounded-xl">
                          <p className="font-bold text-[11px] text-indigo-900 mb-0.5">
                            Instruksi & Catatan Panitia:
                          </p>
                          <p className="text-gray-700 italic">"{sch.notes}"</p>
                        </div>
                      )}
                    </div>
                  ) : isLolosAdm ? (
                    <div className="p-4 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900 space-y-1">
                      <p className="font-bold">Selamat! Anda telah lolos Seleksi Administrasi.</p>
                      <p className="text-[11px] text-amber-800">
                        Jadwal wawancara sedang disiapkan oleh panitia UK-PSM. Harap periksa dashboard atau halaman ini secara berkala.
                      </p>
                    </div>
                  ) : (
                    <p className="text-xs text-gray-500 italic">
                      Jadwal wawancara hanya akan tersedia apabila Anda telah dinyatakan lolos seleksi administrasi oleh panitia.
                    </p>
                  )}
                </div>

                <div className="border border-gray-200 rounded-2xl p-4 sm:p-5 space-y-3">
                  <h4 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                    <FileText size={16} className="text-amber-500" />
                    <span>Perjalanan Tahapan Seleksi</span>
                  </h4>
                  <SelectionTimeline registration={selectedReg} />
                </div>
              </div>
            );
          })()}
        </ModalBody>
        <ModalFooter className="bg-gray-50/70 border-t border-gray-200">
          <div className="flex items-center justify-between w-full">
            <button
              type="button"
              onClick={() => setSelectedReg(null)}
              className="btn-secondary text-xs"
            >
              Tutup
            </button>
            <Link
              to="/relawan/cari-kegiatan"
              className="text-xs font-bold text-amber-700 hover:underline"
            >
              Jelajahi Program Lainnya
            </Link>
          </div>
        </ModalFooter>
      </Modal>
    </div>
  );
}
