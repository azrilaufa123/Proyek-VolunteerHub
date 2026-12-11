// layouts/CoordinatorLayout.jsx
import { useState } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Home, CalendarDays, Users, ClipboardList, User, LogOut, Menu, Shield, Calendar
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { label: 'Beranda', to: '/koordinator', icon: Home, exact: true },
  { label: 'Kelola Program Kerja', to: '/koordinator/kegiatan', icon: CalendarDays },
  { label: 'Data Pendaftar', to: '/koordinator/pendaftar', icon: ClipboardList },
  { label: 'Jadwal Wawancara', to: '/koordinator/jadwal-wawancara', icon: Calendar },
  { label: 'Data Relawan', to: '/koordinator/relawan', icon: Users },
  { label: 'Profil Panitia', to: '/koordinator/profil', icon: User },
];

export default function CoordinatorLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { currentUser, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  function isActive(item) {
    if (item.exact) return location.pathname === item.to;
    return location.pathname.startsWith(item.to);
  }

  const Sidebar = () => (
    <aside className="w-64 bg-gray-950 flex flex-col h-full border-r border-gray-900 select-none">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-gray-900">
        <Link to="/" className="flex items-center gap-2 font-black text-white text-lg tracking-tight">
          <div className="bg-amber-400 text-gray-950 p-1.5 rounded-xl shadow-sm">
            <Shield size={16} />
          </div>
          <span>Volunteer<span className="text-amber-400">Hub</span></span>
        </Link>
        <span className="text-amber-400/80 text-[11px] font-bold mt-1 block tracking-wider uppercase">
          Panel Panitia UK-PSM
        </span>
      </div>

      {/* User info */}
      <div className="px-5 py-4 border-b border-gray-900">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-400 text-gray-950 flex items-center justify-center font-black text-sm shadow-sm">
            {currentUser?.nama?.charAt(0)?.toUpperCase() || 'P'}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-white truncate">{currentUser?.nama}</p>
            <p className="text-xs text-amber-400 font-semibold">{currentUser?.jabatan || 'Koordinator Seleksi'}</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto scrollbar-thin">
        {navItems.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            onClick={() => setSidebarOpen(false)}
            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all duration-200 font-semibold text-xs ${
              isActive(item)
                ? 'bg-amber-400 text-gray-950 shadow-md font-bold'
                : 'text-gray-400 hover:bg-gray-900 hover:text-amber-300'
            }`}
          >
            <item.icon size={16} className="shrink-0" />
            <span className="truncate">{item.label}</span>
          </Link>
        ))}
      </nav>

      {/* Logout */}
      <div className="px-3 py-4 border-t border-gray-900">
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-4 py-3 rounded-xl text-gray-400 hover:bg-rose-950/30 hover:text-rose-400 transition-colors w-full font-semibold text-xs"
        >
          <LogOut size={16} />
          <span>Keluar</span>
        </button>
      </div>
    </aside>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-amber-50/20">
      {/* Desktop sidebar */}
      <div className="hidden lg:block flex-shrink-0">
        <div className="h-full w-64">
          <Sidebar />
        </div>
      </div>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="fixed inset-0 bg-gray-950/80 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 w-64 z-50">
            <Sidebar />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile Top Header */}
        <header className="lg:hidden flex items-center justify-between px-4 py-3 bg-gray-950 border-b border-gray-900 z-10 text-white">
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-2 text-gray-300 hover:text-white rounded-lg hover:bg-gray-800"
          >
            <Menu size={20} />
          </button>
          <Link to="/" className="font-extrabold text-white text-base">
            Volunteer<span className="text-amber-400">Hub</span>
          </Link>
          <div className="w-8 h-8 rounded-lg bg-amber-400 text-gray-950 flex items-center justify-center font-bold text-xs">
            {currentUser?.nama?.charAt(0)?.toUpperCase()}
          </div>
        </header>

        {/* Scrollable Page Body */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
