// pages/volunteer/VolunteerProfile.jsx
import { useState, useEffect, useCallback } from 'react';
import { User, Mail, Phone, CheckCircle, Save, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getMeRequest, setAuthToken, updateVolunteerProfileRequest } from '../../utils/api';
import { validateEmail, validatePhone } from '../../utils/validators';

const SKILL_OPTIONS = [
  'Humas',
  'Publikasi dan Dokumentasi',
  'Acara',
  'Acara dan Operasional',
  'Perlengkapan',
  'Konsumsi',
  'Desain Grafis',
  'Multimedia',
  'Administrasi',
  'Stage Crew',
  'Ticketing dan Registrasi Peserta',
];

function parseSkills(raw) {
  if (Array.isArray(raw)) return raw;
  if (typeof raw === 'string' && raw.trim()) {
    return raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

export default function VolunteerProfile() {
  const { currentUser, refreshUser, logout } = useAuth();

  const [formData, setFormData] = useState({
    nama: currentUser?.nama || currentUser?.name || '',
    email: currentUser?.email || '',
    noHp: currentUser?.noHp || currentUser?.phone || '',
    keahlian: Array.isArray(currentUser?.keahlian) ? currentUser.keahlian : [],
  });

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
        text: res.message || 'Gagal memuat profil dari database.',
      });
      setLoadingProfile(false);
      return;
    }

    if (res.data) {
      setFormData({
        nama: res.data.name || res.data.nama || '',
        email: res.data.email || '',
        noHp: res.data.phone || res.data.noHp || '',
        keahlian: parseSkills(res.data.skills ?? res.data.keahlian),
      });
    }
    setLoadingProfile(false);
  }, [logout]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  function handleSkillToggle(skill) {
    setFormData((prev) => {
      const exists = prev.keahlian.includes(skill);
      const newSkills = exists
        ? prev.keahlian.filter((s) => s !== skill)
        : [...prev.keahlian, skill];
      return { ...prev, keahlian: newSkills };
    });
  }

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

    if (formData.keahlian.length === 0) newErrors.keahlian = 'Pilih minimal satu keahlian.';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    setErrors({});
    setSaving(true);

    const res = await updateVolunteerProfileRequest({
      name: trimmedName,
      email: trimmedEmail,
      phone: trimmedPhone,
      skills: formData.keahlian,
    });

    if (!res.ok) {
      if (res.status === 401 || res.status === 403) {
        logout();
        return;
      }
      setNotification({
        type: 'error',
        text: res.message || 'Gagal menyimpan perubahan profil.',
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
        keahlian: parseSkills(res.data.user.skills),
      });
    }

    await refreshUser();
    setNotification({
      type: 'success',
      text: res.message || 'Data berhasil disimpan ke database. Profil Anda telah diperbarui.',
    });
    setSaving(false);
  }

  const allSkillChoices = Array.from(new Set([...SKILL_OPTIONS, ...formData.keahlian]));

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="page-title">Profil Saya</h1>
        <p className="text-sm text-gray-500 mt-1">
          Kelola informasi profil pribadi dan keahlian volunteer Anda.
        </p>
      </div>

      {notification && (
        <div
          className={`p-4 rounded-2xl border flex items-start gap-3 ${
            notification.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          {notification.type === 'success' ? (
            <CheckCircle size={20} className="text-emerald-600 mt-0.5 flex-shrink-0" />
          ) : (
            <AlertCircle size={20} className="text-rose-600 mt-0.5 flex-shrink-0" />
          )}
          <span className="text-sm font-medium">{notification.text}</span>
        </div>
      )}

      <div className="card">
        {loadingProfile ? (
          <div className="py-10 text-center text-sm text-gray-500">
            Memuat profil relawan dari database...
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {/* Nama Lengkap */}
              <div className="sm:col-span-2">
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

            {/* Keahlian atau Minat */}
            <div className="pt-4 border-t border-gray-100">
              <label className="form-label mb-2">
                Keahlian atau Minat Volunteer
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {allSkillChoices.map((skill) => {
                  const isSelected = formData.keahlian.includes(skill);
                  return (
                    <label
                      key={skill}
                      className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer text-sm transition-colors ${
                        isSelected
                          ? 'border-amber-400 bg-amber-50 text-amber-950 font-bold'
                          : 'border-gray-200 hover:bg-amber-50/40 text-gray-700'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        disabled={saving}
                        onChange={() => handleSkillToggle(skill)}
                        className="rounded text-amber-500 focus:ring-amber-400 h-4 w-4"
                      />
                      <span>{skill}</span>
                    </label>
                  );
                })}
              </div>
              {errors.keahlian && <p className="form-error">{errors.keahlian}</p>}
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
