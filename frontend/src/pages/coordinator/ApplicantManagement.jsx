// pages/coordinator/ApplicantManagement.jsx
import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Modal, ModalHeader, ModalBody, ModalFooter } from 'flowbite-react';
import {
  ClipboardList, Check, X, Eye, ArrowUpDown, CheckCircle2,
  AlertCircle, RotateCcw, Mail, Phone, FileCheck2, Megaphone, Clock
} from 'lucide-react';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import SearchBar from '../../components/SearchBar';
import ConfirmationDialog from '../../components/ConfirmationDialog';
import AdminSeleksiAdministrasi from './AdminSeleksiAdministrasi';
import AdminPengumumanHasil from './AdminPengumumanHasil';
import { useAuth } from '../../context/AuthContext';
import { formatDate, formatDateTime } from '../../utils/dateHelpers';
import {
  getCoordinatorRegistrationsRequest,
  getCoordinatorRegistrationDetailRequest,
  updateRegistrationAdministrationRequest,
  getCoordinatorAnnouncementsRequest,
} from '../../utils/api';

const VALID_TABS = ['semua', 'administrasi', 'pengumuman'];
const LOCKED_ADMIN_STATUSES = ['INTERVIEW', 'ACCEPTED', 'REJECTED'];

const ADMIN_DECISION_META = {
  PENDING: {
    title: 'Kembalikan ke Menunggu',
    label: 'Menunggu Seleksi Administrasi',
    dangerous: false,
  },
  ADMINISTRATIVE_PASSED: {
    title: 'Tetapkan Lolos Administrasi',
    label: 'Lolos Seleksi Administrasi',
    dangerous: false,
  },
  ADMINISTRATIVE_FAILED: {
    title: 'Tetapkan Tidak Lolos Administrasi',
    label: 'Tidak Lolos Seleksi Administrasi',
    dangerous: true,
  },
};

