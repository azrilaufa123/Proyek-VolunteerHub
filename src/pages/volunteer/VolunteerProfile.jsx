// pages/volunteer/VolunteerProfile.jsx
import { useState } from 'react';
import { User, Mail, Phone, CheckCircle, Save, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { updateUser } from '../../utils/storage';
import { validateEmail, validatePhone } from '../../utils/validators';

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

export default function VolunteerProfile() {
  const { currentUser, refreshUser } = useAuth();

  const [formData, setFormData] = useState({
    nama: currentUser?.nama || '',
    email: currentUser?.email || '',
    noHp: currentUser?.noHp || '',
    keahlian: currentUser?.keahlian || [],
  });

  const [notification, setNotification] = useState(null);
  const [errors, setErrors] = useState({});

  function handleSkillToggle(skill) {
    setFormData((prev) => {
      const exists = prev.keahlian.includes(skill);
      const newSkills = exists
        ? prev.keahlian.filter((s) => s !== skill)
        : [...prev.keahlian, skill];
      return { ...prev, keahlian: newSkills };
    });
  }

  function handleSubmit(e) {
    e.preventDefault();
    setNotification(null);
    const newErrors = {};

    if (!formData.nama.trim()) newErrors.nama = 'Nama lengkap wajib diisi.';
    if (!formData.email.trim()) newErrors.email = 'Email wajib diisi.';
    else if (!validateEmail(formData.email)) newErrors.email = 'Format email tidak valid.';
    if (!formData.noHp.trim()) newErrors.noHp = 'Nomor HP wajib diisi.';
    else if (!validatePhone(formData.noHp)) newErrors.noHp = 'Format nomor HP tidak valid.';
    if (formData.keahlian.length === 0) newErrors.keahlian = 'Pilih minimal satu keahlian.';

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
      keahlian: formData.keahlian,
    };

    updateUser(updated);
    refreshUser();
    setNotification({
      type: 'success',
      text: 'Data berhasil disimpan. Profil Anda telah diperbarui.',
    });
  }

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

          {/* Keahlian atau Minat */}
          <div className="pt-4 border-t border-gray-100">
            <label className="form-label mb-2">
              Keahlian atau Minat Volunteer
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {SKILL_OPTIONS.map((skill) => {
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
