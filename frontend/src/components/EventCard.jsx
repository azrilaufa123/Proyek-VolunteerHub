// components/EventCard.jsx
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Users, Clock } from 'lucide-react';
import StatusBadge from './StatusBadge';
import { formatDate } from '../utils/dateHelpers';

const FALLBACK_POSTER =
  'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&q=80';

export default function EventCard({ event }) {
  const title = event.title || event.nama || 'Program Kerja';
  const description = event.description || event.deskripsi || '';
  const location = event.location || event.lokasi || '-';
  const eventDate = event.eventDate || event.tanggalMulai;
  const quota = event.quota ?? event.kuota ?? 0;
  const accepted = event.acceptedRegistrations ?? 0;
  const isOpen = event.status === 'OPEN' || event.status === 'Dibuka';
  const poster = event.poster || FALLBACK_POSTER;

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md hover:border-amber-200 transition-all duration-200 flex flex-col group">
      {/* Poster */}
      <div className="relative h-44 overflow-hidden bg-gray-100">
        <img
          src={poster}
          alt={`Poster ${title}`}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          onError={(e) => {
            e.currentTarget.src = FALLBACK_POSTER;
          }}
        />
        <div className="absolute top-3 left-3">
          <StatusBadge status={event.status} />
        </div>
        <div className="absolute top-3 right-3 bg-gray-950/80 backdrop-blur-sm text-amber-400 text-xs font-bold px-2.5 py-1 rounded-full border border-amber-400/30">
          UK-PSM
        </div>
      </div>

      {/* Content */}
      <div className="p-5 flex-1 flex flex-col">
        <h3 className="font-extrabold text-gray-900 text-base mb-2 line-clamp-2 leading-snug group-hover:text-amber-700 transition-colors">
          {title}
        </h3>
        <p className="text-gray-500 text-xs mb-3 line-clamp-2">{description}</p>

        <div className="space-y-1.5 mb-4 flex-1">
          <div className="flex items-center gap-2 text-xs text-gray-600">
            <Calendar size={13} className="text-amber-500 flex-shrink-0" />
            <span>{formatDate(eventDate)}</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-600">
            <MapPin size={13} className="text-amber-500 flex-shrink-0" />
            <span className="line-clamp-1">{location}</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-600">
            <Users size={13} className="text-amber-500 flex-shrink-0" />
            <span>
              Kuota {accepted}/{quota} relawan
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-600">
            <Clock
              size={13}
              className={isOpen ? 'text-emerald-600 flex-shrink-0' : 'text-rose-500 flex-shrink-0'}
            />
            <span className={isOpen ? 'text-emerald-700 font-medium' : 'text-rose-600 font-medium'}>
              Rekrutmen: {isOpen ? 'Sedang Dibuka' : 'Sudah Ditutup'}
            </span>
          </div>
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
