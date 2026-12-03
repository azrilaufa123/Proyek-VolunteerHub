// pages/coordinator/AdminPengumumanHasil.jsx
import { useState, useMemo } from 'react';
import { Modal } from 'flowbite-react';
import {
  Megaphone, Search, CheckCircle2, AlertCircle, Eye, Check, X,
  Globe, Lock, Star, User, Calendar, Award, RotateCcw, AlertTriangle
} from 'lucide-react';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import SearchBar from '../../components/SearchBar';
import { useVolunteerData } from '../../context/VolunteerDataContext';
import { formatDate } from '../../utils/dateHelpers';

export default function AdminPengumumanHasil({ embedded = false }) {
  const {
    registrations,
    events,
    users,
    tetapkanKeputusanAkhir,
    publikasikanPengumuman,
    batalkanPublikasiPengumuman,
    getEventById,
  } = useVolunteerData();

  const allRegistrations = registrations();
  const allEvents = events();
  const allUsers = users();

  const [search, setSearch] = useState('');
  const [filterEventId, setFilterEventId] = useState('Semua');
  const [filterPublikasi, setFilterPublikasi] = useState('Semua'); // 'Semua' | 'Diumumkan' | 'Belum Diumumkan'

  // Modal Penetapan Keputusan Akhir
  const [decisionModal, setDecisionModal] = useState({
    isOpen: false,
    reg: null,
    keputusan: 'Lolos Seleksi Akhir',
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

  // Kandidat yang telah dinilai wawancara
  const evaluatedCandidates = useMemo(() => {
    return allRegistrations
      .filter((reg) => {
        // Harus memiliki penilaian wawancara
        if (!reg.penilaianWawancara) return false;

        const applicant = allUsers.find((u) => u.id === reg.userId);
        const name = applicant ? applicant.nama.toLowerCase() : '';
        const email = applicant ? applicant.email.toLowerCase() : '';
        const query = search.toLowerCase();

        const matchSearch =
          name.includes(query) ||
          email.includes(query) ||
          (reg.divisi && reg.divisi.toLowerCase().includes(query));
        const matchEvent = filterEventId === 'Semua' || reg.eventId === filterEventId;

        let matchPub = true;
        const isPub = Boolean(reg.pengumuman?.dipublikasikan);
        if (filterPublikasi === 'Diumumkan') matchPub = isPub;
        else if (filterPublikasi === 'Belum Diumumkan') matchPub = !isPub;

        return matchSearch && matchEvent && matchPub;
      })
      .sort((a, b) => {
        // Yang belum punya keputusan atau belum diumumkan diutamakan
        if (!a.keputusanAkhir && b.keputusanAkhir) return -1;
        if (a.keputusanAkhir && !b.keputusanAkhir) return 1;
        return new Date(b.tanggalDaftar) - new Date(a.tanggalDaftar);
      });
  }, [allRegistrations, allUsers, search, filterEventId, filterPublikasi]);

  // Kandidat per event yang siap dipublikasikan (sudah punya keputusan akhir tapi belum publish)
  const pendingPublishCount = useMemo(() => {
    return allRegistrations.filter(
      (r) => r.keputusanAkhir && (!r.pengumuman || !r.pengumuman.dipublikasikan)
    ).length;
  }, [allRegistrations]);

  function openDecisionModal(reg, keputusan) {
    setDecisionModal({
      isOpen: true,
      reg,
      keputusan,
      catatan:
        keputusan === 'Lolos Seleksi Akhir'
          ? `Selamat! Anda dinyatakan lolos sebagai volunteer panitia divisi ${reg.divisi || 'Acara'} kepanitiaan UK-PSM. Rapat perdana dan pengarahan teknis akan disampaikan panitia.`
          : 'Terima kasih atas antusiasme dan partisipasi Anda dalam seluruh rangkaian seleksi volunteer UK-PSM. Tetap semangat berkarya di kesempatan berikutnya!',
    });
  }

  function handleSaveDecision() {
    if (!decisionModal.reg) return;

    const res = tetapkanKeputusanAkhir(
      decisionModal.reg.id,
      decisionModal.keputusan,
      decisionModal.catatan
    );

    if (res.success) {
      const user = allUsers.find((u) => u.id === decisionModal.reg.userId);
      setNotification({
        type: 'success',
        message: `Keputusan akhir untuk ${user?.nama || 'kandidat'} (${decisionModal.keputusan}) berhasil disimpan. Status hasil saat ini tersimpan aman dan BELUM DITAMPILKAN ke relawan sampai Anda memublikasikannya.`,
      });
      setDecisionModal({ isOpen: false, reg: null, keputusan: 'Lolos Seleksi Akhir', catatan: '' });
    } else {
      setNotification({
        type: 'error',
        message: res.message || 'Gagal menyimpan keputusan akhir.',
      });
    }
  }

  function handlePublish() {
    if (!publishModal.eventId) return;

    const res = publikasikanPengumuman(publishModal.eventId, publishModal.regIds);
    if (res.success) {
      setNotification({
        type: 'success',
        message: `Pengumuman hasil seleksi untuk ${publishModal.targetName} resmi DIPUBLIKASIKAN! Relawan yang bersangkutan kini dapat melihat hasil kelulusan di dashboard akun mereka.`,
      });
      setPublishModal({ isOpen: false, eventId: null, regIds: null, targetName: '' });
    } else {
      setNotification({
        type: 'error',
        message: res.message || 'Gagal memublikasikan pengumuman.',
      });
    }
  }

  function handleUnpublish(reg) {
    const res = batalkanPublikasiPengumuman(reg.eventId, [reg.id]);
    if (res.success) {
      setNotification({
        type: 'success',
        message: 'Publikasi pengumuman untuk kandidat berhasil dibatalkan sementara.',
      });
    }
  }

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
            Tetapkan status kelulusan akhir kandidat setelah wawancara, lalu publikasikan hasil seleksi secara resmi ke dashboard relawan.
          </p>
        </div>

        {/* Action Button Batch Publish */}
        {filterEventId !== 'Semua' && (
          <button
            type="button"
            onClick={() =>
              setPublishModal({
                isOpen: true,
                eventId: filterEventId,
                regIds: null,
                targetName: `seluruh kandidat pada "${getEventById(filterEventId)?.nama}"`,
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
            {notification.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
            <span className="font-semibold">{notification.message}</span>
          </div>
          <button onClick={() => setNotification(null)} className="text-gray-400 hover:text-gray-600">
            <X size={16} />
          </button>
        </div>
      )}

      {/* Info Status Publikasi */}
      {pendingPublishCount > 0 && (
        <div className="p-4 bg-sky-50 border border-sky-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sky-950">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-sky-200 text-sky-950 rounded-xl">
              <Lock size={18} />
            </div>
            <div>
              <p className="text-sm font-bold">
                Ada {pendingPublishCount} keputusan akhir yang tersimpan tetapi belum dipublikasikan.
              </p>
              <p className="text-xs text-sky-800 mt-0.5">
                Kandidat belum dapat melihat hasil seleksi ini sebelum Anda menekan tombol "Publikasikan".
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
              placeholder="Cari nama relawan atau divisi..."
            />
          </div>

          <div className="sm:col-span-4">
            <select
              value={filterEventId}
              onChange={(e) => setFilterEventId(e.target.value)}
              className="w-full form-input py-2.5 text-xs font-semibold"
            >
              <option value="Semua">Semua Program Kerja</option>
              {allEvents.map((evt) => (
                <option key={evt.id} value={evt.id}>
                  {evt.nama}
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
              <option value="Diumumkan">Sudah Diumumkan</option>
              <option value="Belum Diumumkan">Belum Diumumkan</option>
            </select>
          </div>
        </div>
      </div>

      {/* Tabel Kandidat Terwawancara & Keputusan */}
      <div className="card p-0 overflow-hidden">
        {evaluatedCandidates.length === 0 ? (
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
                {evaluatedCandidates.map((reg) => {
                  const applicant = allUsers.find((u) => u.id === reg.userId);
                  const event = getEventById(reg.eventId);
                  const score = reg.penilaianWawancara;
                  const finalDec = reg.keputusanAkhir;
                  const isPublished = Boolean(reg.pengumuman?.dipublikasikan);

                  return (
                    <tr key={reg.id} className="hover:bg-amber-50/20 transition-colors">
                      {/* Kandidat */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-amber-400 text-gray-950 font-black flex items-center justify-center text-sm shadow-sm">
                            {applicant?.nama?.charAt(0)?.toUpperCase() || 'K'}
                          </div>
                          <div>
                            <p className="font-bold text-gray-900">{applicant?.nama || 'Relawan'}</p>
                            <span className="inline-block mt-0.5 px-2 py-0.5 bg-gray-100 text-gray-700 rounded text-xs font-medium">
                              Divisi: {reg.divisi || 'Acara'}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Event */}
                      <td className="px-6 py-4">
                        <p className="font-semibold text-gray-900 line-clamp-1">{event?.nama || '-'}</p>
                        <p className="text-xs text-gray-500 mt-0.5">{applicant?.jurusan || 'Mahasiswa'}</p>
                      </td>

                      {/* Nilai */}
                      <td className="px-6 py-4 text-center whitespace-nowrap">
                        <div className="inline-flex items-center gap-1 font-black text-sm text-gray-900 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
                          <Star size={13} className="text-amber-500 fill-amber-500" />
                          <span>{score?.nilaiRataRata || '-'}</span>
                          <span className="text-[11px] font-normal text-gray-500">/ 5.0</span>
                        </div>
                      </td>

                      {/* Keputusan Akhir */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        {finalDec ? (
                          <div>
                            <StatusBadge status={finalDec.keputusan} />
                            <p className="text-[11px] text-gray-400 mt-0.5">
                              {formatDate(finalDec.ditetapkanPada)}
                            </p>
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
                          {/* Tombol Tetapkan / Ubah Keputusan */}
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openDecisionModal(reg, 'Lolos Seleksi Akhir')}
                              className="px-2.5 py-1 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1 shadow-sm transition-all"
                              title="Tetapkan Lolos Seleksi Akhir"
                            >
                              <Check size={13} />
                              <span>Lolos</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openDecisionModal(reg, 'Tidak Lolos Seleksi Akhir')}
                              className="px-2.5 py-1 text-xs font-bold rounded-lg bg-rose-600 hover:bg-rose-700 text-white flex items-center gap-1 shadow-sm transition-all"
                              title="Tetapkan Tidak Lolos Seleksi Akhir"
                            >
                              <X size={13} />
                              <span>Tolak</span>
                            </button>
                          </div>

                          {/* Tombol Publikasi / Batal Publikasi */}
                          {finalDec && (
                            <>
                              {!isPublished ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPublishModal({
                                      isOpen: true,
                                      eventId: reg.eventId,
                                      regIds: [reg.id],
                                      targetName: applicant?.nama || 'kandidat',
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
        onClose={() => setDecisionModal({ ...decisionModal, isOpen: false })}
        size="lg"
      >
        <Modal.Header>
          <div className="flex items-center gap-2">
            <Award size={18} className="text-amber-500" />
            <span className="font-bold text-gray-900">
              Konfirmasi Penetapan Keputusan Akhir
            </span>
          </div>
        </Modal.Header>
        <Modal.Body>
          {decisionModal.reg && (() => {
            const applicant = allUsers.find((u) => u.id === decisionModal.reg.userId);
            const event = getEventById(decisionModal.reg.eventId);
            const score = decisionModal.reg.penilaianWawancara;

            return (
              <div className="space-y-4">
                {/* Ringkasan Kandidat */}
                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-bold text-gray-900 text-sm">{applicant?.nama}</p>
                    <p className="text-gray-500">{event?.nama}</p>
                    <span className="inline-block mt-1 px-2 py-0.5 bg-gray-200 text-gray-800 rounded font-semibold text-[11px]">
                      Divisi: {decisionModal.reg.divisi}
                    </span>
                  </div>
                  <div className="text-right">
                    <p className="text-gray-500 font-medium">Skor Wawancara</p>
                    <p className="text-base font-black text-amber-700">
                      {score?.nilaiRataRata || '-'} <span className="text-xs text-gray-400">/ 5.0</span>
                    </p>
                  </div>
                </div>

                {/* Status yang akan ditetapkan */}
                <div>
                  <p className="text-xs font-semibold text-gray-700 mb-1.5">Keputusan yang Dipilih:</p>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setDecisionModal({
                          ...decisionModal,
                          keputusan: 'Lolos Seleksi Akhir',
                          catatan: `Selamat! Anda dinyatakan lolos sebagai volunteer panitia divisi ${decisionModal.reg.divisi || 'Acara'} kepanitiaan UK-PSM.`,
                        })
                      }
                      className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                        decisionModal.keputusan === 'Lolos Seleksi Akhir'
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
                          keputusan: 'Tidak Lolos Seleksi Akhir',
                          catatan: 'Terima kasih atas antusiasme dan partisipasi Anda dalam seluruh rangkaian seleksi volunteer UK-PSM.',
                        })
                      }
                      className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                        decisionModal.keputusan === 'Tidak Lolos Seleksi Akhir'
                          ? 'bg-rose-50 border-rose-400 text-rose-900 ring-2 ring-rose-300'
                          : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      <X size={16} />
                      <span>Tidak Lolos Seleksi Akhir</span>
                    </button>
                  </div>
                </div>

                {/* Catatan untuk relawan */}
                <div>
                  <label className="form-label text-xs">
                    Catatan Resmi Kelulusan untuk Relawan (Muncul saat Pengumuman Diterbitkan)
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
                    Catatan ini akan dapat dibaca langsung oleh calon volunteer ketika pengumuman resmi dipublikasikan.
                  </p>
                </div>
              </div>
            );
          })()}
        </Modal.Body>
        <Modal.Footer>
          <div className="flex items-center justify-end gap-2 w-full">
            <button
              onClick={() => setDecisionModal({ ...decisionModal, isOpen: false })}
              className="btn-secondary text-xs"
            >
              Batal
            </button>
            <button
              onClick={handleSaveDecision}
              className={`text-xs font-bold px-4 py-2 rounded-xl text-white transition-all ${
                decisionModal.keputusan === 'Lolos Seleksi Akhir'
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-rose-600 hover:bg-rose-700'
              }`}
            >
              Simpan Keputusan Akhir
            </button>
          </div>
        </Modal.Footer>
      </Modal>

      {/* Modal Konfirmasi Publikasi Pengumuman */}
      <Modal
        show={publishModal.isOpen}
        onClose={() => setPublishModal({ ...publishModal, isOpen: false })}
        size="md"
      >
        <Modal.Header>
          <div className="flex items-center gap-2">
            <Globe size={18} className="text-amber-500" />
            <span className="font-bold text-gray-900">Publikasi Pengumuman Seleksi</span>
          </div>
        </Modal.Header>
        <Modal.Body>
          <div className="space-y-3">
            <p className="text-sm text-gray-600">
              Apakah Anda yakin ingin memublikasikan hasil seleksi untuk{' '}
              <strong className="text-gray-900">{publishModal.targetName}</strong>?
            </p>
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-start gap-2">
              <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
              <span>
                Setelah dipublikasikan, keputusan akhir dan catatan panitia akan langsung terlihat di dashboard serta riwayat pendaftaran akun relawan yang bersangkutan.
              </span>
            </div>
          </div>
        </Modal.Body>
        <Modal.Footer>
          <div className="flex items-center justify-end gap-2 w-full">
            <button
              onClick={() => setPublishModal({ ...publishModal, isOpen: false })}
              className="btn-secondary text-xs"
            >
              Batal
            </button>
            <button onClick={handlePublish} className="btn-primary text-xs font-bold">
              Ya, Publikasikan Sekarang
            </button>
          </div>
        </Modal.Footer>
      </Modal>
    </div>
  );
}
