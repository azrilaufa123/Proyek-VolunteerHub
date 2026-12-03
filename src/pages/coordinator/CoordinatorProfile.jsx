// pages/coordinator/CoordinatorProfile.jsx
import { useState } from 'react';
import { User, Mail, Phone, CheckCircle, Save, AlertCircle, Shield } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { updateUser } from '../../utils/storage';
import { validateEmail, validatePhone } from '../../utils/validators';

export default function CoordinatorProfile() {
  const { currentUser, refreshUser } = useAuth();

  const [formData, setFormData] = useState({
    nama: currentUser?.nama || '',
    email: currentUser?.email || '',
    noHp: currentUser?.noHp || '',
  });

  const [notification, setNotification] = useState(null);
  const [errors, setErrors] = useState({});

  function handleSubmit(e) {
    e.preventDefault();
    setNotification(null);
    const newErrors = {};

    if (!formData.nama.trim()) newErrors.nama = 'Nama lengkap wajib diisi.';
    if (!formData.email.trim()) newErrors.email = 'Email wajib diisi.';
    else if (!validateEmail(formData.email)) newErrors.email = 'Format email tidak valid.';
    if (!formData.noHp.trim()) newErrors.noHp = 'Nomor HP wajib diisi.';
    else if (!validatePhone(formData.noHp)) newErrors.noHp = 'Format nomor HP tidak valid.';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    setErrors({});

    const updated = {
      ...currentUser,
      nama: formData.nama.trim(),
      email: formData.email.trim(),
      noHp: formData.noHp.trim(),
    };

    updateUser(updated);
    refreshUser();
    setNotification({
      type: 'success',
      text: 'Data profil koordinator berhasil disimpan.',
    });
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="page-title">Profil Koordinator</h1>
        <p className="text-sm text-gray-500 mt-1">
          Kelola informasi kontak dan identitas koordinator kegiatan.
        </p>
      </div>

      {notification && (
        <div
          className={`p-4 rounded-2xl border flex items-start gap-3 ${
            notification.type === 'success'
              ? 'bg-green-50 border-green-200 text-green-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          {notification.type === 'success' ? (
            <CheckCircle size={20} className="text-green-600 mt-0.5 flex-shrink-0" />
          ) : (
            <AlertCircle size={20} className="text-red-600 mt-0.5 flex-shrink-0" />
          )}
          <span className="text-sm font-medium">{notification.text}</span>
        </div>
      )}

      <div className="card">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="flex items-center gap-4 p-4 bg-amber-50/60 rounded-2xl border border-amber-200">
            <div className="w-12 h-12 bg-amber-400 text-gray-950 rounded-xl flex items-center justify-center font-bold shadow-sm">
              <Shield size={24} />
            </div>
            <div>
              <p className="font-bold text-gray-900 text-sm">{currentUser?.nama}</p>
              <p className="text-xs text-amber-800 font-bold">Peran: Koordinator Acara & Kegiatan</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* Nama Lengkap */}
            <div className="sm:col-span-2">
              <label className="form-label" htmlFor="nama">
                Nama Lengkap Koordinator
              </label>
              <div className="relative">
                <User size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  id="nama"
                  type="text"
                  value={formData.nama}
                  onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                  className="form-input pl-10"
                />
              </div>
              {errors.nama && <p className="form-error">{errors.nama}</p>}
            </div>

            {/* Email */}
            <div>
              <label className="form-label" htmlFor="email">
                Alamat Email
              </label>
              <div className="relative">
                <Mail size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="form-input pl-10"
                />
              </div>
              {errors.email && <p className="form-error">{errors.email}</p>}
            </div>

            {/* Nomor HP */}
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
                  className="form-input pl-10"
                />
              </div>
              {errors.noHp && <p className="form-error">{errors.noHp}</p>}
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t border-gray-100">
            <button type="submit" className="btn-primary inline-flex items-center gap-2">
              <Save size={16} />
              <span>Simpan Perubahan</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