export default function ApplicantManagement() {
  const { logout } = useAuth();

  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const activeTab = VALID_TABS.includes(rawTab) ? rawTab : 'semua';

  const [registrations, setRegistrations] = useState([]);
  const [events, setEvents] = useState([]);
  const [counts, setCounts] = useState({
    total: 0,
    pending: 0,
    administrativePassed: 0,
    administrativeFailed: 0,
  });
  const [pendingPublishCount, setPendingPublishCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [search, setSearch] = useState('');
  const [filterEventId, setFilterEventId] = useState('Semua');
  const [filterStatus, setFilterStatus] = useState('Semua');
  const [sortOrder, setSortOrder] = useState('desc');

  // Detail Modal
  const [selectedReg, setSelectedReg] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Confirmation state
  const [confirmAction, setConfirmAction] = useState(null); // { regId, status, title, message, dangerous }
  const [notification, setNotification] = useState(null);

  function handleTabChange(tab) {
    if (tab === 'semua') {
      setSearchParams({}, { replace: true });
    } else {
      setSearchParams({ tab }, { replace: true });
    }
  }

  const fetchRegistrations = useCallback(async () => {
    setLoading(true);
    const res = await getCoordinatorRegistrationsRequest({
      search,
      eventId: filterEventId,
      status: filterStatus,
      sort: sortOrder,
    });

    if (res.status === 401 || res.status === 403) {
      setLoading(false);
      logout();
      return;
    }

    if (res.ok && res.data) {
      setRegistrations(Array.isArray(res.data.registrations) ? res.data.registrations : []);
      setEvents(Array.isArray(res.data.events) ? res.data.events : []);
      if (res.data.counts) {
        setCounts(res.data.counts);
      }
    } else {
      setRegistrations([]);
      setNotification({
        type: 'error',
        message: res.message || 'Gagal memuat data pendaftar dari database.',
      });
    }
    setLoading(false);
  }, [search, filterEventId, filterStatus, sortOrder, logout]);

  const refreshCounts = useCallback(async () => {
    const [regRes, annRes] = await Promise.all([
      getCoordinatorRegistrationsRequest({ sort: 'desc' }),
      getCoordinatorAnnouncementsRequest(),
    ]);

    if (
      regRes.status === 401 ||
      regRes.status === 403 ||
      annRes.status === 401 ||
      annRes.status === 403
    ) {
      logout();
      return;
    }

    if (regRes.ok && regRes.data?.counts) {
      setCounts(regRes.data.counts);
    }
    if (annRes.ok && annRes.data?.counts) {
      setPendingPublishCount(annRes.data.counts.pendingPublish || 0);
    }
  }, [logout]);

  useEffect(() => {
    if (activeTab === 'semua') {
      fetchRegistrations();
    }
    refreshCounts();
  }, [activeTab, fetchRegistrations, refreshCounts]);

  function isAdminEditable(reg) {
    return !reg?.interviewSchedule && !LOCKED_ADMIN_STATUSES.includes(reg?.status);
  }

  async function handleOpenDetail(reg) {
    setSelectedReg(reg);
    setLoadingDetail(true);

    const res = await getCoordinatorRegistrationDetailRequest(reg.id);
    if (res.status === 401 || res.status === 403) {
      setLoadingDetail(false);
      logout();
      return;
    }

    if (res.ok && res.data) {
      setSelectedReg(res.data);
    }
    setLoadingDetail(false);
  }

  function triggerDecision(reg, targetStatus) {
    const meta = ADMIN_DECISION_META[targetStatus];
    if (!meta) return;

    setConfirmAction({
      regId: reg.id,
      status: targetStatus,
      adminNotes: reg.adminNotes || '',
      title: meta.title,
      message: `Apakah Anda yakin ingin mengubah status administrasi ${
        reg.volunteer?.name || 'relawan'
      } untuk kegiatan "${reg.event?.title || 'ini'}" menjadi ${meta.label}?`,
      dangerous: meta.dangerous,
    });
  }

  async function handleConfirmDecision() {
    if (!confirmAction) return;
    setSubmitting(true);

    const res = await updateRegistrationAdministrationRequest(confirmAction.regId, {
      status: confirmAction.status,
      adminNotes: confirmAction.adminNotes,
    });

    if (res.status === 401 || res.status === 403) {
      setSubmitting(false);
      logout();
      return;
    }

    setSubmitting(false);
    setConfirmAction(null);

    if (res.ok && res.data) {
      const meta = ADMIN_DECISION_META[confirmAction.status];
      setNotification({
        type: 'success',
        message: `Verifikasi administrasi berhasil disimpan: status diubah menjadi ${meta?.label || res.data.statusLabel}.`,
      });
      if (selectedReg && selectedReg.id === res.data.id) {
        setSelectedReg(res.data);
      }
      await Promise.all([fetchRegistrations(), refreshCounts()]);
    } else {
      setNotification({
        type: 'error',
        message: res.message || 'Gagal memperbarui status verifikasi administrasi.',
      });
    }
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="page-title">Data Pendaftar</h1>
        <p className="text-sm text-gray-500 mt-1">
          Tinjau seluruh pengajuan volunteer dari database, lakukan seleksi administrasi, serta tetapkan dan publikasikan pengumuman hasil seleksi.
        </p>
      </div>

      {/* Tabs Navigasi Data Pendaftar */}
      <div className="flex flex-wrap gap-2 p-1.5 bg-white border border-gray-200 rounded-2xl shadow-sm w-fit">
        <button
          type="button"
          onClick={() => handleTabChange('semua')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'semua'
              ? 'bg-amber-400 text-gray-950 shadow-sm'
              : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          <ClipboardList size={15} />
          <span>Semua Pendaftar</span>
          <span
            className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
              activeTab === 'semua' ? 'bg-gray-950/10 text-gray-950' : 'bg-gray-100 text-gray-700'
            }`}
          >
            {counts.total}
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('administrasi')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'administrasi'
              ? 'bg-amber-400 text-gray-950 shadow-sm'
              : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          <FileCheck2 size={15} />
          <span>Seleksi Administrasi</span>
          {counts.pending > 0 && (
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                activeTab === 'administrasi'
                  ? 'bg-gray-950 text-amber-400'
                  : 'bg-amber-100 text-amber-900'
              }`}
            >
              {counts.pending}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('pengumuman')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'pengumuman'
              ? 'bg-amber-400 text-gray-950 shadow-sm'
              : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          <Megaphone size={15} />
          <span>Pengumuman Hasil</span>
          {pendingPublishCount > 0 && (
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                activeTab === 'pengumuman'
                  ? 'bg-gray-950 text-amber-400'
                  : 'bg-sky-100 text-sky-900'
              }`}
            >
              {pendingPublishCount}
            </span>
          )}
        </button>
      </div>

      {activeTab === 'administrasi' && (
        <AdminSeleksiAdministrasi embedded onStatusUpdated={refreshCounts} />
      )}

      {activeTab === 'pengumuman' && (
        <AdminPengumumanHasil embedded onUpdated={refreshCounts} />
      )}

      {activeTab === 'semua' && (
        <>
          {notification && (
            <div
              className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${
                notification.type === 'success'
                  ? 'bg-green-50 border-green-200 text-green-900'
                  : 'bg-red-50 border-red-200 text-red-900'
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-medium">
                {notification.type === 'success' ? (
                  <CheckCircle2 size={18} className="text-green-600 shrink-0" />
                ) : (
                  <AlertCircle size={18} className="text-red-600 shrink-0" />
                )}
                <span>{notification.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setNotification(null)}
                className="text-xs text-gray-400 hover:text-gray-700 font-semibold"
              >
                Tutup
              </button>
            </div>
          )}

          {/* Filter and Search */}
          <div className="card space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-5">
                <SearchBar
                  value={search}
                  onChange={setSearch}
                  placeholder="Cari nama relawan, email, atau divisi..."
                />
              </div>

              <div className="sm:col-span-4">
                <select
                  value={filterEventId}
                  onChange={(e) => setFilterEventId(e.target.value)}
                  className="w-full form-input py-2.5"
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
                  className="w-full form-input py-2.5"
                >
                  <option value="Semua">Semua Status</option>
                  <option value="PENDING">Menunggu Seleksi Administrasi</option>
                  <option value="ADMINISTRATIVE_PASSED">Lolos Seleksi Administrasi</option>
                  <option value="ADMINISTRATIVE_FAILED">Tidak Lolos Seleksi Administrasi</option>
                  <option value="INTERVIEW">Wawancara Dijadwalkan</option>
                  <option value="ACCEPTED">Lolos Seleksi Akhir</option>
                  <option value="REJECTED">Tidak Lolos Seleksi Akhir</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-100 text-sm">
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <span>
                  Ditemukan <strong>{registrations.length}</strong> data pendaftar
                </span>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc')}
                  className="btn-secondary text-xs py-1.5 px-3 inline-flex items-center gap-1.5"
                >
                  <ArrowUpDown size={13} />
                  <span>Tanggal: {sortOrder === 'desc' ? 'Terbaru' : 'Terlama'}</span>
                </button>

                {(search || filterEventId !== 'Semua' || filterStatus !== 'Semua') && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setFilterEventId('Semua');
                      setFilterStatus('Semua');
                    }}
                    className="inline-flex items-center gap-1 text-xs text-red-600 hover:text-red-700 font-medium"
                  >
                    <RotateCcw size={13} />
                    <span>Reset</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Applicants Table */}
          {loading ? (
            <div className="card py-12 text-center text-sm text-gray-500 font-medium">
              Memuat data pendaftar dari database...
            </div>
          ) : registrations.length > 0 ? (
            <div className="card p-0 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-gray-100">
                      <th className="table-th">Relawan</th>
                      <th className="table-th">Kegiatan</th>
                      <th className="table-th">Divisi Dipilih</th>
                      <th className="table-th">Tanggal Daftar</th>
                      <th className="table-th">Status</th>
                      <th className="table-th text-center">Verifikasi Administrasi</th>
                      <th className="table-th text-right">Detail</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {registrations.map((reg) => {
                      const applicant = reg.volunteer;
                      const event = reg.event;
                      const editable = isAdminEditable(reg);

                      return (
                        <tr key={reg.id} className="hover:bg-gray-50/70 transition-colors">
                          <td className="table-td font-semibold text-gray-900">
                            <div>
                              <p>{applicant?.name || 'Relawan'}</p>
                              <p className="text-xs text-gray-400 font-normal">
                                {applicant?.email || '-'}
                              </p>
                            </div>
                          </td>
                          <td className="table-td text-gray-700 text-xs font-medium">
                            <span className="line-clamp-1">{event?.title || '-'}</span>
                          </td>
                          <td className="table-td text-gray-600 text-xs whitespace-nowrap">
                            {reg.division || 'Umum'}
                          </td>
                          <td className="table-td text-gray-500 text-xs whitespace-nowrap">
                            {formatDate(reg.appliedAt)}
                          </td>
                          <td className="table-td whitespace-nowrap">
                            <StatusBadge status={reg.statusLabel} />
                          </td>
                          <td className="table-td text-center whitespace-nowrap">
                            {editable ? (
                              <div className="inline-flex items-center gap-1.5">
                                {reg.status !== 'PENDING' && (
                                  <button
                                    type="button"
                                    disabled={submitting}
                                    onClick={() => triggerDecision(reg, 'PENDING')}
                                    className="btn-secondary text-xs py-1 px-2 inline-flex items-center gap-1"
                                    title="Kembalikan ke Menunggu"
                                  >
                                    <Clock size={13} />
                                    <span>Menunggu</span>
                                  </button>
                                )}
                                {reg.status !== 'ADMINISTRATIVE_PASSED' && (
                                  <button
                                    type="button"
                                    disabled={submitting}
                                    onClick={() => triggerDecision(reg, 'ADMINISTRATIVE_PASSED')}
                                    className="btn-success text-xs py-1 px-2.5 inline-flex items-center gap-1"
                                    title="Lolos Seleksi Administrasi"
                                  >
                                    <Check size={14} />
                                    <span>Lolos</span>
                                  </button>
                                )}
                                {reg.status !== 'ADMINISTRATIVE_FAILED' && (
                                  <button
                                    type="button"
                                    disabled={submitting}
                                    onClick={() => triggerDecision(reg, 'ADMINISTRATIVE_FAILED')}
                                    className="btn-danger text-xs py-1 px-2.5 inline-flex items-center gap-1"
                                    title="Tidak Lolos Seleksi Administrasi"
                                  >
                                    <X size={14} />
                                    <span>Tolak</span>
                                  </button>
                                )}
                              </div>
                            ) : (
                              <span className="text-[11px] font-semibold text-gray-400">
                                Tahap Lanjutan
                              </span>
                            )}
                          </td>
                          <td className="table-td text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handleOpenDetail(reg)}
                              className="btn-secondary text-xs py-1.5 px-3 inline-flex items-center gap-1"
                            >
                              <Eye size={13} />
                              <span>Profil & Berkas</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="card">
              <EmptyState
                icon={ClipboardList}
                title="Tidak Ada Data Pendaftar"
                description="Belum ada data pendaftar di database yang cocok dengan filter yang ditentukan."
              />
            </div>
          )}

          {/* Modal Detail Pendaftar & Berkas */}
          {selectedReg && (
            <Modal show={Boolean(selectedReg)} onClose={() => setSelectedReg(null)} size="md">
              <ModalHeader className="bg-amber-50/50 border-b border-gray-200">
                <span className="font-bold text-gray-900">Detail Calon Relawan & Berkas</span>
              </ModalHeader>
              <ModalBody className="space-y-4">
                {loadingDetail && (
                  <p className="text-[11px] text-amber-700 font-medium">
                    Memperbarui detail terbaru dari database...
                  </p>
                )}
                <div className="space-y-4 text-sm">
                    <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100 space-y-2">
                      <p className="font-extrabold text-base text-gray-900">
                        {selectedReg.volunteer?.name || 'Relawan'}
                      </p>
                      <div className="space-y-1 text-xs text-gray-600">
                        <p className="flex items-center gap-2">
                          <Mail size={14} className="text-amber-600" />
                          <span>{selectedReg.volunteer?.email || '-'}</span>
                        </p>
                        <p className="flex items-center gap-2">
                          <Phone size={14} className="text-amber-600" />
                          <span>{selectedReg.volunteer?.phone || '-'}</span>
                        </p>
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                        Keahlian & Minat Relawan:
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedReg.volunteer?.skills?.length > 0 ? (
                          selectedReg.volunteer.skills.map((skill) => (
                            <span
                              key={skill}
                              className="text-xs bg-amber-100 text-amber-950 font-bold px-2.5 py-1 rounded-lg border border-amber-200"
                            >
                              {skill}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-gray-400">
                            Tidak ada keahlian terdaftar
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-gray-100 space-y-2 text-xs">
                      <p>
                        <strong>Program Kerja:</strong> {selectedReg.event?.title || '-'}
                      </p>
                      <p>
                        <strong>Pilihan Divisi:</strong> {selectedReg.division || 'Umum'}
                      </p>
                      <p>
                        <strong>Tanggal Pengajuan:</strong> {formatDateTime(selectedReg.appliedAt)}
                      </p>
                      <div>
                        <strong>Motivasi / Berkas Pendaftar:</strong>
                        <p className="mt-1 p-3 bg-gray-50 rounded-xl text-gray-700 italic">
                          {selectedReg.motivation
                            ? `"${selectedReg.motivation}"`
                            : 'Tidak ada keterangan motivasi.'}
                        </p>
                      </div>
                      {(selectedReg.adminNotes || selectedReg.adminReviewedAt) && (
                        <div className="p-3 bg-amber-50/70 border border-amber-100 rounded-xl space-y-1">
                          <p className="font-bold text-amber-900">Catatan Verifikasi Administrasi:</p>
                          <p className="text-gray-700">
                            {selectedReg.adminNotes || 'Tidak ada catatan tambahan.'}
                          </p>
                          {selectedReg.adminReviewedAt && (
                            <p className="text-[11px] text-gray-500">
                              Diverifikasi pada: {formatDateTime(selectedReg.adminReviewedAt)}
                            </p>
                          )}
                        </div>
                      )}
                      <div className="flex items-center gap-2 pt-1">
                        <strong>Status Seleksi Saat Ini:</strong>
                        <StatusBadge status={selectedReg.statusLabel} />
                      </div>
                    </div>
                  </div>
              </ModalBody>
              <ModalFooter className="flex flex-wrap justify-end gap-2 bg-gray-50/70 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => setSelectedReg(null)}
                  className="btn-secondary text-xs px-4 py-2"
                >
                  Tutup
                </button>
                {isAdminEditable(selectedReg) && (
                  <>
                    {selectedReg.status !== 'PENDING' && (
                      <button
                        type="button"
                        className="btn-secondary text-xs px-4 py-2"
                        onClick={() => {
                          const r = selectedReg;
                          setSelectedReg(null);
                          triggerDecision(r, 'PENDING');
                        }}
                      >
                        Menunggu
                      </button>
                    )}
                    {selectedReg.status !== 'ADMINISTRATIVE_FAILED' && (
                      <button
                        type="button"
                        className="btn-danger text-xs px-4 py-2 font-bold"
                        onClick={() => {
                          const r = selectedReg;
                          setSelectedReg(null);
                          triggerDecision(r, 'ADMINISTRATIVE_FAILED');
                        }}
                      >
                        Tidak Lolos
                      </button>
                    )}
                    {selectedReg.status !== 'ADMINISTRATIVE_PASSED' && (
                      <button
                        type="button"
                        className="btn-primary text-xs px-4 py-2 font-bold"
                        onClick={() => {
                          const r = selectedReg;
                          setSelectedReg(null);
                          triggerDecision(r, 'ADMINISTRATIVE_PASSED');
                        }}
                      >
                        Lolos Administrasi
                      </button>
                    )}
                  </>
                )}
              </ModalFooter>
            </Modal>
          )}

          {/* Confirmation Dialog */}
          <ConfirmationDialog
            show={Boolean(confirmAction)}
            onClose={() => !submitting && setConfirmAction(null)}
            onConfirm={handleConfirmDecision}
            title={confirmAction?.title}
            message={confirmAction?.message}
            confirmLabel={submitting ? 'Menyimpan...' : 'Ya, Lanjutkan'}
            dangerous={confirmAction?.dangerous}
            disabled={submitting}
          />
        </>
      )}
    </div>
  );
}
