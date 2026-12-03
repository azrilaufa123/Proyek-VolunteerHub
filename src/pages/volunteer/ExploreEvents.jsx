// pages/volunteer/ExploreEvents.jsx
import { useState, useMemo } from 'react';
import { Calendar, Filter, RotateCcw, Search } from 'lucide-react';
import EventCard from '../../components/EventCard';
import EmptyState from '../../components/EmptyState';
import SearchBar from '../../components/SearchBar';
import { useVolunteerData } from '../../context/VolunteerDataContext';

export default function ExploreEvents() {
  const { events } = useVolunteerData();
  const allEvents = events();

  const [search, setSearch] = useState('');
  const [selectedKategori, setSelectedKategori] = useState('Semua');
  const [selectedStatus, setSelectedStatus] = useState('Semua');
  const [selectedLokasi, setSelectedLokasi] = useState('Semua');
  const [sortBy, setSortBy] = useState('terbaru');

  // Ambil opsi kategori dan lokasi yang unik
  const kategoriList = useMemo(() => {
    const list = Array.from(new Set(allEvents.map((e) => e.kategori)));
    return ['Semua', ...list];
  }, [allEvents]);

  const lokasiList = useMemo(() => {
    const list = Array.from(new Set(allEvents.map((e) => e.lokasi.split(',')[1]?.trim() || e.lokasi)));
    return ['Semua', ...list];
  }, [allEvents]);

  // Filter and sort
  const filteredEvents = useMemo(() => {
    return allEvents
      .filter((evt) => {
        const matchSearch =
          evt.nama.toLowerCase().includes(search.toLowerCase()) ||
          evt.deskripsi.toLowerCase().includes(search.toLowerCase()) ||
          evt.lokasi.toLowerCase().includes(search.toLowerCase());

        const matchKategori = selectedKategori === 'Semua' || evt.kategori === selectedKategori;
        const matchStatus = selectedStatus === 'Semua' || evt.status === selectedStatus;
        const matchLokasi =
          selectedLokasi === 'Semua' || evt.lokasi.toLowerCase().includes(selectedLokasi.toLowerCase());

        return matchSearch && matchKategori && matchStatus && matchLokasi;
      })
      .sort((a, b) => {
        if (sortBy === 'terdekat') {
          return new Date(a.tanggalMulai) - new Date(b.tanggalMulai);
        }
        return new Date(b.createdAt || b.tanggalMulai) - new Date(a.createdAt || a.tanggalMulai);
      });
  }, [allEvents, search, selectedKategori, selectedStatus, selectedLokasi, sortBy]);

  function handleReset() {
    setSearch('');
    setSelectedKategori('Semua');
    setSelectedStatus('Semua');
    setSelectedLokasi('Semua');
    setSortBy('terbaru');
  }

  const hasActiveFilter =
    search || selectedKategori !== 'Semua' || selectedStatus !== 'Semua' || selectedLokasi !== 'Semua';

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="page-title">Cari Kegiatan</h1>
        <p className="text-sm text-gray-500 mt-1">
          Temukan berbagai kegiatan konser, festival kampus, dan acara sosial yang sedang membuka rekrutmen relawan.
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div className="card space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Cari berdasarkan nama kegiatan, deskripsi, atau kota..."
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={selectedKategori}
              onChange={(e) => setSelectedKategori(e.target.value)}
              className="w-full form-input py-2.5"
            >
              {kategoriList.map((kat) => (
                <option key={kat} value={kat}>
                  Kategori: {kat}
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
              <option value="Dibuka">Dibuka</option>
              <option value="Ditutup">Ditutup</option>
              <option value="Berlangsung">Berlangsung</option>
              <option value="Selesai">Selesai</option>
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
                  sortBy === 'terbaru' ? 'bg-amber-400 text-gray-950 shadow-xs' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                Terbaru Dibuat
              </button>
              <button
                type="button"
                onClick={() => setSortBy('terdekat')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  sortBy === 'terdekat' ? 'bg-amber-400 text-gray-950 shadow-xs' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                Jadwal Terdekat
              </button>
            </div>
          </div>

          {hasActiveFilter && (
            <button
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
        <span>Menampilkan <strong className="text-gray-900">{filteredEvents.length}</strong> kegiatan</span>
      </div>

      {/* Grid of Events */}
      {filteredEvents.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredEvents.map((evt) => (
            <EventCard key={evt.id} event={evt} />
          ))}
        </div>
      ) : (
        <div className="card">
          <EmptyState
            title="Kegiatan Tidak Ditemukan"
            description="Tidak ada kegiatan yang cocok dengan kriteria pencarian atau filter yang Anda terapkan."
            action={
              <button onClick={handleReset} className="btn-secondary text-sm">
                Hapus Semua Filter
              </button>
            }
          />
        </div>
      )}
    </div>
  );
}
