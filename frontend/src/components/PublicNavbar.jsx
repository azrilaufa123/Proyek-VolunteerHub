// components/PublicNavbar.jsx
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, X, Users } from 'lucide-react';
import { useAuth, normalizeRole } from '../context/AuthContext';

export default function PublicNavbar() {
  const [open, setOpen] = useState(false);
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  const links = [
    { label: 'Beranda', to: '/' },
    { label: 'Cari Kegiatan', to: '/kegiatan' },
    { label: 'Tentang Kami', to: '/tentang' },
  ];

  function handleDashboard() {
    if (!currentUser) { navigate('/masuk'); return; }
    if (normalizeRole(currentUser.role) === 'KOORDINATOR') navigate('/koordinator');
    else navigate('/relawan');
  }

  return (
    <nav className="bg-white border-b border-gray-100 sticky top-0 z-40 shadow-sm/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 font-black text-gray-950 text-xl tracking-tight">
            <div className="bg-amber-400 text-gray-950 p-1.5 rounded-xl shadow-sm">
              <Users size={18} />
            </div>
            <span>Volunteer<span className="text-amber-500">Hub</span></span>
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-6">
            {links.map((l) => (
              <Link key={l.to} to={l.to} className="text-gray-600 hover:text-amber-600 font-semibold text-sm transition-colors">
                {l.label}
              </Link>
            ))}
          </div>

          {/* Desktop buttons */}
          <div className="hidden md:flex items-center gap-3">
            {currentUser ? (
              <button onClick={handleDashboard} className="btn-primary text-sm py-2 px-4">
                Dashboard
              </button>
            ) : (
              <>
                <Link to="/masuk" className="text-gray-700 hover:text-amber-600 font-semibold text-sm transition-colors px-3 py-2">
                  Masuk
                </Link>
                <Link to="/daftar" className="btn-primary text-sm py-2 px-4">
                  Daftar Jadi Volunteer
                </Link>
              </>
            )}
          </div>

          {/* Mobile menu button */}
          <button onClick={() => setOpen(!open)} className="md:hidden p-2 rounded-lg text-gray-600 hover:bg-amber-50">
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="md:hidden bg-white border-t border-gray-100 px-4 py-4 space-y-2">
          {links.map((l) => (
            <Link
              key={l.to} to={l.to}
              className="block px-3 py-2 rounded-lg text-gray-700 hover:bg-amber-50 font-medium text-sm"
              onClick={() => setOpen(false)}
            >
              {l.label}
            </Link>
          ))}
          <div className="pt-2 border-t border-gray-100 space-y-2">
            {currentUser ? (
              <button onClick={() => { handleDashboard(); setOpen(false); }} className="w-full btn-primary text-sm py-2.5">
                Dashboard
              </button>
            ) : (
              <>
                <Link to="/masuk" className="block px-3 py-2 rounded-lg text-gray-700 hover:bg-amber-50 font-medium text-sm" onClick={() => setOpen(false)}>
                  Masuk
                </Link>
                <Link to="/daftar" className="block btn-primary text-sm py-2.5 text-center" onClick={() => setOpen(false)}>
                  Daftar Jadi Volunteer
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
