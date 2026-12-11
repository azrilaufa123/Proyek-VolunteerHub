// pages/coordinator/AdminPengumumanHasil.jsx
import { useState, useEffect, useCallback } from 'react';
import { Modal, ModalHeader, ModalBody, ModalFooter } from 'flowbite-react';
import {
  Megaphone, CheckCircle2, AlertCircle, Check, X,
  Globe, Lock, Star, Award, RotateCcw
} from 'lucide-react';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import SearchBar from '../../components/SearchBar';
import { useAuth } from '../../context/AuthContext';
import { formatDate } from '../../utils/dateHelpers';
import {
  getCoordinatorAnnouncementsRequest,
  saveRegistrationFinalDecisionRequest,
  publishCoordinatorAnnouncementsRequest,
} from '../../utils/api';

export default function AdminPengumumanHasil({ embedded = false, onUpdated }) {
  const { logout } = useAuth();

  const [items, setItems] = useState([]);
  const [events, setEvents] = useState([]);
  const [counts, setCounts] = useState({
    totalEvaluated: 0,
    pendingDecision: 0,
    decided: 0,
    published: 0,
    pendingPublish: 0,
  });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [search, setSearch] = useState('');
  const [filterEventId, setFilterEventId] = useState('Semua');
  const [filterPublikasi, setFilterPublikasi] = useState('Semua');

  // Modal Penetapan Keputusan Akhir
  const [decisionModal, setDecisionModal] = useState({
    isOpen: false,
    reg: null,
    decision: 'ACCEPTED',
    catatan: '',
  });

  // Modal Publikasi Pengumuman Masal / Satuan
  const [publishModal, setPublishModal] = useState({
    isOpen: false,
    eventId: null,
    regIds: null,
    targetName: '',
  });

  const [notification, setNotification] = useState(null);

  const fetchAnnouncements = useCallback(async () => {
    setLoading(true);
    const res = await getCoordinatorAnnouncementsRequest({
      search,
      eventId: filterEventId,
      published: filterPublikasi,
    });

    if (res.status === 401 || res.status === 403) {
      setLoading(false);
      logout();
      return;
    }

    if (res.ok && res.data) {
      setItems(Array.isArray(res.data.items) ? res.data.items : []);
      setEvents(Array.isArray(res.data.events) ? res.data.events : []);
      if (res.data.counts) {
        setCounts(res.data.counts);
      }
    } else {
      setItems([]);
      setNotification({
        type: 'error',
        message: res.message || 'Gagal memuat data pengumuman hasil seleksi dari database.',
      });
    }
    setLoading(false);
  }, [search, filterEventId, filterPublikasi, logout]);

  useEffect(() => {
    fetchAnnouncements();
  }, [fetchAnnouncements]);

  function openDecisionModal(reg, decision) {
    const existingNote = reg.finalNotes || '';
    const defaultNote =
      decision === 'ACCEPTED'
        ? `Selamat! Anda dinyatakan lolos sebagai volunteer panitia divisi ${reg.division || 'Acara'} kepanitiaan UK-PSM. Rapat perdana dan pengarahan teknis akan disampaikan panitia.`
        : 'Terima kasih atas antusiasme dan partisipasi Anda dalam seluruh rangkaian seleksi volunteer UK-PSM. Tetap semangat berkarya di kesempatan berikutnya!';

    setDecisionModal({
      isOpen: true,
      reg,
      decision,
      catatan: reg.status === decision && existingNote ? existingNote : defaultNote,
    });
  }

  async function handleSaveDecision() {
    if (!decisionModal.reg) return;
    setSubmitting(true);

    const res = await saveRegistrationFinalDecisionRequest(decisionModal.reg.id, {
      decision: decisionModal.decision,
      finalNotes: decisionModal.catatan,
    });

    if (res.status === 401 || res.status === 403) {
      setSubmitting(false);
      logout();
      return;
    }

    setSubmitting(false);

    if (res.ok) {
      const candidateName = decisionModal.reg.volunteer?.name || 'kandidat';
      const label =
        decisionModal.decision === 'ACCEPTED'
          ? 'Lolos Seleksi Akhir'
          : 'Tidak Lolos Seleksi Akhir';
      setNotification({
        type: 'success',
        message: `Keputusan akhir untuk ${candidateName} (${label}) berhasil disimpan ke database.`,
      });
      setDecisionModal({ isOpen: false, reg: null, decision: 'ACCEPTED', catatan: '' });
      await fetchAnnouncements();
      if (typeof onUpdated === 'function') onUpdated();
    } else {
      setNotification({
        type: 'error',
        message: res.message || 'Gagal menyimpan keputusan akhir.',
      });
    }
  }

  async function handlePublish() {
    if (!publishModal.eventId && (!publishModal.regIds || publishModal.regIds.length === 0)) {
      return;
    }

    setSubmitting(true);
    const payload = publishModal.regIds
      ? { registrationIds: publishModal.regIds, published: true }
      : { eventId: Number(publishModal.eventId), published: true };

    const res = await publishCoordinatorAnnouncementsRequest(payload);

    if (res.status === 401 || res.status === 403) {
      setSubmitting(false);
      logout();
      return;
    }

    setSubmitting(false);
    setPublishModal({ isOpen: false, eventId: null, regIds: null, targetName: '' });

    if (res.ok) {
      setNotification({
        type: 'success',
        message: `Pengumuman hasil seleksi untuk ${publishModal.targetName} resmi DIPUBLIKASIKAN dan tersimpan di database.`,
      });
      await fetchAnnouncements();
      if (typeof onUpdated === 'function') onUpdated();
    } else {
      setNotification({
        type: 'error',
        message: res.message || 'Gagal memublikasikan pengumuman.',
      });
    }
  }

  async function handleUnpublish(reg) {
    setSubmitting(true);
    const res = await publishCoordinatorAnnouncementsRequest({
      registrationIds: [reg.id],
      published: false,
    });

    if (res.status === 401 || res.status === 403) {
      setSubmitting(false);
      logout();
      return;
    }

    setSubmitting(false);

    if (res.ok) {
      setNotification({
        type: 'success',
        message: `Publikasi pengumuman untuk ${reg.volunteer?.name || 'kandidat'} berhasil dibatalkan sementara.`,
      });
      await fetchAnnouncements();
      if (typeof onUpdated === 'function') onUpdated();
    } else {
      setNotification({
        type: 'error',
        message: res.message || 'Gagal membatalkan publikasi pengumuman.',
      });
    }
  }

  const selectedEventObj = events.find((e) => String(e.id) === String(filterEventId));

  return (
    <div className={embedded ? 'space-y-6' : 'space-y-6 max-w-7xl mx-auto'}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-100 text-amber-900 rounded-full text-xs font-bold mb-2">
            <Megaphone size={14} />
            <span>Tahap 4 & 5: Penetapan Keputusan & Publikasi Pengumuman</span>
          </div>
          {embedded ? (
            <h2 className="text-lg font-extrabold text-gray-900">Pengumuman Hasil Seleksi</h2>
          ) : (
            <h1 className="page-title">Pengumuman Hasil Seleksi</h1>
          )}
          <p className="text-sm text-gray-500 mt-1">
            Tetapkan status kelulusan akhir kandidat setelah wawancara, lalu publikasikan hasil seleksi secara resmi ke database.
          </p>
        </div>

        {/* Action Button Batch Publish */}
        {filterEventId !== 'Semua' && (
          <button
            type="button"
            disabled={submitting}
            onClick={() =>
              setPublishModal({
                isOpen: true,
                eventId: filterEventId,
                regIds: null,
                targetName: `seluruh kandidat pada "${selectedEventObj?.title || 'program kerja ini'}"`,
              })
            }
            className="btn-primary text-xs font-bold flex items-center gap-2 py-2.5 shadow-sm"
          >
            <Globe size={16} />
            <span>Publikasikan Program Kerja Ini</span>
          </button>
        )}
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

      {/* Info Status Publikasi */}
      {counts.pendingPublish > 0 && (
        <div className="p-4 bg-sky-50 border border-sky-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sky-950">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-sky-200 text-sky-950 rounded-xl">
              <Lock size={18} />
            </div>
            <div>
              <p className="text-sm font-bold">
                Ada {counts.pendingPublish} keputusan akhir yang tersimpan tetapi belum dipublikasikan.
              </p>
              <p className="text-xs text-sky-800 mt-0.5">
                Kandidat belum dapat melihat hasil seleksi ini sebelum Anda menekan tombol "Publikasi".
              </p>
            </div>
          </div>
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
              value={filterPublikasi}
              onChange={(e) => setFilterPublikasi(e.target.value)}
              className="w-full form-input py-2.5 text-xs font-semibold"
            >
              <option value="Semua">Semua Status Publikasi</option>
              <option value="PUBLISHED">Sudah Diumumkan</option>
              <option value="UNPUBLISHED">Belum Diumumkan</option>
            </select>
          </div>
        </div>
      </div>

      {/* Tabel Kandidat Terwawancara & Keputusan */}
      <div className="card p-0 overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-gray-500 font-medium">
            Memuat data pengumuman hasil seleksi dari database...
          </div>
        ) : items.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={Megaphone}
              title="Tidak ada kandidat"
              description="Belum ada kandidat yang memiliki penilaian wawancara tersimpan atau sesuai dengan filter yang dipilih."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-700">
              <thead className="bg-gray-50/80 text-xs font-bold uppercase tracking-wider text-gray-600 border-b border-gray-100">
                <tr>
                  <th className="px-6 py-4">Kandidat & Divisi</th>
                  <th className="px-6 py-4">Program Kerja</th>
                  <th className="px-6 py-4 text-center">Nilai Wawancara</th>
                  <th className="px-6 py-4">Keputusan Akhir</th>
                  <th className="px-6 py-4 text-center">Status Publikasi</th>
                  <th className="px-6 py-4 text-center">Aksi Keputusan & Pengumuman</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {items.map((reg) => {
                  const applicant = reg.volunteer;
                  const event = reg.event;
                  const score = reg.interviewSchedule?.assessment;
                  const hasDecision = reg.hasFinalDecision;
                  const isPublished = Boolean(reg.announcementPublished);

                  return (
                    <tr key={reg.id} className="hover:bg-amber-50/20 transition-colors">
                      {/* Kandidat */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-amber-400 text-gray-950 font-black flex items-center justify-center text-sm shadow-sm shrink-0">
                            {applicant?.name?.charAt(0)?.toUpperCase() || 'K'}
                          </div>
                          <div>
                            <p className="font-bold text-gray-900">{applicant?.name || 'Relawan'}</p>
                            <span className="inline-block mt-0.5 px-2 py-0.5 bg-gray-100 text-gray-700 rounded text-xs font-medium">
                              Divisi: {reg.division || 'Umum'}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Event */}
                      <td className="px-6 py-4">
                        <p className="font-semibold text-gray-900 line-clamp-1">{event?.title || '-'}</p>
                        <p className="text-xs text-gray-500 mt-0.5">{applicant?.email || '-'}</p>
                      </td>

                      {/* Nilai */}
                      <td className="px-6 py-4 text-center whitespace-nowrap">
                        {score ? (
                          <div className="inline-flex items-center gap-1 font-black text-sm text-gray-900 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
                            <Star size={13} className="text-amber-500 fill-amber-500" />
                            <span>{Number(score.score).toFixed(1)}</span>
                            <span className="text-[11px] font-normal text-gray-500">/ 5.0</span>
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400">-</span>
                        )}
                      </td>

                      {/* Keputusan Akhir */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        {hasDecision ? (
                          <div>
                            <StatusBadge status={reg.statusLabel} />
                            {reg.finalDecidedAt && (
                              <p className="text-[11px] text-gray-400 mt-0.5">
                                {formatDate(reg.finalDecidedAt)}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-amber-800 font-semibold bg-amber-100 px-2.5 py-1 rounded-full border border-amber-300">
                            Belum Ditetapkan
                          </span>
                        )}
                      </td>

                      {/* Status Publikasi */}
                      <td className="px-6 py-4 text-center whitespace-nowrap">
                        {isPublished ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-full border border-emerald-300">
                            <Globe size={13} /> Diumumkan
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-gray-700 bg-gray-100 px-2.5 py-1 rounded-full border border-gray-300">
                            <Lock size={13} /> Belum Diumumkan
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="px-6 py-4 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-2">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={submitting}
                              onClick={() => openDecisionModal(reg, 'ACCEPTED')}
                              className="px-2.5 py-1 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1 shadow-sm transition-all disabled:opacity-60"
                              title="Tetapkan Lolos Seleksi Akhir"
                            >
                              <Check size={13} />
                              <span>Lolos</span>
                            </button>
                            <button
                              type="button"
                              disabled={submitting}
                              onClick={() => openDecisionModal(reg, 'REJECTED')}
                              className="px-2.5 py-1 text-xs font-bold rounded-lg bg-rose-600 hover:bg-rose-700 text-white flex items-center gap-1 shadow-sm transition-all disabled:opacity-60"
                              title="Tetapkan Tidak Lolos Seleksi Akhir"
                            >
                              <X size={13} />
                              <span>Tolak</span>
                            </button>
                          </div>

                          {hasDecision && (
                            <>
                              {!isPublished ? (
                                <button
                                  type="button"
                                  disabled={submitting}
                                  onClick={() =>
                                    setPublishModal({
                                      isOpen: true,
                                      eventId: reg.eventId,
                                      regIds: [reg.id],
                                      targetName: applicant?.name || 'kandidat',
                                    })
                                  }
                                  className="btn-primary text-xs font-bold px-3 py-1 rounded-lg flex items-center gap-1 shadow-sm"
                                  title="Publikasikan ke Relawan"
                                >
                                  <Globe size={13} />
                                  <span>Publikasi</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled={submitting}
                                  onClick={() => handleUnpublish(reg)}
                                  className="p-1.5 text-gray-400 hover:text-amber-700 hover:bg-amber-50 rounded-lg transition-colors text-xs"
                                  title="Tarik / Batalkan Publikasi Sementara"
                                >
                                  <RotateCcw size={14} />
                                </button>
                              )}
                            </>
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

      {/* Modal Tetapkan Keputusan Akhir */}
      <Modal
        show={decisionModal.isOpen}
        onClose={() => !submitting && setDecisionModal({ ...decisionModal, isOpen: false })}
        size="lg"
      >
        <ModalHeader className="bg-amber-50/50 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <Award size={18} className="text-amber-500" />
            <span className="font-bold text-gray-900">
              Konfirmasi Penetapan Keputusan Akhir
            </span>
          </div>
        </ModalHeader>
        <ModalBody>
          {decisionModal.reg && (() => {
            const applicant = decisionModal.reg.volunteer;
            const event = decisionModal.reg.event;
            const score = decisionModal.reg.interviewSchedule?.assessment;

            return (
              <div className="space-y-4">
                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-bold text-gray-900 text-sm">{applicant?.name || '-'}</p>
                    <p className="text-gray-500">{event?.title || '-'}</p>
                    <span className="inline-block mt-1 px-2 py-0.5 bg-gray-200 text-gray-800 rounded font-semibold text-[11px]">
                      Divisi: {decisionModal.reg.division || 'Umum'}
                    </span>
                  </div>
                  <div className="text-right">
                    <p className="text-gray-500 font-medium">Skor Wawancara</p>
                    <p className="text-base font-black text-amber-700">
                      {score ? Number(score.score).toFixed(1) : '-'}{' '}
                      <span className="text-xs text-gray-400">/ 5.0</span>
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold text-gray-700 mb-1.5">Keputusan yang Dipilih:</p>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setDecisionModal({
                          ...decisionModal,
                          decision: 'ACCEPTED',
                          catatan: `Selamat! Anda dinyatakan lolos sebagai volunteer panitia divisi ${
                            decisionModal.reg.division || 'Acara'
                          } kepanitiaan UK-PSM.`,
                        })
                      }
                      className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                        decisionModal.decision === 'ACCEPTED'
                          ? 'bg-emerald-50 border-emerald-400 text-emerald-900 ring-2 ring-emerald-300'
                          : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      <CheckCircle2 size={16} />
                      <span>Lolos Seleksi Akhir</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDecisionModal({
                          ...decisionModal,
                          decision: 'REJECTED',
                          catatan:
                            'Terima kasih atas antusiasme dan partisipasi Anda dalam seluruh rangkaian seleksi volunteer UK-PSM.',
                        })
                      }
                      className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                        decisionModal.decision === 'REJECTED'
                          ? 'bg-rose-50 border-rose-400 text-rose-900 ring-2 ring-rose-300'
                          : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      <X size={16} />
                      <span>Tidak Lolos Seleksi Akhir</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="form-label text-xs">
                    Catatan Resmi Kelulusan untuk Relawan (Disimpan di Database)
                  </label>
                  <textarea
                    rows={3}
                    value={decisionModal.catatan}
                    onChange={(e) =>
                      setDecisionModal({ ...decisionModal, catatan: e.target.value })
                    }
                    className="w-full form-input text-xs"
                  />
                  <p className="text-[11px] text-gray-500 mt-1">
                    Catatan ini disimpan bersama keputusan akhir di database PostgreSQL.
                  </p>
                </div>
              </div>
            );
          })()}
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
                decisionModal.decision === 'ACCEPTED'
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-rose-600 hover:bg-rose-700'
              }`}
            >
              {submitting ? 'Menyimpan...' : 'Simpan Keputusan Akhir'}
            </button>
          </div>
        </ModalFooter>
      </Modal>

      {/* Modal Konfirmasi Publikasi Pengumuman */}
      <Modal
        show={publishModal.isOpen}
        onClose={() => !submitting && setPublishModal({ ...publishModal, isOpen: false })}
        size="md"
      >
        <ModalHeader className="bg-amber-50/50 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <Globe size={18} className="text-amber-500" />
            <span className="font-bold text-gray-900">Publikasi Pengumuman Seleksi</span>
          </div>
        </ModalHeader>
        <ModalBody>
          <div className="space-y-3">
            <p className="text-sm text-gray-600">
              Apakah Anda yakin ingin memublikasikan hasil seleksi untuk{' '}
              <strong className="text-gray-900">{publishModal.targetName}</strong>?
            </p>
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-start gap-2">
              <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
              <span>
                Status publikasi akan disimpan ke database PostgreSQL sehingga hasil kelulusan dan catatan panitia resmi dinyatakan terbit.
              </span>
            </div>
          </div>
        </ModalBody>
        <ModalFooter className="bg-gray-50/70 border-t border-gray-200">
          <div className="flex items-center justify-end gap-2 w-full">
            <button
              type="button"
              disabled={submitting}
              onClick={() => setPublishModal({ ...publishModal, isOpen: false })}
              className="btn-secondary text-xs"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={handlePublish}
              className="btn-primary text-xs font-bold"
            >
              {submitting ? 'Memproses...' : 'Ya, Publikasikan Sekarang'}
            </button>
          </div>
        </ModalFooter>
      </Modal>
    </div>
  );
}
