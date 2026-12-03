// pages/volunteer/EventDetail.jsx
import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Calendar, MapPin, Users, Clock, ArrowLeft, CheckCircle2, AlertCircle, FileText,
  ListChecks, ShieldAlert, Sparkles, Send, Music2, Check
} from 'lucide-react';
import StatusBadge from '../../components/StatusBadge';
import ConfirmationDialog from '../../components/ConfirmationDialog';
import { useVolunteerData } from '../../context/VolunteerDataContext';
import { useAuth, normalizeRole } from '../../context/AuthContext';
import { formatDate, formatDateTime, formatSisaHari, isPendaftaranTerbuka } from '../../utils/dateHelpers';
import { DIVISI_UK_PSM } from '../../data/seedData';

export default function EventDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { getEventById, getUserEventRegistration, daftarKegiatan, getRegistrationsByEvent } = useVolunteerData();
  const { currentUser } = useAuth();

  const [selectedRole, setSelectedRole] = useState('Acara');
  const [alasan, setAlasan] = useState('');
  const [showConfirm, setShowConfirm] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const event = getEventById(id);

  if (!event) {
    return (
      <div className="max-w-3xl mx-auto py-16 text-center space-y-4">
        <h2 className="text-2xl font-bold text-gray-800">Program Kerja Tidak Ditemukan</h2>
        <p className="text-sm text-gray-500">Program kerja yang Anda cari mungkin telah dihapus atau tidak terdaftar.</p>
        <Link to="/kegiatan" className="btn-primary inline-flex items-center gap-2">
          <ArrowLeft size={16} />
          <span>Kembali ke Cari Kegiatan</span>
        </Link>
      </div>
    );
  }

  const acceptedCount = getRegistrationsByEvent(event.id).filter(
    (r) => r.status === 'Diterima' || r.statusSeleksi === 'Lolos Seleksi Akhir' || r.partisipasiSelesai
  ).length;
  const isRegistrationOpen = isPendaftaranTerbuka(event);
  const userRegistration = currentUser ? getUserEventRegistration(currentUser.id, event.id) : null;
  const sisaHari = event.batasAkhirPendaftaran ? formatSisaHari(event.batasAkhirPendaftaran) : '';

  const roleOptions = event.divisiTersedia && event.divisiTersedia.length > 0 ? event.divisiTersedia : DIVISI_UK_PSM;

  function handleDaftarClick() {
    setFeedback(null);
    if (!currentUser) {
      navigate('/masuk', { state: { from: { pathname: `/kegiatan/${event.id}` } } });
      return;
    }

    if (normalizeRole(currentUser.role) !== 'RELAWAN') {
      setFeedback({
        type: 'error',
        message: 'Akun Koordinator tidak dapat mengajukan diri sebagai volunteer.',
      });
      return;
    }

    if (!selectedRole) {
      setFeedback({
        type: 'error',
        message: 'Silakan pilih divisi atau posisi volunteer yang diminati terlebih dahulu.',
      });
      return;
    }

    setShowConfirm(true);
  }

  function handleConfirmDaftar() {
    setSubmitting(true);
    const res = daftarKegiatan(currentUser.id, event.id, selectedRole, alasan);
    setSubmitting(false);

    if (res.success) {
      setFeedback({
        type: 'success',
        message: 'Pendaftaranmu berhasil dikirim. Pengajuan Anda telah masuk ke tahap Seleksi Administrasi panitia UK-PSM.',
      });
    } else {
      setFeedback({
        type: 'error',
        message: res.message,
      });
    }
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-12">
      {/* Tombol Kembali */}
      <div>
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-xs font-bold text-gray-600 hover:text-amber-800 transition-colors"
        >
          <ArrowLeft size={16} />
          <span>Kembali</span>
        </button>
      </div>

      {/* Banner / Poster Header */}
      <div className="card p-0 overflow-hidden border border-gray-100">
        <div className="relative h-64 sm:h-96 w-full bg-gray-900">
          <img
            src={event.poster}
            alt={event.nama}
            className="w-full h-full object-cover opacity-85"
            onError={(e) => {
              e.currentTarget.src =
                'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&q=80';
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-gray-950 via-gray-950/40 to-transparent" />

          {/* Status Badge & Kategori */}
          <div className="absolute top-4 left-4 flex flex-wrap gap-2">
            <span className="px-3 py-1 bg-amber-400 text-gray-950 font-black text-xs rounded-full shadow-md">
              {event.kategori}
            </span>
            <StatusBadge status={event.status} />
          </div>

          {/* Info Utama di atas Gambar */}
          <div className="absolute bottom-6 left-6 right-6 text-white space-y-2">
            <p className="text-xs font-semibold text-amber-300 tracking-wider uppercase">
              {event.organisasi || 'Unit Kegiatan Paduan Suara dan Musik (UK-PSM)'}
            </p>
            <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
              {event.nama}
            </h1>
            <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-gray-200 pt-1">
              <span className="flex items-center gap-1.5 font-medium">
                <Calendar size={15} className="text-amber-400" />
                {formatDate(event.tanggalMulai)}
              </span>
              <span className="flex items-center gap-1.5 font-medium">
                <MapPin size={15} className="text-amber-400" />
                {event.lokasi}
              </span>
              <span className="flex items-center gap-1.5 font-medium">
                <Users size={15} className="text-amber-400" />
                Kuota Terisi: {acceptedCount}/{event.kuota}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Grid Informasi Utama & Form Pendaftaran */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Kolom Kiri: Detail Program Kerja */}
        <div className="lg:col-span-8 space-y-6">
          {/* Deskripsi */}
          <div className="card space-y-3">
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <Music2 size={18} className="text-amber-500" />
              <span>Tentang Program Kerja</span>
            </h2>
            <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">
              {event.deskripsi}
            </p>
          </div>

          {/* Tugas Volunteer */}
          <div className="card space-y-3">
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <ListChecks size={18} className="text-amber-500" />
              <span>Tugas & Tanggung Jawab Volunteer</span>
            </h2>
            <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">
              {event.tugasVolunteer || 'Membantu persiapan teknis, alur acara, logistik, dan koordinasi lapangan.'}
            </p>
          </div>

          {/* Persyaratan */}
          <div className="card space-y-3">
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <FileText size={18} className="text-amber-500" />
              <span>Persyaratan Pendaftaran</span>
            </h2>
            <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">
              {event.persyaratan || 'Mahasiswa aktif universitas, bersedia berkomitmen penuh, dan siap bekerja dalam tim.'}
            </p>
          </div>

          {/* Divisi yang Dibuka */}
          <div className="card space-y-3">
            <h2 className="text-lg font-bold text-gray-900">Divisi yang Dibuka</h2>
            <div className="flex flex-wrap gap-2 pt-1">
              {roleOptions.map((divisi) => (
                <span
                  key={divisi}
                  className="px-3 py-1 bg-amber-50 text-amber-900 border border-amber-200 rounded-xl text-xs font-semibold"
                >
                  {divisi}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Kolom Kanan: Card Aksi Pendaftaran */}
        <div className="lg:col-span-4 space-y-6">
          <div className="card space-y-5 sticky top-24 border-amber-300 shadow-md">
            <div>
              <h3 className="font-extrabold text-gray-900 text-lg">Pendaftaran Volunteer</h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Alur: Administrasi → Wawancara → Keputusan Akhir
              </p>
            </div>

            {/* Status Batas Akhir */}
            <div className="p-3.5 bg-amber-50/70 border border-amber-200 rounded-xl space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                <Clock size={14} />
                <span>Batas Akhir Rekrutmen:</span>
              </div>
              <p className="text-xs font-semibold text-gray-800">
                {formatDate(event.batasAkhirPendaftaran)}
              </p>
              {sisaHari && (
                <p className="text-[11px] font-bold text-amber-700">{sisaHari}</p>
              )}
            </div>

            {/* Feedback Message */}
            {feedback && (
              <div
                className={`p-3.5 rounded-xl flex items-start gap-2 text-xs leading-relaxed ${
                  feedback.type === 'success'
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold'
                    : 'bg-rose-50 text-rose-800 border border-rose-200 font-semibold'
                }`}
              >
                {feedback.type === 'success' ? (
                  <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle size={16} className="shrink-0 mt-0.5" />
                )}
                <span>{feedback.message}</span>
              </div>
            )}

            {/* Sudah Terdaftar */}
            {userRegistration ? (
              <div className="space-y-3 pt-2">
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-2">
                  <div className="flex items-center gap-2 text-emerald-800 font-bold text-xs">
                    <CheckCircle2 size={16} />
                    <span>Anda Telah Terdaftar</span>
                  </div>
                  <p className="text-xs text-gray-600">
                    Posisi: <strong>{userRegistration.divisi || userRegistration.peranVolunteer}</strong>
                  </p>
                  <div>
                    <StatusBadge status={userRegistration.statusSeleksi || userRegistration.status} />
                  </div>
                </div>

                <Link
                  to="/relawan/pendaftaran"
                  className="btn-primary w-full text-center text-xs font-bold py-2.5 block shadow-sm"
                >
                  Pantau di Pendaftaran Saya
                </Link>
              </div>
            ) : isRegistrationOpen ? (
              <div className="space-y-4 pt-1">
                <div>
                  <label className="form-label text-xs">Pilih Divisi yang Diminati *</label>
                  <select
                    value={selectedRole}
                    onChange={(e) => setSelectedRole(e.target.value)}
                    className="w-full form-input text-xs"
                  >
                    {roleOptions.map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="form-label text-xs">Alasan Mendaftar / Pengalaman Terkait</label>
                  <textarea
                    rows={3}
                    value={alasan}
                    onChange={(e) => setAlasan(e.target.value)}
                    placeholder="Ceritakan motivasi atau pengalaman organisasi/kepanitiaan Anda..."
                    className="w-full form-input text-xs"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleDaftarClick}
                  disabled={submitting}
                  className="btn-primary w-full text-center text-xs font-bold py-3 flex items-center justify-center gap-2 shadow-md active:scale-95 transition-transform"
                >
                  <Send size={15} />
                  <span>Daftar Jadi Volunteer UK-PSM</span>
                </button>
              </div>
            ) : (
              <div className="p-4 bg-gray-100 rounded-xl text-center space-y-1">
                <p className="text-xs font-bold text-gray-700">Pendaftaran Ditutup</p>
                <p className="text-[11px] text-gray-500">
                  Program kerja ini sudah menutup pendaftaran atau kuota telah terpenuhi.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Confirmation Dialog */}
      <ConfirmationDialog
        isOpen={showConfirm}
        onClose={() => setShowConfirm(false)}
        onConfirm={handleConfirmDaftar}
        title="Konfirmasi Pendaftaran Volunteer UK-PSM"
        message={`Apakah Anda yakin ingin mendaftar ke program kerja "${event.nama}" pada divisi "${selectedRole}"? Formulir pendaftaran Anda akan langsung ditinjau oleh panitia UK-PSM.`}
        confirmText="Ya, Kirim Pendaftaran"
        cancelText="Periksa Kembali"
      />
    </div>
  );
}
