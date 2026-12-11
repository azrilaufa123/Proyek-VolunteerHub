// pages/coordinator/CoordinatorProfile.jsx
import { useState, useEffect, useCallback } from 'react';
import { User, Mail, Phone, CheckCircle, Save, AlertCircle, Shield } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getMeRequest, setAuthToken, updateCoordinatorProfileRequest } from '../../utils/api';
import { formatDate } from '../../utils/dateHelpers';
import { validateEmail, validatePhone } from '../../utils/validators';

export default function CoordinatorProfile() {
  const { currentUser, refreshUser, logout } = useAuth();

  const [formData, setFormData] = useState({
    nama: currentUser?.nama || currentUser?.name || '',
    email: currentUser?.email || '',
    noHp: currentUser?.noHp || currentUser?.phone || '',
  });
  const [createdAt, setCreatedAt] = useState(currentUser?.createdAt || null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [saving, setSaving] = useState(false);

  const [notification, setNotification] = useState(null);
  const [errors, setErrors] = useState({});

  const loadProfile = useCallback(async () => {
    setLoadingProfile(true);
    const res = await getMeRequest();

    if (!res.ok) {
      if (res.status === 401 || res.status === 403) {
        logout();
        return;
      }
      setNotification({
        type: 'error',
        text: res.message || 'Gagal memuat profil koordinator dari server.',
      });
      setLoadingProfile(false);
      return;
    }

    if (res.data) {
      setFormData({
        nama: res.data.name || res.data.nama || '',
        email: res.data.email || '',
        noHp: res.data.phone || res.data.noHp || '',
      });
      setCreatedAt(res.data.createdAt || null);
    }
    setLoadingProfile(false);
  }, [logout]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  async function handleSubmit(e) {
    e.preventDefault();
    setNotification(null);
    const newErrors = {};

    const trimmedName = formData.nama.trim();
    const trimmedEmail = formData.email.trim();
    const trimmedPhone = formData.noHp.replace(/\s+/g, '').trim();

    if (!trimmedName) newErrors.nama = 'Nama lengkap wajib diisi.';
    else if (trimmedName.length < 2) newErrors.nama = 'Nama lengkap minimal 2 karakter.';

    if (!trimmedEmail) newErrors.email = 'Email wajib diisi.';
    else if (!validateEmail(trimmedEmail)) newErrors.email = 'Format email tidak valid.';

    if (!trimmedPhone) newErrors.noHp = 'Nomor HP wajib diisi.';
    else if (!validatePhone(trimmedPhone)) newErrors.noHp = 'Format nomor HP tidak valid.';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    setErrors({});
    setSaving(true);

    const res = await updateCoordinatorProfileRequest({
      name: trimmedName,
      email: trimmedEmail,
      phone: trimmedPhone,
    });

    if (!res.ok) {
      if (res.status === 401 || res.status === 403) {
        logout();
        return;
      }
      setNotification({
        type: 'error',
        text: res.message || 'Gagal menyimpan perubahan profil koordinator.',
      });
      setSaving(false);
      return;
    }

    if (res.data?.token) {
      setAuthToken(res.data.token);
    }

    if (res.data?.user) {
      setFormData({
        nama: res.data.user.name || '',
        email: res.data.user.email || '',
        noHp: res.data.user.phone || '',
      });
      if (res.data.user.createdAt) {
        setCreatedAt(res.data.user.createdAt);
      }
    }

    await refreshUser();
    setNotification({
      type: 'success',
      text: res.message || 'Data profil koordinator berhasil disimpan.',
    });
    setSaving(false);
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="page-title">Profil Koordinator</h1>
        <p className="text-sm text-gray-500 mt-1">
          Kelola informasi kontak dan identitas akun koordinator yang sedang masuk.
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
        {loadingProfile ? (
          <div className="py-10 text-center text-sm text-gray-500">
            Memuat profil koordinator dari database...
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="flex items-center gap-4 p-4 bg-amber-50/60 rounded-2xl border border-amber-200">
              <div className="w-12 h-12 bg-amber-400 text-gray-950 rounded-xl flex items-center justify-center font-bold shadow-sm flex-shrink-0">
                <Shield size={24} />
              </div>
              <div>
                <p className="font-bold text-gray-900 text-sm">
                  {currentUser?.nama || formData.nama}
                </p>
                <p className="text-xs text-amber-800 font-bold">
                  Peran: Koordinator Acara & Kegiatan
                </p>
                {createdAt && (
                  <p className="text-[11px] text-gray-500 mt-0.5">
                    Akun terdaftar sejak: {formatDate(createdAt)}
                  </p>
                )}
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
                    disabled={saving}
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
                    disabled={saving}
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
                    disabled={saving}
                  />
                </div>
                {errors.noHp && <p className="form-error">{errors.noHp}</p>}
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t border-gray-100">
              <button
                type="submit"
                disabled={saving}
                className="btn-primary inline-flex items-center gap-2 disabled:opacity-60"
              >
                <Save size={16} />
                <span>{saving ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
