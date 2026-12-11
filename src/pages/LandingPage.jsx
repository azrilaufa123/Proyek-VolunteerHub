// pages/LandingPage.jsx
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, ArrowRight, Sparkles } from 'lucide-react';
import EventCard from '../components/EventCard';
import { useAuth } from '../context/AuthContext';
import { getPublicEventsRequest } from '../utils/api';

export default function LandingPage() {
  const { currentUser } = useAuth();
  const [featuredEvents, setFeaturedEvents] = useState([]);
  const [stats, setStats] = useState({
    totalKegiatan: 0,
    totalRelawan: 0,
    kegiatanSelesai: 0,
  });

  useEffect(() => {
    let active = true;
    getPublicEventsRequest({ sort: 'terbaru' }).then((res) => {
      if (!active) return;
      if (res.ok && res.data) {
        const list = Array.isArray(res.data.events) ? res.data.events : [];
        setFeaturedEvents(list.slice(0, 6));
        if (res.data.stats) setStats(res.data.stats);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-16 lg:space-y-24">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-amber-100/40 via-amber-50/20 to-white pt-8 pb-12 lg:pt-16 lg:pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Column - Text */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-100 text-amber-900 text-xs font-bold tracking-wide border border-amber-300">
                <Sparkles size={14} className="text-amber-600" />
                <span>Platform Relawan Kampus & Acara Musik Terpercaya</span>
              </div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-gray-950 tracking-tight leading-[1.15]">
                Jadi Bagian dari Momen yang <span className="text-amber-500">Tak Terlupakan</span>
              </h1>
              <p className="text-base sm:text-lg text-gray-700 leading-relaxed max-w-2xl font-normal">
                Temukan kesempatan menjadi volunteer di konser, festival, dan berbagai kegiatan kampus. Kembangkan kemampuanmu, tambah pengalaman, dan ciptakan kenangan bersama tim yang inspiratif.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  to="/kegiatan"
                  className="btn-primary flex items-center gap-2 text-base px-6 py-3 shadow-md hover:shadow-lg"
                >
                  <Calendar size={18} />
                  <span>Cari Kegiatan</span>
                </Link>
                {!currentUser && (
                  <Link
                    to="/daftar"
                    className="btn-secondary flex items-center gap-2 text-base px-6 py-3 shadow-sm hover:bg-amber-50"
                  >
                    <span>Gabung Jadi Volunteer</span>
                    <ArrowRight size={18} />
                  </Link>
                )}
              </div>
            </div>

            {/* Right Column - Visual Hero */}
            <div className="lg:col-span-5 relative">
              <div className="relative mx-auto max-w-md lg:max-w-none">
                <div className="relative rounded-3xl overflow-hidden shadow-2xl border-4 border-amber-300 bg-gray-100 aspect-[4/3] lg:aspect-[5/4]">
                  <img
                    src="https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1000&q=80"
                    alt="Konser dan Festival Musik"
                    className="w-full h-full object-cover transform hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-gray-950/80 via-transparent to-transparent flex items-end p-6">
                    <div className="text-white space-y-1">
                      <p className="text-xs font-bold tracking-wider uppercase text-amber-400">Pengalaman Nyata</p>
                      <h3 className="text-lg font-bold">Kepanitiaan & Tim Panggung</h3>
                      <p className="text-xs text-gray-300">Terlibat langsung di balik layar acara-acara bergengsi.</p>
                    </div>
                  </div>
                </div>


              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Statistik Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-3xl p-8 lg:p-10 shadow-sm border border-amber-100">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 divide-y md:divide-y-0 md:divide-x divide-gray-100 text-center">
            <div className="pt-4 md:pt-0">
              <p className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-1">Jumlah Kegiatan</p>
              <p className="text-4xl lg:text-5xl font-black text-gray-900">{stats.totalKegiatan}</p>
              <p className="text-xs text-amber-700 font-semibold mt-1">Kegiatan terselenggara dan aktif</p>
            </div>
            <div className="pt-6 md:pt-0 md:px-6">
              <p className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-1">Total Relawan</p>
              <p className="text-4xl lg:text-5xl font-black text-gray-900">{stats.totalRelawan}</p>
              <p className="text-xs text-amber-700 font-semibold mt-1">Anggota relawan terdaftar</p>
            </div>
            <div className="pt-6 md:pt-0 md:px-6">
              <p className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-1">Kegiatan Terlaksana</p>
              <p className="text-4xl lg:text-5xl font-black text-gray-900">{stats.kegiatanSelesai}</p>
              <p className="text-xs text-amber-700 font-semibold mt-1">Sukses diselesaikan bersama</p>
            </div>
          </div>
        </div>
      </section>

      {/* Kegiatan Pilihan Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-8">
          <div>
            <span className="text-xs font-bold text-amber-700 tracking-wider uppercase mb-1 block">Rekomendasi Terkini</span>
            <h2 className="text-2xl sm:text-3xl font-black text-gray-950">Kegiatan Pilihan</h2>
            <p className="text-sm text-gray-600 mt-1">Temukan kegiatan yang sesuai dengan minat dan keterampilanmu.</p>
          </div>
          <Link
            to="/kegiatan"
            className="text-amber-700 hover:text-amber-900 font-bold text-sm flex items-center gap-1 group"
          >
            <span>Lihat Semua Kegiatan</span>
            <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredEvents.map((evt) => (
            <EventCard key={evt.id} event={evt} />
          ))}
        </div>
      </section>

      {/* Cara Bergabung Section */}
      <section className="bg-amber-50/40 py-16 lg:py-20 border-y border-amber-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold text-amber-700 tracking-wider uppercase mb-1 block">Langkah Mudah</span>
            <h2 className="text-2xl sm:text-3xl font-black text-gray-950">Cara Bergabung</h2>
            <p className="text-sm text-gray-600 mt-2">Hanya dengan tiga langkah praktis untuk mulai berkontribusi dalam kegiatan impianmu.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-amber-100 flex flex-col items-center text-center">
              <div className="w-14 h-14 bg-amber-100 text-amber-900 rounded-2xl flex items-center justify-center font-black text-xl mb-6 shadow-xs border border-amber-200">
                1
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">Temukan Kegiatan</h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                Jelajahi berbagai pilihan konser, festival kampus, seminar, dan acara sosial yang membuka rekrutmen.
              </p>
            </div>

            <div className="bg-white p-8 rounded-2xl shadow-sm border border-amber-100 flex flex-col items-center text-center">
              <div className="w-14 h-14 bg-amber-100 text-amber-900 rounded-2xl flex items-center justify-center font-black text-xl mb-6 shadow-xs border border-amber-200">
                2
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">Ajukan Pendaftaran</h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                Pilih peran yang kamu minati dan ajukan diri secara mudah melalui platform VolunteerHub.
              </p>
            </div>

            <div className="bg-white p-8 rounded-2xl shadow-sm border border-amber-100 flex flex-col items-center text-center">
              <div className="w-14 h-14 bg-amber-100 text-amber-900 rounded-2xl flex items-center justify-center font-black text-xl mb-6 shadow-xs border border-amber-200">
                3
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">Pantau Hasil Seleksi</h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                Dapatkan notifikasi dan pantau status kelolosanmu langsung melalui dashboard relawan.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
        <div className="bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 rounded-3xl p-8 sm:p-12 text-gray-950 text-center relative overflow-hidden shadow-xl border border-amber-300">
          <div className="relative z-10 max-w-2xl mx-auto space-y-4">
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-gray-950">Siap Terlibat dalam Momen Seru?</h2>
            <p className="text-gray-900 text-sm sm:text-base leading-relaxed font-medium">
              Bergabunglah dengan ribuan relawan lainnya untuk menciptakan kegiatan yang berkesan dan menambah portofolio nyata.
            </p>
            <div className="pt-4 flex flex-wrap justify-center gap-4">
              <Link to="/daftar" className="bg-gray-950 text-white hover:bg-gray-900 font-bold px-6 py-3 rounded-xl transition-all shadow-md">
                Daftar Jadi Volunteer
              </Link>
              <Link to="/kegiatan" className="bg-white/90 hover:bg-white text-gray-950 font-bold px-6 py-3 rounded-xl transition-all shadow-sm">
                Jelajahi Kegiatan
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
