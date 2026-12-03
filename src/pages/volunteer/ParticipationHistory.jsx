// pages/volunteer/ParticipationHistory.jsx
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { History, Calendar, MapPin, Award, CheckCircle, Search } from 'lucide-react';
import EmptyState from '../../components/EmptyState';
import { useAuth } from '../../context/AuthContext';
import { useVolunteerData } from '../../context/VolunteerDataContext';
import { formatDate } from '../../utils/dateHelpers';

export default function ParticipationHistory() {
  const { currentUser } = useAuth();
  const { registrations, getEventById } = useVolunteerData();

  const allRegistrations = registrations();

  // Riwayat partisipasi: HANYA yang partisipasiSelesai === true
  const completedParticipations = useMemo(() => {
    if (!currentUser) return [];
    return allRegistrations.filter(
      (r) => r.userId === currentUser.id && r.partisipasiSelesai === true
    );
  }, [allRegistrations, currentUser]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="page-title">Riwayat Kegiatan</h1>
        <p className="text-sm text-gray-500 mt-1">
          Daftar kegiatan volunteer yang telah selesai Anda ikuti dan telah dicatat oleh koordinator.
        </p>
      </div>

      {completedParticipations.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {completedParticipations.map((reg) => {
            const event = getEventById(reg.eventId);
            return (
              <div
                key={reg.id}
                className="card p-6 border-l-4 border-l-amber-500 hover:border-amber-400 flex flex-col justify-between space-y-4 shadow-sm"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-200">
                      {event?.kategori || 'Kegiatan Kampus'}
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                      <CheckCircle size={13} />
                      <span>Partisipasi Selesai</span>
                    </span>
                  </div>

                  <h3 className="font-black text-gray-950 text-lg">
                    {event?.nama || 'Kegiatan Telah Selesai'}
                  </h3>

                  <div className="space-y-1.5 text-xs text-gray-600 font-medium">
                    <div className="flex items-center gap-2">
                      <Calendar size={14} className="text-amber-600 flex-shrink-0" />
                      <span>Pelaksanaan: {event ? formatDate(event.tanggalMulai) : '-'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin size={14} className="text-amber-600 flex-shrink-0" />
                      <span>Lokasi: {event?.lokasi || '-'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Award size={14} className="text-amber-600 flex-shrink-0" />
                      <span>
                        Peran Bertugas: <strong className="text-gray-900">{reg.peranVolunteer || 'Relawan Acara'}</strong>
                      </span>
                    </div>
                  </div>

                  {reg.catatan && (
                    <div className="p-3 bg-amber-50/50 rounded-xl text-xs text-gray-700 border border-amber-200/60">
                      <p className="font-bold text-gray-900 mb-0.5">Catatan Koordinator:</p>
                      <p className="italic">"{reg.catatan}"</p>
                    </div>
                  )}
                </div>

                {event && (
                  <div className="pt-2 border-t border-gray-100">
                    <Link
                      to={`/kegiatan/${event.id}`}
                      className="text-xs text-amber-700 hover:text-amber-900 font-bold"
                    >
                      Lihat Halaman Acara &rarr;
                    </Link>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="card">
          <EmptyState
            icon={History}
            title="Belum Ada Riwayat Kegiatan"
            description="Riwayat kegiatan akan tercatat di sini setelah Anda diterima dalam suatu kegiatan dan koordinator menandai bahwa partisipasi Anda telah selesai."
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
