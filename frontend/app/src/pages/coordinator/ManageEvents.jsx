// pages/coordinator/ManageEvents.jsx
import { useState, useEffect, useCallback } from 'react';
import { Modal, ModalHeader, ModalBody, ModalFooter } from 'flowbite-react';
import {
  CalendarDays, Plus, Edit, Trash2, Eye, CheckCircle2, AlertCircle, MapPin, Users, Calendar, User
} from 'lucide-react';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import SearchBar from '../../components/SearchBar';
import ConfirmationDialog from '../../components/ConfirmationDialog';
import EventFormModal from './EventFormModal';
import { useAuth } from '../../context/AuthContext';
import { formatDate, formatDateTime } from '../../utils/dateHelpers';
import {
  getCoordinatorEventsRequest,
  getCoordinatorEventDetailRequest,
  createCoordinatorEventRequest,
  updateCoordinatorEventRequest,
  updateCoordinatorEventStatusRequest,
  deleteCoordinatorEventRequest,
} from '../../utils/api';

const STATUS_LABELS = {
  DRAFT: 'Draft',
  OPEN: 'Dibuka',
  CLOSED: 'Ditutup',
};

export default function ManageEvents() {
  const { logout } = useAuth();

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);

  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('Semua');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [modalError, setModalError] = useState('');

  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [detailEvent, setDetailEvent] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [deletingEventId, setDeletingEventId] = useState(null);
  const [notification, setNotification] = useState(null);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    const res = await getCoordinatorEventsRequest({
      search,
      status: filterStatus,
    });

    if (res.status === 401 || res.status === 403) {
      logout();
      return;
    }

    if (res.ok && Array.isArray(res.data)) {
      setEvents(res.data);
    } else {
      setEvents([]);
      setNotification({
        type: 'error',
        message: res.message || 'Gagal memuat daftar program kerja dari database.',
      });
    }
    setLoading(false);
  }, [search, filterStatus, logout]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  function handleOpenCreate() {
    setEditingEvent(null);
    setModalError('');
    setModalOpen(true);
  }

  function handleOpenEdit(evt) {
    setEditingEvent(evt);
    setModalError('');
    setModalOpen(true);
  }

  async function handleOpenDetail(eventId) {
    setDetailModalOpen(true);
    setDetailEvent(null);
    setLoadingDetail(true);

    const res = await getCoordinatorEventDetailRequest(eventId);
    if (res.status === 401 || res.status === 403) {
      logout();
      return;
    }

    if (res.ok && res.data) {
      setDetailEvent(res.data);
    } else {
      setDetailModalOpen(false);
      setNotification({
        type: 'error',
        message: res.message || 'Gagal memuat detail program kerja.',
      });
    }
    setLoadingDetail(false);
  }

  async function handleSave(payload) {
    setSubmitting(true);
    setModalError('');

    const res = editingEvent
      ? await updateCoordinatorEventRequest(editingEvent.id, payload)
      : await createCoordinatorEventRequest(payload);

    if (res.status === 401 || res.status === 403) {
      setSubmitting(false);
      logout();
      return;
    }

    setSubmitting(false);

    if (res.ok) {
      setModalOpen(false);
      setNotification({
        type: 'success',
        message: editingEvent
          ? 'Program kerja berhasil diperbarui dan disimpan ke database.'
          : 'Program kerja baru berhasil dibuat dan disimpan ke database.',
      });
      await fetchEvents();
    } else {
      setModalError(res.message || 'Gagal menyimpan program kerja.');
    }
  }

  async function handleDeleteConfirm() {
    if (!deletingEventId) return;
    setSubmitting(true);
    const res = await deleteCoordinatorEventRequest(deletingEventId);

    if (res.status === 401 || res.status === 403) {
      setSubmitting(false);
      logout();
      return;
    }

    setSubmitting(false);
    setDeletingEventId(null);

    if (res.ok) {
      setNotification({
        type: 'success',
        message: 'Program kerja dan pendaftaran terkait berhasil dihapus.',
      });
      await fetchEvents();
    } else {
      setNotification({
        type: 'error',
        message: res.message || 'Gagal menghapus program kerja.',
      });
    }
  }

  async function handleQuickStatusChange(eventId, newStatus) {
    setUpdatingId(eventId);
    const res = await updateCoordinatorEventStatusRequest(eventId, newStatus);

    if (res.status === 401 || res.status === 403) {
      setUpdatingId(null);
      logout();
      return;
    }

    setUpdatingId(null);

    if (res.ok) {
      setNotification({
        type: 'success',
        message: `Status program kerja diubah menjadi ${STATUS_LABELS[newStatus] || newStatus}.`,
      });
      await fetchEvents();
    } else {
      setNotification({
        type: 'error',
        message: res.message || 'Gagal mengubah status program kerja.',
      });
    }
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="page-title">Kelola Program Kerja</h1>
          <p className="text-sm text-gray-500 mt-1">
            Buat, lihat detail, sunting, buka/tutup rekrutmen, dan kelola program kerja UK-PSM.
          </p>
        </div>
        <button
          type="button"
          onClick={handleOpenCreate}
          className="btn-primary inline-flex items-center gap-2 self-start sm:self-auto"
        >
          <Plus size={18} />
          <span>Buat Kegiatan Baru</span>
        </button>
      </div>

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
            className="text-xs text-gray-500 hover:text-gray-800 font-semibold"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Filter and Search */}
      <div className="card space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-8">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Cari nama kegiatan atau lokasi..."
            />
          </div>
          <div className="sm:col-span-4">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full form-input py-2.5"
            >
              <option value="Semua">Semua Status Kegiatan</option>
              <option value="DRAFT">Draft</option>
              <option value="OPEN">Dibuka</option>
              <option value="CLOSED">Ditutup</option>
            </select>
          </div>
        </div>
      </div>

      {/* Events Table */}
      {loading ? (
        <div className="card py-12 text-center text-sm text-gray-500 font-medium">
          Memuat daftar program kerja dari database...
        </div>
      ) : events.length > 0 ? (
        <div className="card p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="table-th">Kegiatan</th>
                  <th className="table-th">Koordinator</th>
                  <th className="table-th">Pelaksanaan</th>
                  <th className="table-th">Pendaftar / Kuota</th>
                  <th className="table-th">Status</th>
                  <th className="table-th text-center">Aksi Cepat</th>
                  <th className="table-th text-right">Kelola</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {events.map((evt) => {
                  const isUpdating = updatingId === evt.id;

                  return (
                    <tr key={evt.id} className="hover:bg-gray-50/70 transition-colors">
                      <td className="table-td font-semibold text-gray-900">
                        <div className="min-w-[180px]">
                          <p className="line-clamp-1">{evt.title}</p>
                          <p className="text-xs text-gray-400 font-normal line-clamp-1">
                            {evt.location || '-'}
                          </p>
                        </div>
                      </td>
                      <td className="table-td text-gray-600 whitespace-nowrap text-xs">
                        {evt.coordinator?.name || 'Koordinator'}
                      </td>
                      <td className="table-td text-gray-500 text-xs whitespace-nowrap">
                        {formatDate(evt.eventDate)}
                      </td>
                      <td className="table-td text-xs whitespace-nowrap">
                        <span className="font-bold text-gray-900">
                          {evt.acceptedRegistrations || 0} diterima
                        </span>
                        <span className="text-gray-400">
                          {' '}
                          / {evt.quota} ({evt.totalRegistrations || 0} total)
                        </span>
                      </td>
                      <td className="table-td whitespace-nowrap">
                        <StatusBadge status={evt.status} />
                      </td>
                      <td className="table-td text-center whitespace-nowrap">
                        <div className="inline-flex rounded-xl border border-gray-200 p-1 bg-white text-[11px] shadow-xs">
                          {evt.status === 'DRAFT' && (
                            <button
                              type="button"
                              onClick={() => handleQuickStatusChange(evt.id, 'OPEN')}
                              disabled={isUpdating}
                              className="px-2.5 py-1 font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors disabled:opacity-50"
                            >
                              Buka Rekrutmen
                            </button>
                          )}
                          {evt.status === 'OPEN' && (
                            <button
                              type="button"
                              onClick={() => handleQuickStatusChange(evt.id, 'CLOSED')}
                              disabled={isUpdating}
                              className="px-2.5 py-1 font-bold text-amber-900 bg-amber-50 hover:bg-amber-100 rounded-lg transition-colors disabled:opacity-50"
                            >
                              Tutup Rekrutmen
                            </button>
                          )}
                          {evt.status === 'CLOSED' && (
                            <button
                              type="button"
                              onClick={() => handleQuickStatusChange(evt.id, 'OPEN')}
                              disabled={isUpdating}
                              className="px-2.5 py-1 font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors disabled:opacity-50"
                            >
                              Buka Lagi
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="table-td text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenDetail(evt.id)}
                            className="p-2 text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors"
                            title="Lihat Detail"
                          >
                            <Eye size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(evt)}
                            className="p-2 text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg transition-colors"
                            title="Edit Data"
                          >
                            <Edit size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingEventId(evt.id)}
                            className="p-2 text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors"
                            title="Hapus Kegiatan"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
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
            icon={CalendarDays}
            title="Tidak Ada Program Kerja Ditemukan"
            description={
              search || filterStatus !== 'Semua'
                ? 'Tidak ada program kerja yang cocok dengan pencarian atau filter status Anda.'
                : 'Belum ada program kerja tersimpan di database. Buat program kerja pertama Anda.'
            }
            action={
              <button type="button" onClick={handleOpenCreate} className="btn-primary text-xs">
                Buat Kegiatan Baru
              </button>
            }
          />
        </div>
      )}

      {/* Modal Form Edit / Create */}
      <EventFormModal
        show={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
        initialData={editingEvent}
        submitting={submitting}
        serverError={modalError}
      />

      {/* Modal Detail Program Kerja */}
      <Modal show={detailModalOpen} onClose={() => setDetailModalOpen(false)} size="xl">
        <ModalHeader className="bg-amber-50/50 border-b border-gray-200">
          <span className="font-bold text-gray-900">Detail Program Kerja</span>
        </ModalHeader>
        <ModalBody>
          {loadingDetail ? (
            <div className="py-10 text-center text-sm text-gray-500">
              Memuat detail program kerja...
            </div>
          ) : detailEvent ? (
            <div className="space-y-4 text-sm">
              <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-gray-100">
                <div>
                  <h3 className="text-lg font-extrabold text-gray-900">{detailEvent.title}</h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    ID Program Kerja: #{detailEvent.id}
                  </p>
                </div>
                <StatusBadge status={detailEvent.status} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-gray-50 flex items-center gap-2.5">
                  <Calendar size={16} className="text-amber-600 shrink-0" />
                  <div>
                    <p className="text-gray-500">Tanggal Pelaksanaan</p>
                    <p className="font-bold text-gray-900">
                      {formatDateTime(detailEvent.eventDate)}
                    </p>
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-gray-50 flex items-center gap-2.5">
                  <MapPin size={16} className="text-amber-600 shrink-0" />
                  <div>
                    <p className="text-gray-500">Lokasi</p>
                    <p className="font-bold text-gray-900">{detailEvent.location || '-'}</p>
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-gray-50 flex items-center gap-2.5">
                  <Users size={16} className="text-amber-600 shrink-0" />
                  <div>
                    <p className="text-gray-500">Kuota & Pendaftar</p>
                    <p className="font-bold text-gray-900">
                      {detailEvent.acceptedRegistrations || 0} diterima / {detailEvent.quota} kuota (
                      {detailEvent.totalRegistrations || 0} pendaftar)
                    </p>
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-gray-50 flex items-center gap-2.5">
                  <User size={16} className="text-amber-600 shrink-0" />
                  <div>
                    <p className="text-gray-500">Koordinator Penanggung Jawab</p>
                    <p className="font-bold text-gray-900">
                      {detailEvent.coordinator?.name || '-'}
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <p className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                  Deskripsi Kegiatan
                </p>
                <p className="text-gray-700 leading-relaxed whitespace-pre-line bg-gray-50 p-3.5 rounded-xl">
                  {detailEvent.description}
                </p>
              </div>
            </div>
          ) : null}
        </ModalBody>
        <ModalFooter className="flex justify-end bg-gray-50/70 border-t border-gray-200">
          <button
            type="button"
            onClick={() => setDetailModalOpen(false)}
            className="btn-secondary text-xs py-2 px-4"
          >
            Tutup
          </button>
        </ModalFooter>
      </Modal>

      {/* Dialog Konfirmasi Hapus */}
      <ConfirmationDialog
        show={Boolean(deletingEventId)}
        onClose={() => setDeletingEventId(null)}
        onConfirm={handleDeleteConfirm}
        title="Hapus Program Kerja"
        message="Menghapus program kerja ini juga akan menghapus seluruh data pendaftaran relawan yang terkait demi konsistensi data. Apakah Anda yakin ingin melanjutkan?"
        confirmLabel={submitting ? 'Menghapus...' : 'Ya, Hapus Kegiatan'}
        dangerous={true}
      />
    </div>
  );
}
