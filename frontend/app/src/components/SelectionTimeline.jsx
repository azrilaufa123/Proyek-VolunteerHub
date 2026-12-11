// components/SelectionTimeline.jsx
import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import { formatDate } from '../utils/dateHelpers';

export default function SelectionTimeline({ registration }) {
  if (!registration) return null;

  const statusLabel = registration.statusLabel || registration.statusSeleksi || '';
  const isDitolakAdm = statusLabel === 'Tidak Lolos Seleksi Administrasi';
  const isLolosAkhir = statusLabel === 'Lolos Seleksi Akhir';
  const isDitolakAkhir = statusLabel === 'Tidak Lolos Seleksi Akhir';
  const isPublished = Boolean(
    registration.announcementPublished ?? registration.pengumuman?.dipublikasikan
  );

  const sch = registration.interviewSchedule || registration.jadwalWawancara || null;
  const adminReviewedAt =
    registration.adminReviewedAt || registration.tanggalSeleksiAdministrasi || null;
  const adminNotes = registration.adminNotes || registration.catatanAdministrasi || '';
  const appliedAt = registration.appliedAt || registration.tanggalDaftar || null;
  const publishedAt =
    registration.announcementPublishedAt || registration.pengumuman?.tanggalPublikasi || null;

  const step2Current = statusLabel === 'Menunggu Seleksi Administrasi';
  const step2Failed = isDitolakAdm;
  const step2Done = !step2Current && !step2Failed;

  const step3Done = Boolean(sch);
  const step3Current =
    !step3Done && (statusLabel === 'Lolos Seleksi Administrasi' || statusLabel === 'Menunggu Wawancara');
  const step3Skipped = isDitolakAdm;

  const step4Done =
    sch?.status === 'COMPLETED' ||
    sch?.statusWawancara === 'Selesai' ||
    statusLabel === 'Wawancara Selesai' ||
    isLolosAkhir ||
    isDitolakAkhir;
  const step4Current = Boolean(sch) && !step4Done && sch?.status !== 'CANCELLED';
  const step4Skipped = isDitolakAdm || sch?.status === 'CANCELLED';

  const step5Done = isPublished && isLolosAkhir;
  const step5Failed = isPublished && isDitolakAkhir;
  const step5Current = step4Done && !isPublished;

  const scheduleMethod = sch?.method || sch?.metode || '-';
  const scheduleDate = sch?.date || sch?.tanggal || '-';
  const scheduleStart = sch?.startTime || sch?.waktuMulai || '-';
  const scheduleEnd = sch?.endTime || sch?.waktuSelesai || '';

  const steps = [
    {
      id: 1,
      title: 'Pendaftaran Volunteer',
      desc: 'Formulir dan berkas pendaftaran berhasil diajukan.',
      date: appliedAt ? formatDate(appliedAt) : null,
      status: 'done',
    },
    {
      id: 2,
      title: 'Seleksi Administrasi',
      desc: isDitolakAdm
        ? adminNotes || 'Kualifikasi belum sesuai kriteria kepanitiaan.'
        : step2Done
          ? adminNotes || 'Berkas memenuhi kualifikasi kepanitiaan UK-PSM.'
          : 'Panitia sedang memverifikasi berkas pendaftaran.',
      date: adminReviewedAt ? formatDate(adminReviewedAt) : null,
      status: step2Failed ? 'failed' : step2Done ? 'done' : step2Current ? 'current' : 'pending',
    },
    {
      id: 3,
      title: 'Penjadwalan Wawancara',
      desc: step3Done
        ? `${scheduleMethod}: ${scheduleDate} (${scheduleStart}${scheduleEnd ? ` - ${scheduleEnd}` : ''} WIB)`
        : step3Skipped
          ? 'Tahap dilewati.'
          : step3Current
            ? 'Jadwal wawancara sedang disiapkan panitia.'
            : 'Menunggu tahap administrasi.',
      date: sch?.createdAt ? formatDate(sch.createdAt) : null,
      status: step3Skipped ? 'skipped' : step3Done ? 'done' : step3Current ? 'current' : 'pending',
    },
    {
      id: 4,
      title: 'Pelaksanaan Wawancara',
      desc: step4Done
        ? 'Sesi wawancara telah selesai dilaksanakan.'
        : step4Skipped
          ? sch?.status === 'CANCELLED'
            ? 'Sesi wawancara dibatalkan.'
            : 'Tahap dilewati.'
          : step4Current
            ? 'Siapkan diri untuk wawancara sesuai jadwal.'
            : 'Belum dilaksanakan.',
      date: sch?.updatedAt && step4Done ? formatDate(sch.updatedAt) : null,
      status: step4Skipped ? 'skipped' : step4Done ? 'done' : step4Current ? 'current' : 'pending',
    },
    {
      id: 5,
      title: 'Pengumuman Hasil Seleksi',
      desc: isPublished
        ? isLolosAkhir
          ? 'Selamat! Anda dinyatakan Lolos Seleksi Akhir.'
          : 'Terima kasih, Anda belum berhasil lolos pada periode ini.'
        : 'Keputusan akhir masih diproses dan akan diumumkan panitia UK-PSM.',
      date: isPublished && publishedAt ? formatDate(publishedAt) : null,
      status: step5Failed ? 'failed' : step5Done ? 'done' : step5Current ? 'current' : 'pending',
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
