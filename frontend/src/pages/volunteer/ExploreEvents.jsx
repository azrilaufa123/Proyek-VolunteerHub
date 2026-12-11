// pages/volunteer/ExploreEvents.jsx
import { useState, useEffect, useCallback, useMemo } from 'react';
import { RotateCcw, AlertCircle } from 'lucide-react';
import EventCard from '../../components/EventCard';
import EmptyState from '../../components/EmptyState';
import SearchBar from '../../components/SearchBar';
import { getPublicEventsRequest } from '../../utils/api';

export default function ExploreEvents() {
  const [events, setEvents] = useState([]);
  const [availableLocations, setAvailableLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('Semua');
  const [selectedLokasi, setSelectedLokasi] = useState('Semua');
  const [sortBy, setSortBy] = useState('terbaru');

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 250);
    return () => clearTimeout(t);
  }, [search]);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await getPublicEventsRequest({
      search: debouncedSearch,
      status: selectedStatus,
      lokasi: selectedLokasi,
      sort: sortBy,
    });

    if (res.ok && res.data) {
      setEvents(Array.isArray(res.data.events) ? res.data.events : []);
      setAvailableLocations(
        Array.isArray(res.data.availableLocations) ? res.data.availableLocations : []
      );
    } else {
      setEvents([]);
      setError(res.message || 'Gagal memuat daftar kegiatan dari database.');
    }
    setLoading(false);
  }, [debouncedSearch, selectedStatus, selectedLokasi, sortBy]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const lokasiList = useMemo(() => ['Semua', ...availableLocations], [availableLocations]);

  function handleReset() {
    setSearch('');
    setDebouncedSearch('');
    setSelectedStatus('Semua');
    setSelectedLokasi('Semua');
    setSortBy('terbaru');
  }

  const hasActiveFilter =
    search || selectedStatus !== 'Semua' || selectedLokasi !== 'Semua';

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="page-title">Cari Kegiatan</h1>
        <p className="text-sm text-gray-500 mt-1">
          Temukan berbagai program kerja dan kepanitiaan UK-PSM yang sedang membuka rekrutmen relawan.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-2xl border border-rose-200 bg-rose-50 text-rose-800 text-xs font-semibold flex items-center gap-2">
          <AlertCircle size={16} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="card space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Cari berdasarkan nama kegiatan, deskripsi, atau lokasi..."
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={selectedLokasi}
              onChange={(e) => setSelectedLokasi(e.target.value)}
              className="w-full form-input py-2.5"
            >
              {lokasiList.map((lok) => (
                <option key={lok} value={lok}>
                  Lokasi: {lok}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full form-input py-2.5"
            >
              <option value="Semua">Semua Status</option>
              <option value="OPEN">Dibuka</option>
              <option value="CLOSED">Ditutup</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-100 text-sm">
          <div className="flex items-center gap-3">
            <span className="text-gray-500 text-xs font-semibold">Urutkan:</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSortBy('terbaru')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  sortBy === 'terbaru'
                    ? 'bg-amber-400 text-gray-950 shadow-xs'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                Terbaru Dibuat
              </button>
              <button
                type="button"
                onClick={() => setSortBy('terdekat')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  sortBy === 'terdekat'
                    ? 'bg-amber-400 text-gray-950 shadow-xs'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                Jadwal Terdekat
              </button>
            </div>
          </div>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 text-xs text-red-600 hover:text-red-700 font-bold"
            >
              <RotateCcw size={13} />
              <span>Reset Filter</span>
            </button>
          )}
        </div>
      </div>

      {/* Result Stats */}
      <div className="flex items-center justify-between text-xs text-gray-500 px-1">
        <span>
          Menampilkan <strong className="text-gray-900">{events.length}</strong> kegiatan
        </span>
      </div>

      {/* Grid of Events */}
      {loading ? (
        <div className="card py-12 text-center text-sm text-gray-500">
          Memuat program kerja dari database...
        </div>
      ) : events.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {events.map((evt) => (
            <EventCard key={evt.id} event={evt} />
          ))}
        </div>
      ) : (
        <div className="card">
          <EmptyState
            title="Kegiatan Tidak Ditemukan"
            description="Tidak ada kegiatan yang cocok dengan kriteria pencarian atau filter yang Anda terapkan."
            action={
              hasActiveFilter ? (
                <button type="button" onClick={handleReset} className="btn-secondary text-sm">
                  Hapus Semua Filter
                </button>
              ) : null
            }
          />
        </div>
      )}
    </div>
  );
}
