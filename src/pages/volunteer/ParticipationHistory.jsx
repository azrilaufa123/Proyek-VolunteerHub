// pages/volunteer/ParticipationHistory.jsx
import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { History, Calendar, MapPin, Award, CheckCircle, AlertCircle } from 'lucide-react';
import EmptyState from '../../components/EmptyState';
import { useAuth } from '../../context/AuthContext';
import { formatDate } from '../../utils/dateHelpers';
import { getVolunteerHistoryRequest } from '../../utils/api';

export default function ParticipationHistory() {
  const { logout } = useAuth();

  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await getVolunteerHistoryRequest();

    if (res.status === 401 || res.status === 403) {
      setLoading(false);
      logout();
      return;
    }

    if (res.ok && Array.isArray(res.data)) {
      setHistory(res.data);
    } else {
      setHistory([]);
      setError(res.message || 'Gagal memuat riwayat kegiatan dari database.');
    }
    setLoading(false);
  }, [logout]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="page-title">Riwayat Kegiatan</h1>
        <p className="text-sm text-gray-500 mt-1">
          Daftar program kerja volunteer yang telah menerima Anda secara resmi berdasarkan pengumuman panitia.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-2xl border border-rose-200 bg-rose-50 text-rose-800 text-xs font-semibold flex items-center gap-2">
          <AlertCircle size={16} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="card py-12 text-center text-sm text-gray-500">
          Memuat riwayat kegiatan dari database...
        </div>
      ) : history.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {history.map((reg) => (
            <div
              key={reg.id}
              className="card p-6 border-l-4 border-l-amber-500 hover:border-amber-400 flex flex-col justify-between space-y-4 shadow-sm"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-200">
                    UK-PSM
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                    <CheckCircle size={13} />
                    <span>{reg.participationStatus || 'Diterima'}</span>
                  </span>
                </div>

                <h3 className="font-black text-gray-950 text-lg">
                  {reg.event?.title || 'Kegiatan UK-PSM'}
                </h3>

                <div className="space-y-1.5 text-xs text-gray-600 font-medium">
                  <div className="flex items-center gap-2">
                    <Calendar size={14} className="text-amber-600 flex-shrink-0" />
                    <span>Pelaksanaan: {reg.event ? formatDate(reg.event.eventDate) : '-'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin size={14} className="text-amber-600 flex-shrink-0" />
                    <span>Lokasi: {reg.event?.location || '-'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Award size={14} className="text-amber-600 flex-shrink-0" />
                    <span>
                      Divisi Bertugas: <strong className="text-gray-900">{reg.division || 'Umum'}</strong>
                    </span>
                  </div>
                </div>

                {reg.finalNotes && (
                  <div className="p-3 bg-amber-50/50 rounded-xl text-xs text-gray-700 border border-amber-200/60">
                    <p className="font-bold text-gray-900 mb-0.5">Catatan Panitia:</p>
                    <p className="italic">"{reg.finalNotes}"</p>
                  </div>
                )}
              </div>

              {reg.event && (
                <div className="pt-2 border-t border-gray-100">
                  <Link
                    to={`/kegiatan/${reg.event.id}`}
                    className="text-xs text-amber-700 hover:text-amber-900 font-bold"
                  >
                    Lihat Halaman Acara &rarr;
                  </Link>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="card">
          <EmptyState
            icon={History}
            title="Belum Ada Riwayat Kegiatan"
            description="Riwayat kegiatan akan tampil di sini setelah Anda dinyatakan Lolos Seleksi Akhir dan pengumuman telah dipublikasikan oleh koordinator."
            action={
              <Link to="/relawan/cari-kegiatan" className="btn-primary text-xs">
                Mulai Ikuti Kegiatan
              </Link>
            }
          />
        </div>
      )}
    </div>
  );
}
