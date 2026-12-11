// pages/coordinator/AdminSeleksiAdministrasi.jsx
import { useState, useEffect, useCallback } from 'react';
import { Modal, ModalHeader, ModalBody, ModalFooter } from 'flowbite-react';
import {
  FileCheck2, Check, X, Eye, User, Mail, Phone, Clock,
  CheckCircle2, XCircle, AlertCircle, RotateCcw
} from 'lucide-react';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import SearchBar from '../../components/SearchBar';
import { useAuth } from '../../context/AuthContext';
import { formatDate, formatDateTime } from '../../utils/dateHelpers';
import {
  getCoordinatorRegistrationsRequest,
  getCoordinatorRegistrationDetailRequest,
  updateRegistrationAdministrationRequest,
} from '../../utils/api';

const STATUS_META = {
  PENDING: {
    label: 'Menunggu Seleksi Administrasi',
    shortLabel: 'Menunggu',
    defaultNote: '',
  },
  ADMINISTRATIVE_PASSED: {
    label: 'Lolos Seleksi Administrasi',
    shortLabel: 'Lolos Administrasi',
    defaultNote:
      'Kualifikasi berkas pendaftar memenuhi syarat administrasi divisi kepanitiaan UK-PSM.',
  },
  ADMINISTRATIVE_FAILED: {
    label: 'Tidak Lolos Seleksi Administrasi',
    shortLabel: 'Tidak Lolos Administrasi',
    defaultNote: '',
  },
};

const LOCKED_ADMIN_STATUSES = ['INTERVIEW', 'ACCEPTED', 'REJECTED'];

