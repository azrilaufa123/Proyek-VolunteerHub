// pages/coordinator/AdminPenilaianWawancara.jsx
import { useState, useEffect, useCallback, useMemo } from 'react';
import { Modal, ModalHeader, ModalBody, ModalFooter } from 'flowbite-react';
import {
  Award, CheckCircle2, AlertCircle, Edit, X, Star,
  ShieldAlert, Check, Clock, RotateCcw
} from 'lucide-react';
import EmptyState from '../../components/EmptyState';
import SearchBar from '../../components/SearchBar';
import { useAuth } from '../../context/AuthContext';
import { KRITERIA_PENILAIAN } from '../../data/seedData';
import { validatePenilaianWawancara } from '../../utils/validators';
import {
  getCoordinatorInterviewsRequest,
  saveCoordinatorInterviewAssessmentRequest,
} from '../../utils/api';

const RECOMMENDATION_OPTIONS = [
  'Direkomendasikan',
  'Dipertimbangkan',
  'Tidak Direkomendasikan',
];

export default function AdminPenilaianWawancara({ embedded = false, onUpdated }) {
  const { logout } = useAuth();

  const [items, setItems] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [search, setSearch] = useState('');
  const [filterEventId, setFilterEventId] = useState('Semua');
  const [filterStatusPenilaian, setFilterStatusPenilaian] = useState('Semua');

  // Modal Penilaian
  const [evalModal, setEvalModal] = useState({
    isOpen: false,
    reg: null,
    motivasi: 4,
    komunikasi: 4,
    kerjaSama: 4,
    komitmen: 4,
    kesesuaianMinat: 4,
    recommendation: 'Direkomendasikan',
    catatanPenilai: '',
  });

  const [formErrors, setFormErrors] = useState({});
  const [modalError, setModalError] = useState('');
  const [notification, setNotification] = useState(null);

  const fetchAssessments = useCallback(async () => {
    setLoading(true);
    const statusParam =
      filterStatusPenilaian === 'Belum Dinilai'
        ? 'BELUM_DINILAI'
        : filterStatusPenilaian === 'Sudah Dinilai'
          ? 'SUDAH_DINILAI'
          : 'Semua';

    const res = await getCoordinatorInterviewsRequest({
      search,
      eventId: filterEventId,
      status: statusParam,
    });

    if (res.status === 401 || res.status === 403) {
      setLoading(false);
      logout();
      return;
    }

    if (res.ok && res.data) {
      setItems(Array.isArray(res.data.items) ? res.data.items : []);
      setEvents(Array.isArray(res.data.events) ? res.data.events : []);
    } else {
      setItems([]);
      setNotification({
        type: 'error',
        message: res.message || 'Gagal memuat data penilaian wawancara dari database.',
      });
    }
    setLoading(false);
  }, [search, filterEventId, filterStatusPenilaian, logout]);

  useEffect(() => {
    fetchAssessments();
  }, [fetchAssessments]);

  // Kandidat yang sudah menyelesaikan wawancara atau sudah memiliki penilaian
  const interviewedApplicants = useMemo(() => {
    return items
      .filter((reg) => {
        const sch = reg.interviewSchedule;
        if (!sch) return false;
        return sch.status === 'COMPLETED' || Boolean(sch.assessment);
      })
      .sort((a, b) => {
        const aScored = Boolean(a.interviewSchedule?.assessment);
        const bScored = Boolean(b.interviewSchedule?.assessment);
        if (!aScored && bScored) return -1;
        if (aScored && !bScored) return 1;
        return new Date(b.appliedAt) - new Date(a.appliedAt);
      });
  }, [items]);

  function openEvalModal(reg) {
    setFormErrors({});
    setModalError('');
    const exist = reg.interviewSchedule?.assessment;
    setEvalModal({
      isOpen: true,
      reg,
      motivasi: exist?.motivasi || 4,
      komunikasi: exist?.komunikasi || 4,
      kerjaSama: exist?.kerjaSama || 4,
      komitmen: exist?.komitmen || 4,
      kesesuaianMinat: exist?.kesesuaianMinat || 4,
      recommendation: exist?.recommendation || 'Direkomendasikan',
      catatanPenilai: exist?.comments || '',
    });
  }

  // Hitung preview skor
  const currentTotal =
    Number(evalModal.motivasi) +
    Number(evalModal.komunikasi) +
    Number(evalModal.kerjaSama) +
    Number(evalModal.komitmen) +
    Number(evalModal.kesesuaianMinat);
  const currentAverage = (currentTotal / 5).toFixed(1);

  async function handleSaveScore() {
    if (!evalModal.reg?.interviewSchedule?.id) return;

    const errors = validatePenilaianWawancara(evalModal);
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setSubmitting(true);
    setModalError('');

    const res = await saveCoordinatorInterviewAssessmentRequest(
      evalModal.reg.interviewSchedule.id,
      {
        motivasi: Number(evalModal.motivasi),
        komunikasi: Number(evalModal.komunikasi),
        kerjaSama: Number(evalModal.kerjaSama),
        komitmen: Number(evalModal.komitmen),
        kesesuaianMinat: Number(evalModal.kesesuaianMinat),
        recommendation: evalModal.recommendation,
        comments: evalModal.catatanPenilai,
      }
    );

    if (res.status === 401 || res.status === 403) {
      setSubmitting(false);
      logout();
      return;
    }

    setSubmitting(false);

    if (res.ok) {
      const candidateName = evalModal.reg.volunteer?.name || 'kandidat';
      setNotification({
        type: 'success',
        message: `Penilaian wawancara untuk ${candidateName} berhasil disimpan ke database (Rata-rata: ${currentAverage}/5.0).`,
      });
      setEvalModal({ ...evalModal, isOpen: false });
      await fetchAssessments();
      if (typeof onUpdated === 'function') {
        onUpdated();
      }
    } else {
      setModalError(res.message || 'Gagal menyimpan penilaian wawancara.');
    }
  }

  return (
    <div className={embedded ? 'space-y-6' : 'space-y-6 max-w-7xl mx-auto'}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-100 text-amber-900 rounded-full text-xs font-bold mb-2">
            <Award size={14} />
            <span>Tahap 3: Rubrik & Evaluasi Penilaian Internal UK-PSM</span>
          </div>
          {embedded ? (
            <h2 className="text-lg font-extrabold text-gray-900">Penilaian Wawancara</h2>
          ) : (
            <h1 className="page-title">Penilaian Wawancara</h1>
          )}
          <p className="text-sm text-gray-500 mt-1">
            Input evaluasi objektif berdasarkan 5 kriteria standar kepanitiaan UK-PSM beserta rekomendasi dan catatan penguji.
          </p>
        </div>
      </div>

      {/* Info Banner Rahasia */}
      <div className="p-4 bg-gray-900 text-white rounded-2xl flex items-start gap-3 shadow-sm border border-gray-800">
        <ShieldAlert size={20} className="text-amber-400 shrink-0 mt-0.5" />
        <div className="text-xs space-y-1">
          <p className="font-bold text-amber-400">Privasi & Integritas Penilaian Internal</p>
          <p className="text-gray-300 leading-relaxed">
            Data penilaian angka, skor rata-rata, dan catatan penguji tersimpan aman di database PostgreSQL sebagai acuan penentuan keputusan akhir panitia.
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
          <button onClick={() => setNotification(null)} className="text-gray-400 hover:text-gray-600">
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
              value={filterStatusPenilaian}
              onChange={(e) => setFilterStatusPenilaian(e.target.value)}
              className="w-full form-input py-2.5 text-xs font-semibold"
            >
              <option value="Semua">Semua Status Penilaian</option>
              <option value="Belum Dinilai">Belum Dinilai</option>
              <option value="Sudah Dinilai">Sudah Dinilai</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setFilterEventId('Semua');
                setFilterStatusPenilaian('Semua');
              }}
              className="w-full btn-secondary py-2.5 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <RotateCcw size={13} />
              <span>Reset</span>
            </button>
          </div>
        </div>
      </div>

      {/* Tabel Data Penilaian */}
      <div className="card p-0 overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-gray-500 font-medium">
            Memuat data penilaian wawancara dari database...
          </div>
        ) : interviewedApplicants.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={Award}
              title="Tidak ada kandidat untuk dinilai"
              description="Belum ada kandidat yang berstatus wawancara selesai atau sesuai dengan filter pencarian."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-700">
              <thead className="bg-gray-50/80 text-xs font-bold uppercase tracking-wider text-gray-600 border-b border-gray-100">
                <tr>
                  <th className="px-6 py-4">Kandidat & Divisi</th>
                  <th className="px-6 py-4">Program Kerja</th>
                  <th className="px-6 py-4">Sesi & Pewawancara</th>
                  <th className="px-6 py-4 text-center">Status Nilai</th>
                  <th className="px-6 py-4 text-center">Rata-Rata (Skala 5)</th>
                  <th className="px-6 py-4 text-center">Aksi Penilaian</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {interviewedApplicants.map((reg) => {
                  const applicant = reg.volunteer;
                  const event = reg.event;
                  const sch = reg.interviewSchedule;
                  const assessment = sch?.assessment;
                  const isScored = Boolean(assessment);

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

                      {/* Selesai Wawancara & Pewawancara */}
                      <td className="px-6 py-4 whitespace-nowrap text-xs text-gray-600">
                        <p className="font-semibold text-gray-800">
                          {sch?.date || '-'} ({sch?.method || '-'})
                        </p>
                        <p className="text-[11px] text-gray-500 mt-0.5">
                          Pewawancara: {sch?.interviewerName || '-'}
                        </p>
                      </td>

                      {/* Status Nilai */}
                      <td className="px-6 py-4 text-center whitespace-nowrap">
                        {isScored ? (
                          <div className="space-y-1">
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-full border border-emerald-300">
                              <CheckCircle2 size={13} /> Sudah Dinilai
                            </span>
                            {assessment.recommendation && (
                              <p className="text-[11px] font-semibold text-gray-600">
                                {assessment.recommendation}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-900 bg-amber-100 px-2.5 py-1 rounded-full border border-amber-300">
                            <Clock size={13} /> Belum Dinilai
                          </span>
                        )}
                      </td>

                      {/* Rata-rata */}
                      <td className="px-6 py-4 text-center whitespace-nowrap">
                        {isScored ? (
                          <div className="inline-flex items-center gap-1 font-black text-sm text-gray-950 bg-amber-100 px-3 py-1 rounded-xl border border-amber-300">
                            <Star size={14} className="text-amber-500 fill-amber-500" />
                            <span>{Number(assessment.score).toFixed(1)}</span>
                            <span className="text-xs font-normal text-gray-500">/ 5.0</span>
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400 font-semibold">-</span>
                        )}
                      </td>

                      {/* Aksi */}
                      <td className="px-6 py-4 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEvalModal(reg)}
                          className={`text-xs font-bold px-3 py-1.5 rounded-lg flex items-center justify-center gap-1 mx-auto transition-all ${
                            isScored
                              ? 'btn-secondary text-gray-700 hover:bg-amber-50'
                              : 'btn-primary text-gray-950 shadow-sm'
                          }`}
                        >
                          <Edit size={14} />
                          <span>{isScored ? 'Edit Nilai' : 'Beri Nilai'}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Rubrik Penilaian Wawancara */}
      <Modal
        show={evalModal.isOpen}
        onClose={() => !submitting && setEvalModal({ ...evalModal, isOpen: false })}
        size="2xl"
      >
        <ModalHeader className="bg-amber-50/50 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <Award size={18} className="text-amber-500" />
            <span className="font-bold text-gray-900">
              Rubrik Penilaian Wawancara Kepanitiaan UK-PSM
            </span>
          </div>
        </ModalHeader>
        <ModalBody>
          {evalModal.reg && (
            <div className="space-y-5">
              {modalError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-semibold">
                  {modalError}
                </div>
              )}

              {/* Info Kandidat */}
              <div className="p-3 bg-amber-50/60 rounded-xl border border-amber-100 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <p className="text-gray-500 font-medium">Kandidat Volunteer</p>
                  <p className="text-sm font-bold text-gray-900 mt-0.5">
                    {evalModal.reg.volunteer?.name || '-'}
                  </p>
                  <p className="text-gray-600">{evalModal.reg.volunteer?.email || '-'}</p>
                </div>
                <div>
                  <p className="text-gray-500 font-medium">Program Kerja & Divisi</p>
                  <p className="text-sm font-bold text-gray-900 mt-0.5">
                    {evalModal.reg.event?.title || '-'}
                  </p>
                  <span className="inline-block mt-0.5 px-2 py-0.5 bg-amber-200 text-amber-950 rounded font-semibold text-[11px]">
                    Divisi: {evalModal.reg.division || 'Umum'}
                  </span>
                </div>
                <div className="text-right">
                  <p className="text-gray-500 font-medium">Preview Skor</p>
                  <p className="text-base font-black text-gray-900 mt-0.5">
                    {currentAverage} <span className="text-xs font-normal text-gray-500">/ 5.0</span>
                  </p>
                  <p className="text-[11px] text-gray-500">Total: {currentTotal} dari 25</p>
                </div>
              </div>

              {/* 5 Kriteria Penilaian */}
              <div className="space-y-4">
                {KRITERIA_PENILAIAN.map((kriteria, idx) => {
                  const val = Number(evalModal[kriteria.id]);
                  return (
                    <div
                      key={kriteria.id}
                      className="p-3.5 bg-white border border-gray-200 rounded-xl hover:border-amber-300 transition-colors"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                        <div>
                          <span className="text-xs font-bold text-gray-900">
                            {idx + 1}. {kriteria.label}
                          </span>
                          <p className="text-xs text-gray-500 mt-0.5">{kriteria.deskripsi}</p>
                        </div>
                        <span className="text-xs font-extrabold text-amber-800 bg-amber-100 px-2 py-0.5 rounded self-start sm:self-center">
                          Nilai: {val} / 5
                        </span>
                      </div>

                      {/* Pilihan Tombol Nilai 1 - 5 */}
                      <div className="grid grid-cols-5 gap-2 pt-1">
                        {[1, 2, 3, 4, 5].map((scoreNum) => (
                          <button
                            key={scoreNum}
                            type="button"
                            onClick={() => setEvalModal({ ...evalModal, [kriteria.id]: scoreNum })}
                            className={`py-2 rounded-lg font-bold text-xs flex flex-col items-center justify-center transition-all ${
                              val === scoreNum
                                ? 'bg-amber-400 text-gray-950 ring-2 ring-amber-400 shadow-sm'
                                : 'bg-gray-50 text-gray-700 hover:bg-gray-100 border border-gray-200'
                            }`}
                          >
                            <span>{scoreNum}</span>
                            <span className="text-[10px] font-normal opacity-80">
                              {scoreNum === 1
                                ? 'Kurang'
                                : scoreNum === 3
                                  ? 'Cukup'
                                  : scoreNum === 5
                                    ? 'Sangat Baik'
                                    : ''}
                            </span>
                          </button>
                        ))}
                      </div>
                      {formErrors[kriteria.id] && (
                        <p className="form-error">{formErrors[kriteria.id]}</p>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Rekomendasi */}
              <div>
                <label className="form-label text-xs">Rekomendasi Hasil Wawancara</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {RECOMMENDATION_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setEvalModal({ ...evalModal, recommendation: opt })}
                      className={`px-3 py-2 rounded-xl border text-xs font-bold transition-all ${
                        evalModal.recommendation === opt
                          ? 'border-amber-400 bg-amber-50 text-amber-950 ring-2 ring-amber-300'
                          : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Catatan Evaluator */}
              <div>
                <label className="form-label text-xs">
                  Catatan Evaluasi Internal Penilai (Kelebihan / Masukan)
                </label>
                <textarea
                  rows={3}
                  value={evalModal.catatanPenilai}
                  onChange={(e) => setEvalModal({ ...evalModal, catatanPenilai: e.target.value })}
                  placeholder="Catatan penguji: analisis kecakapan, sikap, atau komitmen kehadiran..."
                  className="w-full form-input text-xs"
                />
                <p className="text-[11px] text-gray-500 mt-1">
                  Catatan ini disimpan ke database PostgreSQL untuk acuan keputusan panitia.
                </p>
              </div>
            </div>
          )}
        </ModalBody>
        <ModalFooter className="bg-gray-50/70 border-t border-gray-200">
          <div className="flex items-center justify-between w-full">
            <button
              type="button"
              disabled={submitting}
              onClick={() => setEvalModal({ ...evalModal, isOpen: false })}
              className="btn-secondary text-xs"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={handleSaveScore}
              className="btn-primary text-xs font-bold flex items-center gap-1.5"
            >
              <Check size={14} />
              <span>{submitting ? 'Menyimpan...' : 'Simpan Penilaian Wawancara'}</span>
            </button>
          </div>
        </ModalFooter>
      </Modal>
    </div>
  );
}
