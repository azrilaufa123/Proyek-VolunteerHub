// pages/RegisterPage.jsx
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, Phone, User, Users, ArrowRight, Check } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { validateRegisterForm } from '../utils/validators';

const SKILL_OPTIONS = [
  'Humas',
  'Publikasi dan Dokumentasi',
  'Acara dan Operasional',
  'Perlengkapan',
  'Konsumsi',
  'Desain Grafis',
  'Multimedia',
  'Administrasi',
  'Stage Crew',
  'Ticketing dan Registrasi Peserta',
];

export default function RegisterPage() {
  const [formData, setFormData] = useState({
    nama: '',
    email: '',
    noHp: '',
    password: '',
    konfirmasiPassword: '',
    keahlian: [],
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [loading, setLoading] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();

  function handleCheckboxChange(skill) {
    setFormData((prev) => {
      const exists = prev.keahlian.includes(skill);
      const newSkills = exists
        ? prev.keahlian.filter((s) => s !== skill)
        : [...prev.keahlian, skill];
      return { ...prev, keahlian: newSkills };
    });
    if (errors.keahlian) {
      setErrors((prev) => ({ ...prev, keahlian: null }));
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setGeneralError('');

    const validationErrors = validateRegisterForm(formData);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    setErrors({});

    setLoading(true);
    const result = await register(formData);
    setLoading(false);

    if (result.success) {
      navigate('/relawan', { replace: true });
    } else {
      setGeneralError(result.message);
    }
  }

  return (
    <div className="min-h-[calc(100vh-80px)] flex flex-col justify-center py-12 sm:px-6 lg:px-8 bg-amber-50/20">
      <div className="sm:mx-auto sm:w-full sm:max-w-xl text-center">
        <Link to="/" className="inline-flex items-center gap-2 font-black text-gray-950 text-2xl mb-3 tracking-tight">
          <div className="bg-amber-400 text-gray-950 p-2 rounded-xl shadow-sm">
            <Users size={22} />
          </div>
          <span>Volunteer<span className="text-amber-500">Hub</span></span>
        </Link>
        <h2 className="text-2xl font-black text-gray-950">Daftar Jadi Volunteer</h2>
        <p className="mt-2 text-sm text-gray-600">
          Sudah memiliki akun?{' '}
          <Link to="/masuk" className="font-bold text-amber-700 hover:text-amber-800">
            Masuk Sekarang
          </Link>
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-xl px-4 sm:px-0">
        <div className="bg-white py-8 px-6 sm:px-10 shadow-sm border border-amber-100/80 rounded-2xl">
          {generalError && (
            <div className="mb-5 p-3.5 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-xl">
              {generalError}
            </div>
          )}

          <form className="space-y-5" onSubmit={handleSubmit}>
            {/* Nama Lengkap */}
            <div>
              <label className="form-label" htmlFor="nama">
                Nama Lengkap
              </label>
              <div className="relative">
                <User size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  id="nama"
                  type="text"
                  value={formData.nama}
                  onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                  placeholder="Contoh: Muhammad Azril"
                  className="form-input pl-10"
                />
              </div>
              {errors.nama && <p className="form-error">{errors.nama}</p>}
            </div>

            {/* Email & No HP */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="form-label" htmlFor="reg-email">
                  Alamat Email
                </label>
                <div className="relative">
                  <Mail size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    id="reg-email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="nama@email.com"
                    className="form-input pl-10"
                  />
                </div>
                {errors.email && <p className="form-error">{errors.email}</p>}
              </div>

              <div>
                <label className="form-label" htmlFor="noHp">
                  Nomor HP (WhatsApp)
                </label>
                <div className="relative">
                  <Phone size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    id="noHp"
                    type="tel"
                    value={formData.noHp}
                    onChange={(e) => setFormData({ ...formData, noHp: e.target.value })}
                    placeholder="Contoh: 081234567890"
                    className="form-input pl-10"
                  />
                </div>
                {errors.noHp && <p className="form-error">{errors.noHp}</p>}
              </div>
            </div>

            {/* Password & Konfirmasi */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="form-label" htmlFor="reg-password">
                  Password
                </label>
                <div className="relative">
                  <Lock size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder="Minimal 8 karakter"
                    className="form-input pl-10 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {errors.password && <p className="form-error">{errors.password}</p>}
              </div>

              <div>
                <label className="form-label" htmlFor="konfirmasiPassword">
                  Konfirmasi Password
                </label>
                <div className="relative">
                  <Lock size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    id="konfirmasiPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={formData.konfirmasiPassword}
                    onChange={(e) => setFormData({ ...formData, konfirmasiPassword: e.target.value })}
                    placeholder="Ulangi password"
                    className="form-input pl-10 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none"
                  >
                    {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {errors.konfirmasiPassword && <p className="form-error">{errors.konfirmasiPassword}</p>}
              </div>
            </div>

            {/* Keahlian atau Minat */}
            <div>
              <label className="form-label">
                Pilih Keahlian atau Minat Volunteer (Bisa pilih lebih dari satu)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-2">
                {SKILL_OPTIONS.map((skill) => {
                  const isChecked = formData.keahlian.includes(skill);
                  return (
                    <label
                      key={skill}
                      className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-colors text-sm ${
                        isChecked
                          ? 'border-amber-400 bg-amber-50 text-amber-950 font-bold'
                          : 'border-gray-200 hover:bg-amber-50/40 text-gray-700'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => handleCheckboxChange(skill)}
                        className="rounded text-amber-500 focus:ring-amber-400 h-4 w-4"
                      />
                      <span className="flex-1">{skill}</span>
                    </label>
                  );
                })}
              </div>
              {errors.keahlian && <p className="form-error">{errors.keahlian}</p>}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full btn-primary flex justify-center items-center gap-2 py-3 mt-4"
            >
              <span>{loading ? 'Mendaftarkan...' : 'Daftar Jadi Volunteer'}</span>
              <ArrowRight size={18} />
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-gray-400 mt-6">
          Registrasi ini otomatis memberikan peran sebagai Relawan pada sistem VolunteerHub.
        </p>
      </div>
    </div>
  );
}
