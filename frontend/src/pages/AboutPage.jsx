// pages/AboutPage.jsx
import { ShieldCheck, Target, HeartHandshake, Sparkles } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-12">
      <div className="text-center space-y-4">
        <span className="text-xs font-bold text-amber-700 tracking-wider uppercase">Tentang VolunteerHub</span>
        <h1 className="text-3xl sm:text-4xl font-black text-gray-950">Mewujudkan Kolaborasi & Pengalaman Nyata</h1>
        <p className="text-base text-gray-600 max-w-2xl mx-auto leading-relaxed">
          VolunteerHub adalah platform digital yang mempertemukan mahasiswa, relawan bersemangat, dan koordinator kegiatan kampus maupun industri kreatif musik.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-3 hover:border-amber-200 transition-colors">
          <div className="w-12 h-12 bg-amber-100 text-amber-900 rounded-xl flex items-center justify-center border border-amber-200">
            <Target size={24} />
          </div>
          <h3 className="font-bold text-gray-900 text-lg">Misi Kami</h3>
          <p className="text-sm text-gray-600 leading-relaxed">
            Memudahkan generasi muda mendapatkan kesempatan belajar, berjejaring, dan mengasah soft-skills melalui kegiatan volunteer yang bermakna.
          </p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-3 hover:border-amber-200 transition-colors">
          <div className="w-12 h-12 bg-amber-100 text-amber-900 rounded-xl flex items-center justify-center border border-amber-200">
            <HeartHandshake size={24} />
          </div>
          <h3 className="font-bold text-gray-900 text-lg">Bagi Koordinator</h3>
          <p className="text-sm text-gray-600 leading-relaxed">
            Menyediakan manajemen rekrutmen terpadu, seleksi transparan, dan pencatatan partisipasi relawan secara terstruktur.
          </p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-3 hover:border-amber-200 transition-colors">
          <div className="w-12 h-12 bg-amber-100 text-amber-900 rounded-xl flex items-center justify-center border border-amber-200">
            <ShieldCheck size={24} />
          </div>
          <h3 className="font-bold text-gray-900 text-lg">Transparan & Terpercaya</h3>
          <p className="text-sm text-gray-600 leading-relaxed">
            Semua proses seleksi, status pendaftaran, dan histori keterlibatan terekam jelas demi kenyamanan bersama.
          </p>
        </div>
      </div>


    </div>
  );
}
