// pages/coordinator/AdminJadwalWawancara.jsx
import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Modal, ModalHeader, ModalBody, ModalFooter } from 'flowbite-react';
import {
  Calendar, Clock, MapPin, Video, CheckCircle2, AlertCircle,
  Plus, Edit, X, Award, Trash2, UserCheck, RotateCcw
} from 'lucide-react';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import SearchBar from '../../components/SearchBar';
import ConfirmationDialog from '../../components/ConfirmationDialog';
import AdminPenilaianWawancara from './AdminPenilaianWawancara';
import { useAuth } from '../../context/AuthContext';
import { validateJadwalWawancara } from '../../utils/validators';
import {
  getCoordinatorInterviewsRequest,
  createCoordinatorInterviewRequest,
  updateCoordinatorInterviewRequest,
  updateCoordinatorInterviewStatusRequest,
  deleteCoordinatorInterviewRequest,
} from '../../utils/api';

const VALID_TABS = ['jadwal', 'penilaian'];
const FINAL_STATUSES = ['ACCEPTED', 'REJECTED'];

const INTERVIEW_STATUS_OPTIONS = [
  { value: 'SCHEDULED', label: 'Terjadwal' },
  { value: 'COMPLETED', label: 'Selesai' },
  { value: 'CANCELLED', label: 'Dibatalkan' },
];

