// components/EventCard.jsx
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Users, Clock } from 'lucide-react';
import StatusBadge from './StatusBadge';
import { formatDate, formatSisaHari, isPendaftaranTerbuka } from '../utils/dateHelpers';

export default function EventCard({ event }) {
  const terbuka = isPendaftaranTerbuka(event);
  const sisaHari = event.batasAkhirPendaftaran ? formatSisaHari(event.batasAkhirPendaftaran) : '';

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md hover:border-amber-200 transition-all duration-200 flex flex-col group">
      {/* Poster */}
      <div className="relative h-44 overflow-hidden bg-gray-100">
        <img
          src={event.poster}
          alt={`Poster ${event.nama}`}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&q=80'; }}
        />
        <div className="absolute top-3 left-3">
          <StatusBadge status={event.status} />
        </div>
        <div className="absolute top-3 right-3 bg-gray-950/80 backdrop-blur-sm text-amber-400 text-xs font-bold px-2.5 py-1 rounded-full border border-amber-400/30">
          {event.kategori}
        </div>
      </div>

      {/* Content */}
      <div className="p-5 flex-1 flex flex-col">
        <h3 className="font-extrabold text-gray-900 text-base mb-2 line-clamp-2 leading-snug group-hover:text-amber-700 transition-colors">
          {event.nama}
        </h3>
        <p className="text-gray-500 text-xs mb-3 line-clamp-2">{event.deskripsi}</p>

        <div className="space-y-1.5 mb-4 flex-1">
          <div className="flex items-center gap-2 text-xs text-gray-600">
            <Calendar size={13} className="text-amber-500 flex-shrink-0" />
            <span>{formatDate(event.tanggalMulai)}</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-600">
            <MapPin size={13} className="text-amber-500 flex-shrink-0" />
            <span className="line-clamp-1">{event.lokasi}</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-600">
            <Users size={13} className="text-amber-500 flex-shrink-0" />
            <span>Kuota {event.kuota} relawan</span>
          </div>
          {event.batasAkhirPendaftaran && (
            <div className="flex items-center gap-2 text-xs text-gray-600">
              <Clock size={13} className={terbuka ? 'text-emerald-600 flex-shrink-0' : 'text-rose-500 flex-shrink-0'} />
              <span className={terbuka ? 'text-emerald-700 font-medium' : 'text-rose-600 font-medium'}>
                Daftar: {terbuka ? sisaHari : 'Sudah ditutup'}
              </span>
            </div>
          )}
        </div>

        <Link
          to={`/kegiatan/${event.id}`}
          className="btn-primary text-center text-sm block"
        >
          Lihat Detail
        </Link>
      </div>
    </div>
  );
}