export default function AdminSeleksiAdministrasi({ embedded = false, onStatusUpdated }) {
  const { logout } = useAuth();

  const [registrations, setRegistrations] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [search, setSearch] = useState('');
  const [filterEventId, setFilterEventId] = useState('Semua');
  const [filterStatus, setFilterStatus] = useState('Semua');

  // Detail Modal
  const [detailReg, setDetailReg] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Decision Modal
  const [decisionModal, setDecisionModal] = useState({
    isOpen: false,
    reg: null,
    targetStatus: 'ADMINISTRATIVE_PASSED',
    catatan: '',
  });

  const [notification, setNotification] = useState(null);

  const fetchRegistrations = useCallback(async () => {
    setLoading(true);
    const res = await getCoordinatorRegistrationsRequest({
      search,
      eventId: filterEventId,
      status: filterStatus,
      sort: 'desc',
    });

    if (res.status === 401 || res.status === 403) {
      setLoading(false);
      logout();
      return;
    }

    if (res.ok && res.data) {
      setRegistrations(Array.isArray(res.data.registrations) ? res.data.registrations : []);
      setEvents(Array.isArray(res.data.events) ? res.data.events : []);
    } else {
      setRegistrations([]);
      setNotification({
        type: 'error',
        message: res.message || 'Gagal memuat data seleksi administrasi dari database.',
      });
    }
    setLoading(false);
  }, [search, filterEventId, filterStatus, logout]);

  useEffect(() => {
    fetchRegistrations();
  }, [fetchRegistrations]);

  async function handleOpenDetail(reg) {
    setDetailReg(reg);
    setLoadingDetail(true);

    const res = await getCoordinatorRegistrationDetailRequest(reg.id);
    if (res.status === 401 || res.status === 403) {
      setLoadingDetail(false);
      logout();
      return;
    }

    if (res.ok && res.data) {
      setDetailReg(res.data);
    }
    setLoadingDetail(false);
  }

  function openDecision(reg, targetStatus) {
    const meta = STATUS_META[targetStatus] || STATUS_META.PENDING;
    const existingNote = reg.adminNotes || '';
    const catatan =
      targetStatus === 'PENDING'
        ? existingNote
        : existingNote || meta.defaultNote;

    setDecisionModal({
      isOpen: true,
      reg,
      targetStatus,
      catatan,
    });
  }

  async function handleSaveDecision() {
    if (!decisionModal.reg) return;
    setSubmitting(true);

    const res = await updateRegistrationAdministrationRequest(decisionModal.reg.id, {
      status: decisionModal.targetStatus,
      adminNotes: decisionModal.catatan,
    });

    if (res.status === 401 || res.status === 403) {
      setSubmitting(false);
      logout();
      return;
    }

    setSubmitting(false);

    if (res.ok && res.data) {
      const candidateName = decisionModal.reg.volunteer?.name || 'kandidat';
      const meta = STATUS_META[decisionModal.targetStatus];
      setNotification({
        type: 'success',
        message: `Status administrasi untuk ${candidateName} berhasil disimpan menjadi "${meta.label}".`,
      });
      setDecisionModal({
        isOpen: false,
        reg: null,
        targetStatus: 'ADMINISTRATIVE_PASSED',
        catatan: '',
      });
      if (detailReg && detailReg.id === res.data.id) {
        setDetailReg(res.data);
      }
      await fetchRegistrations();
      if (typeof onStatusUpdated === 'function') {
        onStatusUpdated();
      }
    } else {
      setNotification({
        type: 'error',
        message: res.message || 'Gagal menyimpan keputusan seleksi administrasi.',
      });
    }
  }

  function isAdminEditable(reg) {
    return !reg?.interviewSchedule && !LOCKED_ADMIN_STATUSES.includes(reg?.status);
  }

  return (
    <div className={embedded ? 'space-y-6' : 'space-y-6 max-w-7xl mx-auto'}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-100 text-amber-900 rounded-full text-xs font-bold mb-2">
            <FileCheck2 size={14} />
            <span>Tahap 1: Verifikasi Berkas & Persyaratan</span>
          </div>
          {embedded ? (
            <h2 className="text-lg font-extrabold text-gray-900">Seleksi Administrasi</h2>
          ) : (
            <h1 className="page-title">Seleksi Administrasi</h1>
          )}
          <p className="text-sm text-gray-500 mt-1">
            Periksa profil, keahlian, dan motivasi pendaftar kepanitiaan UK-PSM, lalu tetapkan status menunggu, lolos, atau tidak lolos administrasi.
          </p>
        </div>
      </div>

      {/* Notifikasi */}
      {notification && (
        <div
          className={`p-4 rounded-xl flex items-center justify-between text-sm ${
            notification.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {notification.type === 'success' ? (
              <CheckCircle2 size={18} className="shrink-0" />
            ) : (
              <AlertCircle size={18} className="shrink-0" />
            )}
            <span className="font-semibold">{notification.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotification(null)}
            className="text-gray-400 hover:text-gray-600"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Filter and Search */}
      <div className="card space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-4">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Cari nama relawan, email, divisi..."
            />
          </div>

          <div className="sm:col-span-3">
            <select
              value={filterEventId}
              onChange={(e) => setFilterEventId(e.target.value)}
              className="w-full form-input py-2.5 text-xs font-semibold"
            >
              <option value="Semua">Semua Program Kerja</option>
              {events.map((evt) => (
                <option key={evt.id} value={String(evt.id)}>
                  {evt.title}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full form-input py-2.5 text-xs font-semibold"
            >
              <option value="Semua">Semua Status Administrasi</option>
              <option value="PENDING">Menunggu Seleksi</option>
              <option value="LOLOS_ADMINISTRASI">Lolos Administrasi</option>
              <option value="ADMINISTRATIVE_FAILED">Tidak Lolos Administrasi</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setFilterEventId('Semua');
                setFilterStatus('Semua');
              }}
              className="w-full btn-secondary py-2.5 text-xs font-semibold text-center inline-flex items-center justify-center gap-1.5"
            >
              <RotateCcw size={13} />
              <span>Reset Filter</span>
            </button>
          </div>
        </div>
      </div>

      {/* Tabel Data Pendaftar */}
      <div className="card p-0 overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-gray-500 font-medium">
            Memuat data seleksi administrasi dari database...
          </div>
        ) : registrations.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={FileCheck2}
              title="Tidak ada pendaftar administrasi"
              description="Tidak ada data pendaftaran di database yang sesuai dengan kriteria filter yang dipilih."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-700">
              <thead className="bg-gray-50/80 text-xs font-bold uppercase tracking-wider text-gray-600 border-b border-gray-100">
                <tr>
                  <th className="px-6 py-4">Pendaftar</th>
                  <th className="px-6 py-4">Program Kerja & Divisi</th>
                  <th className="px-6 py-4">Tanggal Daftar</th>
                  <th className="px-6 py-4">Status Seleksi</th>
                  <th className="px-6 py-4 text-center">Tindakan Keputusan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {registrations.map((reg) => {
                  const applicant = reg.volunteer;
                  const event = reg.event;
                  const editable = isAdminEditable(reg);
                  const isPending = reg.status === 'PENDING';
                  const isLolosAdm =
                    reg.status === 'ADMINISTRATIVE_PASSED' ||
                    LOCKED_ADMIN_STATUSES.includes(reg.status);
                  const isTidakLolosAdm = reg.status === 'ADMINISTRATIVE_FAILED';

                  return (
                    <tr key={reg.id} className="hover:bg-amber-50/20 transition-colors">
                      {/* Pendaftar info */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-amber-400 text-gray-950 font-black flex items-center justify-center text-sm shadow-sm shrink-0">
                            {applicant?.name?.charAt(0)?.toUpperCase() || 'V'}
                          </div>
                          <div>
                            <p className="font-bold text-gray-900">{applicant?.name || 'Relawan'}</p>
                            <p className="text-xs text-gray-500">{applicant?.email || '-'}</p>
                          </div>
                        </div>
                      </td>

                      {/* Event & Divisi */}
                      <td className="px-6 py-4">
                        <p className="font-semibold text-gray-900 line-clamp-1">{event?.title || '-'}</p>
                        <div className="flex items-center gap-1.5 mt-1">
                          <span className="inline-block px-2 py-0.5 bg-gray-100 text-gray-700 rounded-md text-xs font-medium">
                            Divisi: {reg.division || 'Umum'}
                          </span>
                        </div>
                      </td>

                      {/* Tanggal */}
                      <td className="px-6 py-4 text-xs font-medium text-gray-500 whitespace-nowrap">
                        {formatDate(reg.appliedAt)}
                      </td>

                      {/* Status */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <StatusBadge status={reg.statusLabel} />
                      </td>

                      {/* Actions */}
                      <td className="px-6 py-4 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenDetail(reg)}
                            className="p-2 text-slate-700 bg-slate-100 hover:bg-amber-100 hover:text-amber-900 border border-slate-200 rounded-lg transition-colors"
                            title="Lihat Detail Profil & Berkas"
                          >
                            <Eye size={15} />
                          </button>

                          <button
                            type="button"
                            disabled={!editable || isPending}
                            onClick={() => openDecision(reg, 'PENDING')}
                            className={`px-2.5 py-1.5 text-xs font-bold rounded-lg flex items-center gap-1 transition-all ${
                              isPending
                                ? 'bg-amber-100 text-amber-900 border border-amber-300 cursor-default'
                                : editable
                                  ? 'bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200'
                                  : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                            }`}
                            title={
                              editable
                                ? 'Kembalikan ke Menunggu Seleksi Administrasi'
                                : 'Sudah masuk tahap wawancara/keputusan akhir'
                            }
                          >
                            <Clock size={13} />
                            <span>Menunggu</span>
                          </button>

                          <button
                            type="button"
                            disabled={!editable}
                            onClick={() => openDecision(reg, 'ADMINISTRATIVE_PASSED')}
                            className={`px-2.5 py-1.5 text-xs font-bold rounded-lg flex items-center gap-1 transition-all ${
                              isLolosAdm
                                ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                                : editable
                                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm'
                                  : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                            }`}
                            title={
                              editable
                                ? 'Tetapkan Lolos Seleksi Administrasi'
                                : 'Sudah masuk tahap wawancara/keputusan akhir'
                            }
                          >
                            <Check size={14} />
                            <span>Lolos</span>
                          </button>

                          <button
                            type="button"
                            disabled={!editable}
                            onClick={() => openDecision(reg, 'ADMINISTRATIVE_FAILED')}
                            className={`px-2.5 py-1.5 text-xs font-bold rounded-lg flex items-center gap-1 transition-all ${
                              isTidakLolosAdm
                                ? 'bg-rose-100 text-rose-900 border border-rose-300'
                                : editable
                                  ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-sm'
                                  : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                            }`}
                            title={
                              editable
                                ? 'Tetapkan Tidak Lolos Seleksi Administrasi'
                                : 'Sudah masuk tahap wawancara/keputusan akhir'
                            }
                          >
                            <X size={14} />
                            <span>Tolak</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Detail Pendaftar */}
      <Modal show={Boolean(detailReg)} onClose={() => setDetailReg(null)} size="lg">
        <ModalHeader className="bg-amber-50/50 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <User size={18} className="text-amber-500" />
            <span className="font-bold text-gray-900">Detail Profil & Berkas Pendaftar</span>
          </div>
        </ModalHeader>
        <ModalBody>
          {loadingDetail && (
            <p className="text-[11px] text-amber-700 font-medium mb-3">
              Memperbarui detail terbaru dari database...
            </p>
          )}
          {detailReg && (
              <div className="space-y-5">
                {/* Status Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 bg-gray-50 rounded-xl border border-gray-100">
                  <div>
                    <p className="text-xs text-gray-500 font-medium">Status Seleksi Saat Ini</p>
                    <div className="mt-1">
                      <StatusBadge status={detailReg.statusLabel} />
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-500 font-medium">Tanggal Pengajuan</p>
                    <p className="text-xs font-bold text-gray-800 mt-1">
                      {formatDateTime(detailReg.appliedAt)}
                    </p>
                  </div>
                </div>

                {/* Profil Kandidat */}
                <div className="border border-gray-100 rounded-xl p-4 space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-amber-700">
                    Identitas Calon Volunteer
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <p className="text-gray-500 font-medium">Nama Lengkap</p>
                      <p className="text-sm font-bold text-gray-900 mt-0.5">
                        {detailReg.volunteer?.name || '-'}
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-500 font-medium">Alamat Email</p>
                      <p className="text-sm font-semibold text-gray-900 mt-0.5 flex items-center gap-1.5">
                        <Mail size={13} className="text-amber-600 shrink-0" />
                        <span>{detailReg.volunteer?.email || '-'}</span>
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-500 font-medium">Kontak WhatsApp / HP</p>
                      <p className="text-sm font-semibold text-gray-900 mt-0.5 flex items-center gap-1.5">
                        <Phone size={13} className="text-amber-600 shrink-0" />
                        <span>{detailReg.volunteer?.phone || '-'}</span>
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-500 font-medium">Keahlian & Minat</p>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        {detailReg.volunteer?.skills?.length > 0 ? (
                          detailReg.volunteer.skills.map((skill) => (
                            <span
                              key={skill}
                              className="text-[11px] bg-amber-100 text-amber-950 font-bold px-2 py-0.5 rounded-md border border-amber-200"
                            >
                              {skill}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-gray-400">Belum dicantumkan</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Minat & Berkas */}
                <div className="border border-gray-100 rounded-xl p-4 space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-amber-700">
                    Program Kerja & Berkas Pendaftaran
                  </h4>
                  <div>
                    <p className="text-xs text-gray-500">Program Kerja UK-PSM</p>
                    <p className="text-sm font-bold text-gray-900 mt-0.5">
                      {detailReg.event?.title || '-'}
                    </p>
                    {detailReg.event?.location && (
                      <p className="text-xs text-gray-500 mt-0.5">{detailReg.event.location}</p>
                    )}
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Divisi yang Diajukan</p>
                    <span className="inline-block mt-1 px-3 py-1 bg-amber-100 text-amber-950 font-bold rounded-lg text-xs">
                      {detailReg.division || 'Umum'}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Motivasi / Pengalaman Terkait</p>
                    <p className="text-xs text-gray-700 mt-1 p-3 bg-gray-50 rounded-lg italic leading-relaxed">
                      {detailReg.motivation ? `"${detailReg.motivation}"` : 'Tidak ada keterangan motivasi.'}
                    </p>
                  </div>
                  {(detailReg.adminNotes || detailReg.adminReviewedAt) && (
                    <div className="p-3 bg-amber-50/70 border border-amber-100 rounded-lg space-y-1">
                      <p className="text-xs font-bold text-amber-900">
                        Catatan Verifikasi Administrasi
                      </p>
                      <p className="text-xs text-gray-700">
                        {detailReg.adminNotes || 'Tidak ada catatan tambahan.'}
                      </p>
                      {detailReg.adminReviewedAt && (
                        <p className="text-[11px] text-gray-500">
                          Terakhir diverifikasi: {formatDateTime(detailReg.adminReviewedAt)}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
        </ModalBody>
        <ModalFooter className="bg-gray-50/70 border-t border-gray-200">
          <div className="flex flex-wrap items-center justify-between gap-2 w-full">
            <button type="button" onClick={() => setDetailReg(null)} className="btn-secondary text-xs">
              Tutup
            </button>
            {detailReg && isAdminEditable(detailReg) && (
              <div className="flex flex-wrap gap-2">
                {detailReg.status !== 'PENDING' && (
                  <button
                    type="button"
                    onClick={() => {
                      const reg = detailReg;
                      setDetailReg(null);
                      openDecision(reg, 'PENDING');
                    }}
                    className="btn-secondary text-xs font-bold flex items-center gap-1.5"
                  >
                    <Clock size={14} />
                    <span>Tetapkan Menunggu</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const reg = detailReg;
                    setDetailReg(null);
                    openDecision(reg, 'ADMINISTRATIVE_PASSED');
                  }}
                  className="btn-success text-xs font-bold flex items-center gap-1.5"
                >
                  <Check size={14} />
                  <span>Tetapkan Lolos</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const reg = detailReg;
                    setDetailReg(null);
                    openDecision(reg, 'ADMINISTRATIVE_FAILED');
                  }}
                  className="btn-danger text-xs font-bold flex items-center gap-1.5"
                >
                  <X size={14} />
                  <span>Tetapkan Tidak Lolos</span>
                </button>
              </div>
            )}
          </div>
        </ModalFooter>
      </Modal>

      {/* Modal Konfirmasi Keputusan Administrasi */}
      <Modal
        show={decisionModal.isOpen}
        onClose={() => !submitting && setDecisionModal({ ...decisionModal, isOpen: false })}
        size="md"
      >
        <ModalHeader className="bg-amber-50/50 border-b border-gray-200">
          <div className="flex items-center gap-2">
            {decisionModal.targetStatus === 'ADMINISTRATIVE_PASSED' ? (
              <CheckCircle2 size={18} className="text-emerald-600" />
            ) : decisionModal.targetStatus === 'ADMINISTRATIVE_FAILED' ? (
              <XCircle size={18} className="text-rose-600" />
            ) : (
              <Clock size={18} className="text-amber-600" />
            )}
            <span className="font-bold text-gray-900">
              Konfirmasi {STATUS_META[decisionModal.targetStatus]?.shortLabel}
            </span>
          </div>
        </ModalHeader>
        <ModalBody>
          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              Apakah Anda yakin ingin menetapkan pendaftar{' '}
              <strong className="text-gray-900">
                {decisionModal.reg?.volunteer?.name || 'Relawan'}
              </strong>{' '}
              menjadi{' '}
              <span
                className={`font-bold ${
                  decisionModal.targetStatus === 'ADMINISTRATIVE_PASSED'
                    ? 'text-emerald-700'
                    : decisionModal.targetStatus === 'ADMINISTRATIVE_FAILED'
                      ? 'text-rose-700'
                      : 'text-amber-700'
                }`}
              >
                {STATUS_META[decisionModal.targetStatus]?.label}
              </span>
              ?
            </p>

            {decisionModal.targetStatus === 'ADMINISTRATIVE_PASSED' && (
              <div className="p-3 bg-emerald-50 text-emerald-800 text-xs rounded-xl flex items-start gap-2">
                <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
                <span>
                  Kandidat yang lolos seleksi administrasi memenuhi syarat untuk dijadwalkan wawancara oleh tim penguji UK-PSM.
                </span>
              </div>
            )}
            {decisionModal.targetStatus === 'ADMINISTRATIVE_FAILED' && (
              <div className="p-3 bg-rose-50 text-rose-800 text-xs rounded-xl flex items-start gap-2">
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                <span>
                  Kandidat yang tidak lolos seleksi administrasi tidak dapat dijadwalkan sesi wawancara.
                </span>
              </div>
            )}
            {decisionModal.targetStatus === 'PENDING' && (
              <div className="p-3 bg-amber-50 text-amber-900 text-xs rounded-xl flex items-start gap-2">
                <Clock size={16} className="shrink-0 mt-0.5" />
                <span>
                  Status pendaftar akan dikembalikan ke antrean menunggu verifikasi seleksi administrasi.
                </span>
              </div>
            )}

            <div>
              <label className="form-label text-xs">
                {decisionModal.targetStatus === 'ADMINISTRATIVE_PASSED'
                  ? 'Catatan Kualifikasi (Opsional untuk Panitia)'
                  : decisionModal.targetStatus === 'ADMINISTRATIVE_FAILED'
                    ? 'Alasan Tidak Lolos (Disimpan di Database)'
                    : 'Catatan Peninjauan (Opsional)'}
              </label>
              <textarea
                rows={3}
                value={decisionModal.catatan}
                onChange={(e) => setDecisionModal({ ...decisionModal, catatan: e.target.value })}
                placeholder={
                  decisionModal.targetStatus === 'ADMINISTRATIVE_PASSED'
                    ? 'Misal: Kualifikasi berkas dan pengalaman sesuai kebutuhan divisi.'
                    : decisionModal.targetStatus === 'ADMINISTRATIVE_FAILED'
                      ? 'Misal: Berkas atau pengalaman belum memenuhi kualifikasi divisi.'
                      : 'Misal: Perlu peninjauan ulang kelengkapan berkas.'
                }
                className="form-input text-xs"
              />
            </div>
          </div>
        </ModalBody>
        <ModalFooter className="bg-gray-50/70 border-t border-gray-200">
          <div className="flex items-center justify-end gap-2 w-full">
            <button
              type="button"
              disabled={submitting}
              onClick={() => setDecisionModal({ ...decisionModal, isOpen: false })}
              className="btn-secondary text-xs"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={handleSaveDecision}
              className={`text-xs font-bold px-4 py-2 rounded-xl text-white transition-all ${
                decisionModal.targetStatus === 'ADMINISTRATIVE_PASSED'
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : decisionModal.targetStatus === 'ADMINISTRATIVE_FAILED'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-amber-500 hover:bg-amber-600 text-gray-950'
              }`}
            >
              {submitting ? 'Menyimpan...' : 'Simpan Keputusan'}
            </button>
          </div>
        </ModalFooter>
      </Modal>
    </div>
  );
}
