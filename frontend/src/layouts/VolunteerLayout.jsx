// layouts/VolunteerLayout.jsx
import { useState } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Home, Search, ClipboardList, History, User, LogOut, Users, Menu, X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { label: 'Beranda', to: '/relawan', icon: Home, exact: true },
  { label: 'Cari Kegiatan', to: '/relawan/cari-kegiatan', icon: Search },
  { label: 'Pendaftaran Saya', to: '/relawan/pendaftaran', icon: ClipboardList },
  { label: 'Riwayat Kegiatan', to: '/relawan/riwayat', icon: History },
  { label: 'Profil Saya', to: '/relawan/profil', icon: User },
];

export default function VolunteerLayout() {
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
    <aside className="w-64 bg-white border-r border-gray-100 flex flex-col h-full">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-gray-100">
        <Link to="/" className="flex items-center gap-2 font-black text-gray-950 text-lg tracking-tight">
          <div className="bg-amber-400 text-gray-950 p-1.5 rounded-xl shadow-sm">
            <Users size={16} />
          </div>
          <span>Volunteer<span className="text-amber-500">Hub</span></span>
        </Link>
      </div>

      {/* User info */}
      <div className="px-5 py-4 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-950 flex items-center justify-center font-black text-sm border border-amber-200">
            {currentUser?.nama?.charAt(0)?.toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-gray-900 truncate">{currentUser?.nama}</p>
            <p className="text-xs text-amber-600 font-semibold">Relawan</p>
          </div>
        </div>
      </div>

      {/* Nav links */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            onClick={() => setSidebarOpen(false)}
            className={`sidebar-link ${isActive(item) ? 'active' : ''}`}
          >
            <item.icon size={18} />
            <span>{item.label}</span>
          </Link>
        ))}
      </nav>

      {/* Logout */}
      <div className="px-3 py-4 border-t border-gray-100">
        <button
          onClick={handleLogout}
          className="sidebar-link w-full text-red-600 hover:bg-red-50 hover:text-red-700"
        >
          <LogOut size={18} />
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
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <div className="relative z-10 w-64 h-full">
            <Sidebar />
          </div>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="bg-white border-b border-gray-100 px-4 h-14 flex items-center justify-between lg:justify-end shadow-sm/50">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 rounded-lg text-gray-600 hover:bg-amber-50"
          >
            <Menu size={22} />
          </button>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <span>Hai, <strong className="text-gray-900">{currentUser?.nama?.split(' ')[0]}</strong></span>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
