// pages/NotFoundPage.jsx
import { Link } from 'react-router-dom';
import { HelpCircle, ArrowLeft } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-4 py-16">
      <div className="w-16 h-16 bg-amber-100 text-amber-900 rounded-2xl flex items-center justify-center mb-6 border border-amber-200">
        <HelpCircle size={32} />
      </div>
      <h1 className="text-4xl font-black text-gray-950 mb-2">404</h1>
      <h2 className="text-xl font-bold text-gray-800 mb-2">Halaman Tidak Ditemukan</h2>
      <p className="text-sm text-gray-500 max-w-md mb-8 leading-relaxed">
        Maaf, halaman yang Anda cari tidak dapat ditemukan atau mungkin telah dipindahkan.
      </p>
      <Link to="/" className="btn-primary inline-flex items-center gap-2">
        <ArrowLeft size={16} />
        <span>Kembali ke Beranda</span>
      </Link>
    </div>
  );
}