export default function AdminJadwalWawancara() {
  const { currentUser, logout } = useAuth();

  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const activeTab = VALID_TABS.includes(rawTab) ? rawTab : 'jadwal';

  const [items, setItems] = useState([]);
  const [unscheduledCandidates, setUnscheduledCandidates] = useState([]);
  const [events, setEvents] = useState([]);
  const [interviewers, setInterviewers] = useState([]);
  const [counts, setCounts] = useState({
    eligible: 0,
    unscheduled: 0,
    scheduled: 0,
    completed: 0,
    cancelled: 0,
    pendingAssessment: 0,
    assessed: 0,
  });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [search, setSearch] = useState('');
  const [filterEventId, setFilterEventId] = useState('Semua');
  const [filterStatusWawancara, setFilterStatusWawancara] = useState('Semua');
  const [filterTanggal, setFilterTanggal] = useState('');

  // Form Modal State
  const [scheduleModal, setScheduleModal] = useState({
    isOpen: false,
    scheduleId: null,
    regId: '',
    isReschedule: false,
    tanggal: '',
    waktuMulai: '13:00',
    waktuSelesai: '13:30',
    metode: 'Tatap Muka',
    lokasi: 'Ruang Rapat UK-PSM Gedung PKM Lantai 2',
    tautanRapat: '',
    pewawancara: '',
    status: 'SCHEDULED',
    catatan: '',
    hasAssessment: false,
  });

  const [formErrors, setFormErrors] = useState({});
  const [modalError, setModalError] = useState('');
  const [notification, setNotification] = useState(null);

  // Status Update Modal
  const [statusModal, setStatusModal] = useState({
    isOpen: false,
    reg: null,
    status: 'COMPLETED',
    catatan: '',
  });

  // Delete Confirmation State
  const [deletingReg, setDeletingReg] = useState(null);

  function handleTabChange(tab) {
    if (tab === 'jadwal') {
      setSearchParams({}, { replace: true });
    } else {
      setSearchParams({ tab }, { replace: true });
    }
  }

  const fetchInterviews = useCallback(async () => {
    setLoading(true);
    const res = await getCoordinatorInterviewsRequest({
      search,
      eventId: filterEventId,
      status: filterStatusWawancara,
      date: filterTanggal,
    });

    if (res.status === 401 || res.status === 403) {
      setLoading(false);
      logout();
      return;
    }

    if (res.ok && res.data) {
      setItems(Array.isArray(res.data.items) ? res.data.items : []);
      setUnscheduledCandidates(
        Array.isArray(res.data.unscheduledCandidates) ? res.data.unscheduledCandidates : []
      );
      setEvents(Array.isArray(res.data.events) ? res.data.events : []);
      setInterviewers(Array.isArray(res.data.interviewers) ? res.data.interviewers : []);
      if (res.data.counts) setCounts(res.data.counts);
    } else {
      setItems([]);
      setNotification({
        type: 'error',
        message: res.message || 'Gagal memuat jadwal wawancara dari database.',
      });
    }
    setLoading(false);
  }, [search, filterEventId, filterStatusWawancara, filterTanggal, logout]);

  const refreshCounts = useCallback(async () => {
    const res = await getCoordinatorInterviewsRequest();
    if (res.status === 401 || res.status === 403) {
      logout();
      return;
    }
    if (res.ok && res.data?.counts) {
      setCounts(res.data.counts);
    }
  }, [logout]);

  useEffect(() => {
    if (activeTab === 'jadwal') {
      fetchInterviews();
    } else {
      refreshCounts();
    }
  }, [activeTab, fetchInterviews, refreshCounts]);

  function getTodayWibDate() {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
  }

  function openCreateModal(reg = null) {
    setFormErrors({});
    setModalError('');
    const defaultInterviewer = currentUser?.nama || interviewers[0]?.name || 'Koordinator UK-PSM';
    const todayStr = getTodayWibDate();

    if (reg) {
      const sch = reg.interviewSchedule;
      setScheduleModal({
        isOpen: true,
        scheduleId: sch?.id || null,
        regId: String(reg.id),
        isReschedule: Boolean(sch),
        tanggal: sch?.date || todayStr,
        waktuMulai: sch?.startTime || '13:00',
        waktuSelesai: sch?.endTime || '13:30',
        metode: sch?.method || 'Tatap Muka',
        lokasi: sch?.location || 'Ruang Rapat UK-PSM Gedung PKM Lantai 2',
        tautanRapat: sch?.meetingLink || '',
        pewawancara: sch?.interviewerName || defaultInterviewer,
        status: sch?.status || 'SCHEDULED',
        catatan:
          sch?.notes ||
          'Harap hadir 10 menit sebelum sesi dimulai dan berpakaian rapi berkerah.',
        hasAssessment: Boolean(sch?.hasAssessment),
      });
    } else {
      const firstCandidate = unscheduledCandidates[0];
      setScheduleModal({
        isOpen: true,
        scheduleId: null,
        regId: firstCandidate ? String(firstCandidate.id) : '',
        isReschedule: false,
        tanggal: todayStr,
        waktuMulai: '13:00',
        waktuSelesai: '13:30',
        metode: 'Tatap Muka',
        lokasi: 'Ruang Rapat UK-PSM Gedung PKM Lantai 2',
        tautanRapat: '',
        pewawancara: defaultInterviewer,
        status: 'SCHEDULED',
        catatan: 'Harap hadir 10 menit sebelum sesi dimulai dan berpakaian rapi berkerah.',
        hasAssessment: false,
      });
    }
  }

  async function handleSaveSchedule() {
    if (!scheduleModal.regId) {
      setFormErrors({ regId: 'Pilih kandidat yang akan dijadwalkan wawancara.' });
      return;
    }

    const errors = validateJadwalWawancara(scheduleModal);
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setSubmitting(true);
    setModalError('');

    const payload = {
      registrationId: Number(scheduleModal.regId),
      date: scheduleModal.tanggal,
      startTime: scheduleModal.waktuMulai,
      endTime: scheduleModal.waktuSelesai,
      method: scheduleModal.metode,
      location: scheduleModal.metode === 'Tatap Muka' ? scheduleModal.lokasi : '',
      meetingLink: scheduleModal.metode === 'Daring' ? scheduleModal.tautanRapat : '',
      interviewerName: scheduleModal.pewawancara.trim(),
      notes: scheduleModal.catatan,
      status: scheduleModal.status,
    };

    const res = scheduleModal.isReschedule
      ? await updateCoordinatorInterviewRequest(scheduleModal.scheduleId, payload)
      : await createCoordinatorInterviewRequest(payload);

    if (res.status === 401 || res.status === 403) {
      setSubmitting(false);
      logout();
      return;
    }

    setSubmitting(false);

    if (res.ok) {
      const candidateName = res.data?.volunteer?.name || 'kandidat';
      setNotification({
        type: 'success',
        message: `Jadwal wawancara untuk ${candidateName} berhasil ${
          scheduleModal.isReschedule ? 'diperbarui' : 'disimpan'
        } ke database.`,
      });
      setScheduleModal({ ...scheduleModal, isOpen: false });
      await fetchInterviews();
    } else {
      setModalError(res.message || 'Gagal menyimpan jadwal wawancara.');
    }
  }

  function openStatusModal(reg, targetStatus = 'COMPLETED') {
    setStatusModal({
      isOpen: true,
      reg,
      status: targetStatus,
      catatan: reg.interviewSchedule?.notes || '',
    });
  }

  async function handleUpdateStatus() {
    if (!statusModal.reg?.interviewSchedule?.id) return;
    setSubmitting(true);

    const res = await updateCoordinatorInterviewStatusRequest(
      statusModal.reg.interviewSchedule.id,
      {
        status: statusModal.status,
        notes: statusModal.catatan,
      }
    );

    if (res.status === 401 || res.status === 403) {
      setSubmitting(false);
      logout();
      return;
    }

    setSubmitting(false);

    if (res.ok) {
      const candidateName = statusModal.reg.volunteer?.name || 'kandidat';
      const label =
        INTERVIEW_STATUS_OPTIONS.find((o) => o.value === statusModal.status)?.label ||
        statusModal.status;
      setNotification({
        type: 'success',
        message: `Status wawancara ${candidateName} diperbarui menjadi "${label}".`,
      });
      setStatusModal({ isOpen: false, reg: null, status: 'COMPLETED', catatan: '' });
      await fetchInterviews();
    } else {
      setNotification({
        type: 'error',
        message: res.message || 'Gagal memperbarui status wawancara.',
      });
      setStatusModal({ isOpen: false, reg: null, status: 'COMPLETED', catatan: '' });
    }
  }

  async function handleDeleteConfirm() {
    if (!deletingReg?.interviewSchedule?.id) return;
    setSubmitting(true);

    const res = await deleteCoordinatorInterviewRequest(deletingReg.interviewSchedule.id);
    if (res.status === 401 || res.status === 403) {
      setSubmitting(false);
      logout();
      return;
    }

    setSubmitting(false);
    const deletedName = deletingReg.volunteer?.name || 'kandidat';
    setDeletingReg(null);

    if (res.ok) {
      setNotification({
        type: 'success',
        message: `Jadwal wawancara untuk ${deletedName} berhasil dihapus dari database.`,
      });
      await fetchInterviews();
    } else {
      setNotification({
        type: 'error',
        message: res.message || 'Gagal menghapus jadwal wawancara.',
      });
    }
  }

  function getScheduleStatusLabel(reg) {
    const sch = reg.interviewSchedule;
    if (!sch) return 'Menunggu Wawancara';
    if (sch.status === 'CANCELLED') return 'Wawancara Dibatalkan';
    if (sch.status === 'COMPLETED' || sch.hasAssessment) return 'Wawancara Selesai';
    return 'Wawancara Dijadwalkan';
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-100 text-amber-900 rounded-full text-xs font-bold mb-2">
            <Calendar size={14} />
            <span>Tahap 2 & 3: Jadwal & Penilaian Wawancara UK-PSM</span>
          </div>
          <h1 className="page-title">Jadwal & Penilaian Wawancara</h1>
          <p className="text-sm text-gray-500 mt-1">
            Kelola jadwal wawancara kandidat lolos administrasi, atur waktu dan pewawancara, perbarui status pelaksanaan, serta isi penilaian penguji.
          </p>
        </div>

        {activeTab === 'jadwal' && (
          <div>
            <button
              type="button"
              onClick={() => openCreateModal()}
              className="btn-primary flex items-center gap-2 text-xs font-bold py-2.5 shadow-sm"
            >
              <Plus size={16} />
              <span>Jadwalkan Wawancara Baru</span>
            </button>
          </div>
        )}
      </div>

      {/* Tabs Navigasi Wawancara */}
      <div className="flex flex-wrap gap-2 p-1.5 bg-white border border-gray-200 rounded-2xl shadow-sm w-fit">
        <button
          type="button"
          onClick={() => handleTabChange('jadwal')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'jadwal'
              ? 'bg-amber-400 text-gray-950 shadow-sm'
              : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          <Calendar size={15} />
          <span>Jadwal Wawancara</span>
          {counts.unscheduled > 0 && (
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                activeTab === 'jadwal'
                  ? 'bg-gray-950 text-amber-400'
                  : 'bg-amber-100 text-amber-900'
              }`}
            >
              {counts.unscheduled}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('penilaian')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'penilaian'
              ? 'bg-amber-400 text-gray-950 shadow-sm'
              : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          <Award size={15} />
          <span>Penilaian Wawancara</span>
          {counts.pendingAssessment > 0 && (
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                activeTab === 'penilaian'
                  ? 'bg-gray-950 text-amber-400'
                  : 'bg-amber-100 text-amber-900'
              }`}
            >
              {counts.pendingAssessment}
            </span>
          )}
        </button>
      </div>

      {activeTab === 'penilaian' && (
        <AdminPenilaianWawancara embedded onUpdated={refreshCounts} />
      )}

      {activeTab === 'jadwal' && (
        <>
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
                onClick={() => setNotification(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {/* Warning Box jika ada kandidat belum dijadwalkan */}
          {unscheduledCandidates.length > 0 && (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-amber-900">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-amber-200 text-amber-950 rounded-xl">
                  <Clock size={18} />
                </div>
                <div>
                  <p className="text-sm font-bold">
                    Ada {unscheduledCandidates.length} kandidat lolos administrasi yang belum dijadwalkan wawancara.
                  </p>
                  <p className="text-xs text-amber-800 mt-0.5">
                    Segera tentukan waktu, pewawancara, dan metode wawancara agar pendaftar dapat mempersiapkan diri.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => openCreateModal(unscheduledCandidates[0])}
                className="btn-primary text-xs font-bold whitespace-nowrap self-start sm:self-auto"
              >
                Jadwalkan Sekarang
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
                  placeholder="Cari nama relawan, divisi, pewawancara..."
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
                  value={filterStatusWawancara}
                  onChange={(e) => setFilterStatusWawancara(e.target.value)}
                  className="w-full form-input py-2.5 text-xs font-semibold"
                >
                  <option value="Semua">Semua Status Wawancara</option>
                  <option value="BELUM_DIJADWALKAN">Belum Dijadwalkan</option>
                  <option value="SCHEDULED">Terjadwal</option>
                  <option value="COMPLETED">Wawancara Selesai</option>
                  <option value="CANCELLED">Dibatalkan</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <input
                  type="date"
                  value={filterTanggal}
                  onChange={(e) => setFilterTanggal(e.target.value)}
                  className="w-full form-input py-2.5 text-xs font-semibold"
                  title="Filter Tanggal Wawancara"
                />
              </div>
            </div>

            {(search ||
              filterEventId !== 'Semua' ||
              filterStatusWawancara !== 'Semua' ||
              filterTanggal) && (
              <div className="flex justify-end pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setFilterEventId('Semua');
                    setFilterStatusWawancara('Semua');
                    setFilterTanggal('');
                  }}
                  className="inline-flex items-center gap-1 text-xs text-rose-600 hover:text-rose-700 font-bold"
                >
                  <RotateCcw size={13} />
                  <span>Reset Filter</span>
                </button>
              </div>
            )}
          </div>

          {/* Tabel Data Jadwal Wawancara */}
          <div className="card p-0 overflow-hidden">
            {loading ? (
              <div className="p-10 text-center text-sm text-gray-500 font-medium">
                Memuat data jadwal wawancara dari database...
              </div>
            ) : items.length === 0 ? (
              <div className="p-8">
                <EmptyState
                  icon={Calendar}
                  title="Tidak ada data wawancara"
                  description="Belum ada kandidat lolos administrasi di database atau tidak sesuai dengan filter saat ini."
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-gray-700">
                  <thead className="bg-gray-50/80 text-xs font-bold uppercase tracking-wider text-gray-600 border-b border-gray-100">
                    <tr>
                      <th className="px-5 py-4">Kandidat & Divisi</th>
                      <th className="px-5 py-4">Program Kerja</th>
                      <th className="px-5 py-4">Jadwal & Pewawancara</th>
                      <th className="px-5 py-4">Metode & Lokasi / Link</th>
                      <th className="px-5 py-4">Status Wawancara</th>
                      <th className="px-5 py-4 text-center">Aksi Pengelolaan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {items.map((reg) => {
                      const applicant = reg.volunteer;
                      const event = reg.event;
                      const sch = reg.interviewSchedule;
                      const isFinalized = FINAL_STATUSES.includes(reg.status);

                      return (
                        <tr key={reg.id} className="hover:bg-amber-50/20 transition-colors">
                          {/* Kandidat */}
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-xl bg-amber-400 text-gray-950 font-black flex items-center justify-center text-sm shadow-sm shrink-0">
                                {applicant?.name?.charAt(0)?.toUpperCase() || 'K'}
                              </div>
                              <div>
                                <p className="font-bold text-gray-900">
                                  {applicant?.name || 'Relawan'}
                                </p>
                                <span className="inline-block mt-0.5 px-2 py-0.5 bg-gray-100 text-gray-700 rounded text-xs font-medium">
                                  Divisi: {reg.division || 'Umum'}
                                </span>
                              </div>
                            </div>
                          </td>

                          {/* Event */}
                          <td className="px-5 py-4">
                            <p className="font-semibold text-gray-900 line-clamp-1">
                              {event?.title || '-'}
                            </p>
                            <p className="text-xs text-gray-500 mt-0.5">
                              {applicant?.phone || applicant?.email || '-'}
                            </p>
                          </td>

                          {/* Jadwal & Pewawancara */}
                          <td className="px-5 py-4 whitespace-nowrap">
                            {sch ? (
                              <div className="space-y-0.5">
                                <p className="font-bold text-gray-900">{sch.date}</p>
                                <p className="text-xs text-amber-700 font-semibold flex items-center gap-1">
                                  <Clock size={12} />
                                  <span>
                                    {sch.startTime}
                                    {sch.endTime ? ` - ${sch.endTime}` : ''} WIB
                                  </span>
                                </p>
                                <p className="text-[11px] text-gray-600 flex items-center gap-1">
                                  <UserCheck size={12} className="text-gray-400" />
                                  <span>{sch.interviewerName || 'Belum ditentukan'}</span>
                                </p>
                              </div>
                            ) : (
                              <span className="text-xs text-rose-600 font-semibold bg-rose-50 px-2.5 py-1 rounded-md">
                                Belum Ada Jadwal
                              </span>
                            )}
                          </td>

                          {/* Metode */}
                          <td className="px-5 py-4">
                            {sch ? (
                              <div>
                                <div className="flex items-center gap-1.5">
                                  {sch.method === 'Tatap Muka' ? (
                                    <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-900 bg-amber-100 px-2 py-0.5 rounded">
                                      <MapPin size={12} /> Tatap Muka
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 text-xs font-bold text-blue-900 bg-blue-100 px-2 py-0.5 rounded">
                                      <Video size={12} /> Daring
                                    </span>
                                  )}
                                </div>
                                <p
                                  className="text-xs text-gray-600 mt-1 truncate max-w-xs"
                                  title={sch.method === 'Tatap Muka' ? sch.location : sch.meetingLink}
                                >
                                  {sch.method === 'Tatap Muka' ? (
                                    sch.location || '-'
                                  ) : (
                                    <a
                                      href={sch.meetingLink}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="text-blue-600 hover:underline"
                                    >
                                      {sch.meetingLink}
                                    </a>
                                  )}
                                </p>
                              </div>
                            ) : (
                              <span className="text-xs text-gray-400">-</span>
                            )}
                          </td>

                          {/* Status */}
                          <td className="px-5 py-4 whitespace-nowrap">
                            <StatusBadge status={getScheduleStatusLabel(reg)} />
                          </td>

                          {/* Action buttons */}
                          <td className="px-5 py-4 text-center whitespace-nowrap">
                            <div className="flex items-center justify-center gap-1.5">
                              {sch ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => openCreateModal(reg)}
                                    className="px-2.5 py-1.5 text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg transition-colors text-xs font-bold inline-flex items-center gap-1"
                                    title="Ubah Jadwal & Pewawancara"
                                  >
                                    <Edit size={14} />
                                    <span>Ubah</span>
                                  </button>

                                  {sch.status !== 'COMPLETED' ? (
                                    <button
                                      type="button"
                                      onClick={() => openStatusModal(reg, 'COMPLETED')}
                                      className="btn-success text-xs font-bold px-2.5 py-1.5 rounded-lg inline-flex items-center gap-1 shadow-sm"
                                      title="Perbarui Status Wawancara"
                                    >
                                      <CheckCircle2 size={14} />
                                      <span>Selesai</span>
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => openStatusModal(reg, sch.status)}
                                      className="btn-secondary text-xs font-semibold px-2.5 py-1.5 rounded-lg inline-flex items-center gap-1"
                                      title="Ubah Status Wawancara"
                                    >
                                      <Clock size={13} />
                                      <span>Status</span>
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    disabled={isFinalized}
                                    onClick={() => setDeletingReg(reg)}
                                    className={`p-2 rounded-lg border transition-colors ${
                                      isFinalized
                                        ? 'bg-gray-50 border-gray-200 text-gray-300 cursor-not-allowed'
                                        : 'bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100'
                                    }`}
                                    title={
                                      isFinalized
                                        ? 'Tidak dapat dihapus setelah keputusan akhir'
                                        : 'Hapus Jadwal Wawancara'
                                    }
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => openCreateModal(reg)}
                                  className="btn-primary text-xs font-bold px-3 py-1.5 rounded-lg inline-flex items-center gap-1 shadow-sm"
                                >
                                  <Plus size={14} />
                                  <span>Buat Jadwal</span>
                                </button>
                              )}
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

          {/* Modal Form Tambah/Ubah Jadwal Wawancara */}
          <Modal
            show={scheduleModal.isOpen}
            onClose={() => !submitting && setScheduleModal({ ...scheduleModal, isOpen: false })}
            size="lg"
          >
            <ModalHeader className="bg-amber-50/50 border-b border-gray-200">
              <div className="flex items-center gap-2">
                <Calendar size={18} className="text-amber-500" />
                <span className="font-bold text-gray-900">
                  {scheduleModal.isReschedule
                    ? 'Ubah Jadwal & Pewawancara'
                    : 'Penjadwalan Wawancara Kandidat'}
                </span>
              </div>
            </ModalHeader>
            <ModalBody>
              <div className="space-y-4">
                {modalError && (
                  <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-semibold">
                    {modalError}
                  </div>
                )}

                {/* Pilih Kandidat */}
                <div>
                  <label className="form-label text-xs">
                    Pilih Calon Volunteer (Lolos Administrasi) *
                  </label>
                  <select
                    value={scheduleModal.regId}
                    onChange={(e) => setScheduleModal({ ...scheduleModal, regId: e.target.value })}
                    className="w-full form-input text-xs"
                    disabled={scheduleModal.isReschedule}
                  >
                    <option value="">
                      {!scheduleModal.isReschedule && unscheduledCandidates.length === 0
                        ? '-- Semua kandidat lolos administrasi sudah memiliki jadwal --'
                        : '-- Pilih Kandidat --'}
                    </option>
                    {(scheduleModal.isReschedule ? items : unscheduledCandidates).map((r) => (
                      <option key={r.id} value={String(r.id)}>
                        {r.volunteer?.name || 'Relawan'} - Divisi {r.division || 'Umum'} (
                        {r.event?.title || '-'})
                      </option>
                    ))}
                  </select>
                  {formErrors.regId && <p className="form-error">{formErrors.regId}</p>}
                </div>

                {/* Tanggal & Waktu */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="form-label text-xs">Tanggal Wawancara *</label>
                    <input
                      type="date"
                      value={scheduleModal.tanggal}
                      onChange={(e) =>
                        setScheduleModal({ ...scheduleModal, tanggal: e.target.value })
                      }
                      className="w-full form-input text-xs"
                    />
                    {formErrors.tanggal && <p className="form-error">{formErrors.tanggal}</p>}
                  </div>

                  <div>
                    <label className="form-label text-xs">Waktu Mulai *</label>
                    <input
                      type="time"
                      value={scheduleModal.waktuMulai}
                      onChange={(e) =>
                        setScheduleModal({ ...scheduleModal, waktuMulai: e.target.value })
                      }
                      className="w-full form-input text-xs"
                    />
                    {formErrors.waktuMulai && <p className="form-error">{formErrors.waktuMulai}</p>}
                  </div>

                  <div>
                    <label className="form-label text-xs">Waktu Selesai *</label>
                    <input
                      type="time"
                      value={scheduleModal.waktuSelesai}
                      onChange={(e) =>
                        setScheduleModal({ ...scheduleModal, waktuSelesai: e.target.value })
                      }
                      className="w-full form-input text-xs"
                    />
                    {formErrors.waktuSelesai && (
                      <p className="form-error">{formErrors.waktuSelesai}</p>
                    )}
                  </div>
                </div>

                {/* Pewawancara */}
                <div>
                  <label className="form-label text-xs">Nama Pewawancara / Penguji *</label>
                  <input
                    type="text"
                    list="interviewer-options"
                    value={scheduleModal.pewawancara}
                    onChange={(e) =>
                      setScheduleModal({ ...scheduleModal, pewawancara: e.target.value })
                    }
                    placeholder="Contoh: Budi Santoso (Ketua Panitia)"
                    className="w-full form-input text-xs"
                  />
                  <datalist id="interviewer-options">
                    {interviewers.map((u) => (
                      <option key={u.id} value={u.name} />
                    ))}
                  </datalist>
                  {formErrors.pewawancara && (
                    <p className="form-error">{formErrors.pewawancara}</p>
                  )}
                </div>

                {/* Metode */}
                <div>
                  <label className="form-label text-xs">Metode Wawancara *</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setScheduleModal({ ...scheduleModal, metode: 'Tatap Muka' })}
                      className={`p-3 rounded-xl border flex items-center justify-center gap-2 text-xs font-bold transition-all ${
                        scheduleModal.metode === 'Tatap Muka'
                          ? 'border-amber-400 bg-amber-50 text-amber-950 shadow-sm'
                          : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      <MapPin size={16} />
                      <span>Tatap Muka (Luring)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setScheduleModal({ ...scheduleModal, metode: 'Daring' })}
                      className={`p-3 rounded-xl border flex items-center justify-center gap-2 text-xs font-bold transition-all ${
                        scheduleModal.metode === 'Daring'
                          ? 'border-blue-400 bg-blue-50 text-blue-950 shadow-sm'
                          : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      <Video size={16} />
                      <span>Daring (Online Meeting)</span>
                    </button>
                  </div>
                </div>

                {/* Lokasi atau Link Meeting */}
                {scheduleModal.metode === 'Tatap Muka' ? (
                  <div>
                    <label className="form-label text-xs">Lokasi Ruangan Wawancara *</label>
                    <input
                      type="text"
                      value={scheduleModal.lokasi}
                      onChange={(e) =>
                        setScheduleModal({ ...scheduleModal, lokasi: e.target.value })
                      }
                      placeholder="Misal: Ruang Latihan Musik UK-PSM Gedung PKM Lantai 2"
                      className="w-full form-input text-xs"
                    />
                    {formErrors.lokasi && <p className="form-error">{formErrors.lokasi}</p>}
                  </div>
                ) : (
                  <div>
                    <label className="form-label text-xs">
                      Tautan Rapat Daring (Google Meet / Zoom) *
                    </label>
                    <input
                      type="url"
                      value={scheduleModal.tautanRapat}
                      onChange={(e) =>
                        setScheduleModal({ ...scheduleModal, tautanRapat: e.target.value })
                      }
                      placeholder="https://meet.google.com/xxx-yyyy-zzz"
                      className="w-full form-input text-xs"
                    />
                    {formErrors.tautanRapat && (
                      <p className="form-error">{formErrors.tautanRapat}</p>
                    )}
                  </div>
                )}

                {/* Status (ketika edit) */}
                {scheduleModal.isReschedule && (
                  <div>
                    <label className="form-label text-xs">Status Wawancara</label>
                    <select
                      value={scheduleModal.status}
                      onChange={(e) =>
                        setScheduleModal({ ...scheduleModal, status: e.target.value })
                      }
                      className="w-full form-input text-xs"
                    >
                      {INTERVIEW_STATUS_OPTIONS.map((opt) => (
                        <option
                          key={opt.value}
                          value={opt.value}
                          disabled={scheduleModal.hasAssessment && opt.value === 'CANCELLED'}
                        >
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Catatan / Instruksi */}
                <div>
                  <label className="form-label text-xs">Instruksi & Catatan untuk Relawan</label>
                  <textarea
                    rows={3}
                    value={scheduleModal.catatan}
                    onChange={(e) =>
                      setScheduleModal({ ...scheduleModal, catatan: e.target.value })
                    }
                    placeholder="Instruksi berkas bawaan, dress code, atau ketentuan hadir..."
                    className="w-full form-input text-xs"
                  />
                </div>
              </div>
            </ModalBody>
            <ModalFooter className="bg-gray-50/70 border-t border-gray-200">
              <div className="flex items-center justify-end gap-2 w-full">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setScheduleModal({ ...scheduleModal, isOpen: false })}
                  className="btn-secondary text-xs"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSaveSchedule}
                  className="btn-primary text-xs font-bold"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan Jadwal Wawancara'}
                </button>
              </div>
            </ModalFooter>
          </Modal>

          {/* Modal Perbarui Status Wawancara */}
          <Modal
            show={statusModal.isOpen}
            onClose={() =>
              !submitting &&
              setStatusModal({ isOpen: false, reg: null, status: 'COMPLETED', catatan: '' })
            }
            size="md"
          >
            <ModalHeader className="bg-amber-50/50 border-b border-gray-200">
              <div className="flex items-center gap-2">
                <CheckCircle2 size={18} className="text-emerald-600" />
                <span className="font-bold text-gray-900">Perbarui Status Wawancara</span>
              </div>
            </ModalHeader>
            <ModalBody>
              <div className="space-y-4">
                <p className="text-sm text-gray-600">
                  Pilih status pelaksanaan wawancara untuk{' '}
                  <strong className="text-gray-900">
                    {statusModal.reg?.volunteer?.name || 'Relawan'}
                  </strong>
                  :
                </p>
                <div>
                  <label className="form-label text-xs">Status Sesi Wawancara</label>
                  <select
                    value={statusModal.status}
                    onChange={(e) => setStatusModal({ ...statusModal, status: e.target.value })}
                    className="w-full form-input text-xs"
                  >
                    {INTERVIEW_STATUS_OPTIONS.map((opt) => (
                      <option
                        key={opt.value}
                        value={opt.value}
                        disabled={
                          statusModal.reg?.interviewSchedule?.hasAssessment &&
                          opt.value !== 'COMPLETED'
                        }
                      >
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="form-label text-xs">Catatan Pelaksanaan Sesi (Opsional)</label>
                  <textarea
                    rows={2}
                    value={statusModal.catatan}
                    onChange={(e) => setStatusModal({ ...statusModal, catatan: e.target.value })}
                    placeholder="Misal: Kandidat hadir tepat waktu dan antusias menjawab pertanyaan."
                    className="w-full form-input text-xs"
                  />
                </div>
              </div>
            </ModalBody>
            <ModalFooter className="bg-gray-50/70 border-t border-gray-200">
              <div className="flex items-center justify-end gap-2 w-full">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() =>
                    setStatusModal({ isOpen: false, reg: null, status: 'COMPLETED', catatan: '' })
                  }
                  className="btn-secondary text-xs"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleUpdateStatus}
                  className="btn-success text-xs font-bold"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan Status'}
                </button>
              </div>
            </ModalFooter>
          </Modal>

          {/* Dialog Konfirmasi Hapus Jadwal */}
          <ConfirmationDialog
            show={Boolean(deletingReg)}
            onClose={() => !submitting && setDeletingReg(null)}
            onConfirm={handleDeleteConfirm}
            title="Hapus Jadwal Wawancara"
            message={`Apakah Anda yakin ingin menghapus jadwal wawancara milik ${
              deletingReg?.volunteer?.name || 'kandidat'
            }? Jika sudah ada penilaian wawancara pada jadwal ini, data penilaian tersebut juga akan dihapus dan status kandidat kembali ke Lolos Seleksi Administrasi.`}
            confirmLabel={submitting ? 'Menghapus...' : 'Ya, Hapus Jadwal'}
            dangerous
          />
        </>
      )}
    </div>
  );
}
