// components/SelectionTimeline.jsx
import { CheckCircle2, Clock, Calendar, CheckCheck, Award, XCircle, AlertCircle } from 'lucide-react';
import { formatDate } from '../utils/dateHelpers';

export default function SelectionTimeline({ registration }) {
  if (!registration) return null;

  const isDitolakAdm = registration.statusSeleksi === 'Tidak Lolos Seleksi Administrasi';
  const isDitolakAkhir = registration.statusSeleksi === 'Tidak Lolos Seleksi Akhir';
  const isLolosAkhir = registration.statusSeleksi === 'Lolos Seleksi Akhir';
  const isPublished = registration.pengumuman?.dipublikasikan;

  // Tentukan state per tahapan
  // 1. Pendaftaran
  const step1Done = true;

  // 2. Administrasi
  const step2Done = Boolean(registration.tanggalSeleksiAdministrasi);
  const step2Current = registration.statusSeleksi === 'Menunggu Seleksi Administrasi';
  const step2Failed = isDitolakAdm;

  // 3. Penjadwalan Wawancara
  const step3Done = Boolean(registration.jadwalWawancara);
  const step3Current = registration.statusSeleksi === 'Lolos Seleksi Administrasi' || registration.statusSeleksi === 'Menunggu Wawancara';
  const step3Skipped = isDitolakAdm;

  // 4. Pelaksanaan Wawancara
  const step4Done = registration.jadwalWawancara?.statusWawancara === 'Selesai';
  const step4Current = registration.statusSeleksi === 'Wawancara Dijadwalkan';
  const step4Skipped = isDitolakAdm;

  // 5. Keputusan & Pengumuman
  const step5Done = isPublished;
  const step5Current = (step4Done && !isPublished) || (!isDitolakAdm && !isPublished && registration.keputusanAkhir);
  const step5Failed = isPublished && isDitolakAkhir;

  const steps = [
    {
      id: 1,
      title: 'Pendaftaran Volunteer',
      desc: 'Formulir dan berkas pendaftaran berhasil diajukan.',
      date: registration.tanggalDaftar ? formatDate(registration.tanggalDaftar) : null,
      status: 'done',
    },
    {
      id: 2,
      title: 'Seleksi Administrasi',
      desc: isDitolakAdm
        ? (registration.catatanAdministrasi || 'Kualifikasi belum sesuai kriteria kepanitiaan.')
        : (step2Done ? 'Berkas memenuhi kualifikasi kepanitiaan UK-PSM.' : 'Panitia sedang memverifikasi berkas pendaftaran.'),
      date: registration.tanggalSeleksiAdministrasi ? formatDate(registration.tanggalSeleksiAdministrasi) : null,
      status: step2Failed ? 'failed' : (step2Done ? 'done' : (step2Current ? 'current' : 'pending')),
    },
    {
      id: 3,
      title: 'Penjadwalan Wawancara',
      desc: step3Done
        ? `${registration.jadwalWawancara.metode}: ${registration.jadwalWawancara.tanggal} (${registration.jadwalWawancara.waktuMulai} - ${registration.jadwalWawancara.waktuSelesai} WIB)`
        : (step3Skipped ? 'Tahap dilewati.' : (step3Current ? 'Jadwal wawancara sedang disiapkan panitia.' : 'Menunggu tahap administrasi.')),
      date: registration.jadwalWawancara?.createdAt ? formatDate(registration.jadwalWawancara.createdAt) : null,
      status: step3Skipped ? 'skipped' : (step3Done ? 'done' : (step3Current ? 'current' : 'pending')),
    },
    {
      id: 4,
      title: 'Pelaksanaan Wawancara',
      desc: step4Done
        ? 'Sesi wawancara telah selesai dilaksanakan.'
        : (step4Skipped ? 'Tahap dilewati.' : (step4Current ? 'Siapkan diri untuk wawancara sesuai jadwal.' : 'Belum dilaksanakan.')),
      date: registration.jadwalWawancara?.updatedAt && step4Done ? formatDate(registration.jadwalWawancara.updatedAt) : null,
      status: step4Skipped ? 'skipped' : (step4Done ? 'done' : (step4Current ? 'current' : 'pending')),
    },
    {
      id: 5,
      title: 'Pengumuman Hasil Seleksi',
      desc: isPublished
        ? (isLolosAkhir ? 'Selamat! Anda dinyatakan Lolos Seleksi Akhir.' : 'Terima kasih, Anda belum berhasil lolos pada periode ini.')
        : 'Keputusan akhir masih diproses dan akan diumumkan panitia UK-PSM.',
      date: isPublished && registration.pengumuman?.tanggalPublikasi ? formatDate(registration.pengumuman.tanggalPublikasi) : null,
      status: step5Failed ? 'failed' : (step5Done ? 'done' : (step5Current ? 'current' : 'pending')),
    },
  ];

  return (
    <div className="py-2">
      <div className="relative pl-6 sm:pl-8 border-l-2 border-amber-200 space-y-6">
        {steps.map((st) => {
          let nodeIcon = <Clock size={16} className="text-gray-400" />;
          let nodeBg = 'bg-white border-2 border-gray-300 text-gray-500';

          if (st.status === 'done') {
            nodeIcon = <CheckCircle2 size={16} className="text-emerald-600" />;
            nodeBg = 'bg-emerald-50 border-2 border-emerald-500 text-emerald-700';
          } else if (st.status === 'current') {
            nodeIcon = <Clock size={16} className="text-amber-600 animate-pulse" />;
            nodeBg = 'bg-amber-100 border-2 border-amber-500 text-amber-900';
          } else if (st.status === 'failed') {
            nodeIcon = <XCircle size={16} className="text-rose-600" />;
            nodeBg = 'bg-rose-50 border-2 border-rose-500 text-rose-700';
          } else if (st.status === 'skipped') {
            nodeIcon = <XCircle size={14} className="text-gray-400" />;
            nodeBg = 'bg-gray-100 border-2 border-gray-300 text-gray-400';
          }

          return (
            <div key={st.id} className="relative group">
              {/* Dot icon */}
              <div
                className={`absolute -left-[35px] sm:-left-[43px] top-0 w-8 h-8 rounded-full flex items-center justify-center shadow-sm ${nodeBg}`}
              >
                {nodeIcon}
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <h4
                    className={`text-sm font-bold ${
                      st.status === 'current'
                        ? 'text-amber-900'
                        : st.status === 'failed'
                        ? 'text-rose-900'
                        : st.status === 'done'
                        ? 'text-gray-900'
                        : 'text-gray-500'
                    }`}
                  >
                    {st.title}
                  </h4>
                  {st.date && (
                    <span className="text-[11px] font-semibold text-gray-500 bg-gray-100 px-2 py-0.5 rounded-md">
                      {st.date}
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-600 mt-1 leading-relaxed">{st.desc}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
