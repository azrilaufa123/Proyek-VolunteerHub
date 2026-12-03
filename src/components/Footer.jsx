// components/Footer.jsx
import { Link } from 'react-router-dom';
import { Users, Mail, Phone, MapPin } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-gray-950 text-white mt-16 border-t border-amber-500/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-2 font-black text-white text-xl mb-3 tracking-tight">
              <div className="bg-amber-400 text-gray-950 p-1.5 rounded-xl shadow-sm">
                <Users size={18} />
              </div>
              <span>Volunteer<span className="text-amber-400">Hub</span></span>
            </div>
            <p className="text-gray-400 text-sm leading-relaxed">
              Platform digital untuk pendaftaran volunteer di konser, festival, dan berbagai kegiatan kampus. Jadilah bagian dari momen yang tak terlupakan.
            </p>
          </div>

          {/* Nav */}
          <div>
            <h4 className="font-bold text-amber-400 mb-4 text-sm tracking-wider uppercase">Navigasi</h4>
            <ul className="space-y-2 text-sm text-gray-300">
              <li><Link to="/" className="hover:text-amber-400 transition-colors">Beranda</Link></li>
              <li><Link to="/kegiatan" className="hover:text-amber-400 transition-colors">Cari Kegiatan</Link></li>
              <li><Link to="/tentang" className="hover:text-amber-400 transition-colors">Tentang Kami</Link></li>
              <li><Link to="/masuk" className="hover:text-amber-400 transition-colors">Masuk</Link></li>
              <li><Link to="/daftar" className="hover:text-amber-400 transition-colors">Daftar Jadi Volunteer</Link></li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-bold text-amber-400 mb-4 text-sm tracking-wider uppercase">Kontak</h4>
            <ul className="space-y-3 text-sm text-gray-300">
              <li className="flex items-center gap-2">
                <Mail size={15} className="text-amber-400 flex-shrink-0" />
                <span>info@volunteerhub.id</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone size={15} className="text-amber-400 flex-shrink-0" />
                <span>(021) 1234-5678</span>
              </li>
              <li className="flex items-center gap-2">
                <MapPin size={15} className="text-amber-400 flex-shrink-0" />
                <span>Surabaya, Indonesia</span>
              </li>
            </ul>
          </div>
        </div>


      </div>
    </footer>
  );
}
