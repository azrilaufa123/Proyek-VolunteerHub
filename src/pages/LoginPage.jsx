// pages/LoginPage.jsx
import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, Users, ArrowRight, Info } from 'lucide-react';
import { useAuth, normalizeRole } from '../context/AuthContext';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Redirect target if previously navigated from protected action
  const from = location.state?.from?.pathname || null;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!email || !password) {
      setError('Email dan password wajib diisi.');
      return;
    }

    setLoading(true);
    const result = await login(email, password);
    setLoading(false);

    if (result.success) {
      const role = normalizeRole(result.user?.role);
      if (from && !(role === 'RELAWAN' && from.startsWith('/koordinator')) && !(role === 'KOORDINATOR' && from.startsWith('/relawan'))) {
        navigate(from, { replace: true });
      } else if (role === 'KOORDINATOR') {
        navigate('/koordinator', { replace: true });
      } else {
        navigate('/relawan', { replace: true });
      }
    } else {
      setError(result.message);
    }
  }

  // Helper cepat untuk demo
  function fillDemo(userEmail, userPass) {
    setEmail(userEmail);
    setPassword(userPass);
    setError('');
  }

  return (
    <div className="min-h-[calc(100vh-80px)] flex flex-col justify-center py-12 sm:px-6 lg:px-8 bg-amber-50/20">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link to="/" className="inline-flex items-center gap-2 font-black text-gray-950 text-2xl mb-3 tracking-tight">
          <div className="bg-amber-400 text-gray-950 p-2 rounded-xl shadow-sm">
            <Users size={22} />
          </div>
          <span>Volunteer<span className="text-amber-500">Hub</span></span>
        </Link>
        <h2 className="text-2xl font-black text-gray-950">Masuk ke Akun Anda</h2>
        <p className="mt-2 text-sm text-gray-600">
          Belum punya akun?{' '}
          <Link to="/daftar" className="font-bold text-amber-700 hover:text-amber-800">
            Daftar Jadi Volunteer
          </Link>
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="bg-white py-8 px-6 sm:px-10 shadow-sm border border-amber-100/80 rounded-2xl">
          {error && (
            <div className="mb-5 p-3.5 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-xl flex items-start gap-2.5">
              <span className="font-medium text-xs mt-0.5">•</span>
              <span>{error}</span>
            </div>
          )}

          <form className="space-y-5" onSubmit={handleSubmit}>
            <div>
              <label className="form-label" htmlFor="email">
                Alamat Email
              </label>
              <div className="relative">
                <Mail size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="form-input pl-10"
                />
              </div>
            </div>

            <div>
              <label className="form-label" htmlFor="password">
                Password
              </label>
              <div className="relative">
                <Lock size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  className="form-input pl-10 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none"
                  aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full btn-primary flex justify-center items-center gap-2 py-3 mt-2"
            >
              <span>{loading ? 'Memproses...' : 'Masuk'}</span>
              <ArrowRight size={18} />
            </button>
          </form>

          {/* Quick Demo Credentials Box */}
          <div className="mt-8 pt-6 border-t border-gray-100">
            <div className="flex items-center gap-1.5 text-xs font-bold text-gray-700 uppercase tracking-wider mb-3">
              <Info size={14} className="text-amber-600" />
              <span>Akun Demo untuk Pengujian</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => fillDemo('relawan@volunteerhub.id', 'relawan123')}
                className="p-2.5 text-left border border-amber-200 hover:border-amber-400 hover:bg-amber-50/50 rounded-xl transition-colors"
              >
                <p className="font-bold text-gray-800">Demo Relawan</p>
                <p className="text-gray-500 truncate mt-0.5">relawan@volunteerhub.id</p>
                <span className="text-[10px] text-amber-700 font-bold block mt-1">Gunakan Akun</span>
              </button>
              <button
                type="button"
                onClick={() => fillDemo('koordinator@volunteerhub.id', 'koordinator123')}
                className="p-2.5 text-left border border-amber-200 hover:border-amber-400 hover:bg-amber-50/50 rounded-xl transition-colors"
              >
                <p className="font-bold text-gray-800">Demo Koordinator</p>
                <p className="text-gray-500 truncate mt-0.5">koordinator@volunteerhub.id</p>
                <span className="text-[10px] text-amber-700 font-bold block mt-1">Gunakan Akun</span>
              </button>
            </div>
          </div>
        </div>

        <p className="text-center text-xs text-gray-400 mt-6">
          Autentikasi ini berjalan secara lokal untuk demonstrasi prototipe frontend.
        </p>
      </div>
    </div>
  );
}
