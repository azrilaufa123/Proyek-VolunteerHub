// pages/coordinator/VolunteerManagement.jsx
import { useState, useEffect, useMemo, useCallback } from 'react';
import { Modal, ModalHeader, ModalBody, ModalFooter } from 'flowbite-react';
import { Users, Eye, Mail, Phone, RotateCcw, AlertCircle, Calendar } from 'lucide-react';
import EmptyState from '../../components/EmptyState';
import SearchBar from '../../components/SearchBar';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { getCoordinatorVolunteersRequest } from '../../utils/api';
import { formatDate } from '../../utils/dateHelpers';

export default function VolunteerManagement() {
  const { logout } = useAuth();

  const [volunteers, setVolunteers] = useState([]);
  const [availableSkills, setAvailableSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedSkill, setSelectedSkill] = useState('Semua');
  const [selectedVolunteer, setSelectedVolunteer] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchVolunteers = useCallback(
    async (searchQuery, skillFilter) => {
      setLoading(true);
      setError('');

      const res = await getCoordinatorVolunteersRequest({
        search: searchQuery,
        skill: skillFilter,
      });

      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          logout();
          return;
        }
        setError(res.message || 'Gagal memuat data relawan diterima.');
        setLoading(false);
        return;
      }

      const payload = res.data || {};
      setVolunteers(Array.isArray(payload.volunteers) ? payload.volunteers : []);
      setAvailableSkills(Array.isArray(payload.availableSkills) ? payload.availableSkills : []);
      setLoading(false);
    },
    [logout]
  );

  useEffect(() => {
    fetchVolunteers(debouncedSearch, selectedSkill);
  }, [fetchVolunteers, debouncedSearch, selectedSkill]);

  const skillList = useMemo(() => {
    return ['Semua', ...availableSkills];
  }, [availableSkills]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="page-title">Data Relawan</h1>
        <p className="text-sm text-gray-500 mt-1">
          Daftar relawan yang telah diterima pada program kerja beserta informasi profil dan riwayat keikutsertaannya.
        </p>
      </div>

      {/* Error State */}
      {error && (
        <div className="p-4 rounded-2xl border border-red-200 bg-red-50 text-red-900 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm font-medium">
            <AlertCircle size={18} className="text-red-600 flex-shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => fetchVolunteers(debouncedSearch, selectedSkill)}
            className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-white border border-red-200 hover:bg-red-100"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {/* Filter and Search */}
      <div className="card space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-8">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Cari nama relawan, email, no. HP, atau program kerja..."
            />
          </div>

          <div className="sm:col-span-4">
            <select
              value={selectedSkill}
              onChange={(e) => setSelectedSkill(e.target.value)}
              className="w-full form-input py-2.5"
            >
              {skillList.map((skill) => (
                <option key={skill} value={skill}>
                  Keahlian: {skill}
                </option>
              ))}
            </select>
          </div>
        </div>

        {(search || selectedSkill !== 'Semua') && (
          <div className="flex items-center justify-end pt-2 border-t border-gray-100">
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setDebouncedSearch('');
                setSelectedSkill('Semua');
              }}
              className="inline-flex items-center gap-1.5 text-xs text-red-600 hover:text-red-700 font-medium"
            >
              <RotateCcw size={13} />
              <span>Reset Filter</span>
            </button>
          </div>
        )}
      </div>

      {/* Volunteers Table */}
      {loading ? (
        <div className="card py-12 text-center text-sm text-gray-500">
          Memuat data relawan diterima dari database...
        </div>
      ) : volunteers.length > 0 ? (
        <div className="card p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="table-th">Relawan</th>
                  <th className="table-th">No. HP</th>
                  <th className="table-th">Keahlian Utama</th>
                  <th className="table-th text-center">Total Pendaftaran</th>
                  <th className="table-th text-center">Program Diterima</th>
                  <th className="table-th text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {volunteers.map((vol) => (
                  <tr key={vol.id} className="hover:bg-gray-50/70 transition-colors">
                    <td className="table-td font-semibold text-gray-900">
                      <div>
                        <p>{vol.name}</p>
                        <p className="text-xs text-gray-400 font-normal">{vol.email}</p>
                      </div>
                    </td>
                    <td className="table-td text-gray-600 text-xs whitespace-nowrap">
                      {vol.phone || '-'}
                    </td>
                    <td className="table-td text-xs">
                      <div className="flex flex-wrap gap-1 max-w-xs">
                        {Array.isArray(vol.skills) && vol.skills.length > 0 ? (
                          vol.skills.slice(0, 2).map((k) => (
                            <span
                              key={k}
                              className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-950 font-semibold text-[11px] border border-amber-200"
                            >
                              {k}
                            </span>
                          ))
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                        {Array.isArray(vol.skills) && vol.skills.length > 2 && (
                          <span className="text-[11px] text-gray-400 font-medium">
                            +{vol.skills.length - 2}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="table-td text-center text-xs font-bold text-gray-800">
                      {vol.totalRegistrations}
                    </td>
                    <td className="table-td text-center text-xs font-bold text-emerald-700">
                      {vol.acceptedCount}
                    </td>
                    <td className="table-td text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedVolunteer(vol)}
                        className="btn-secondary text-xs py-1.5 px-3 inline-flex items-center gap-1"
                      >
                        <Eye size={13} />
                        <span>Profil Lengkap</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="card">
          <EmptyState
            icon={Users}
            title="Belum Ada Relawan Diterima"
            description={
              search || selectedSkill !== 'Semua'
                ? 'Tidak ada relawan diterima yang cocok dengan kriteria pencarian Anda.'
                : 'Belum ada pendaftar yang berstatus Lolos Seleksi Akhir (Diterima).'
            }
          />
        </div>
      )}

      {/* Modal Detail Relawan */}
      {selectedVolunteer && (
        <Modal show={Boolean(selectedVolunteer)} onClose={() => setSelectedVolunteer(null)} size="lg">
          <ModalHeader className="bg-amber-50/50 border-b border-gray-200">
            <span className="font-bold text-gray-900">Profil Lengkap Relawan</span>
          </ModalHeader>
          <ModalBody className="space-y-5">
            <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100 flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-amber-400 text-gray-950 flex items-center justify-center font-black text-xl shadow-sm flex-shrink-0">
                {(selectedVolunteer.name || 'R').charAt(0).toUpperCase()}
              </div>
              <div className="space-y-1 min-w-0">
                <h3 className="font-extrabold text-base text-gray-900">{selectedVolunteer.name}</h3>
                <p className="text-xs text-gray-500 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1">
                    <Mail size={13} className="text-amber-600" />
                    <span>{selectedVolunteer.email}</span>
                  </span>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1">
                    <Phone size={13} className="text-amber-600" />
                    <span>{selectedVolunteer.phone || '-'}</span>
                  </span>
                </p>
                <p className="text-[11px] text-gray-400 flex items-center gap-1">
                  <Calendar size={12} />
                  <span>Terdaftar sejak: {formatDate(selectedVolunteer.createdAt)}</span>
                </p>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                Daftar Keahlian / Minat:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {Array.isArray(selectedVolunteer.skills) && selectedVolunteer.skills.length > 0 ? (
                  selectedVolunteer.skills.map((k) => (
                    <span
                      key={k}
                      className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-950 font-bold text-xs border border-amber-200"
                    >
                      {k}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-gray-400">Tidak ada data keahlian</span>
                )}
              </div>
            </div>

            {/* Riwayat Pendaftaran Relawan Ini */}
            <div className="space-y-2 pt-3 border-t border-gray-100">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                Riwayat Partisipasi & Pendaftaran ({selectedVolunteer.acceptedCount} Diterima):
              </p>
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {Array.isArray(selectedVolunteer.registrations) &&
                selectedVolunteer.registrations.length > 0 ? (
                  selectedVolunteer.registrations.map((r) => (
                    <div
                      key={r.id}
                      className="p-3 bg-white rounded-xl border border-gray-100 text-xs flex flex-wrap items-center justify-between gap-2"
                    >
                      <div>
                        <p className="font-bold text-gray-900">{r.eventTitle || 'Kegiatan'}</p>
                        <p className="text-gray-400 text-[11px]">
                          Divisi {r.division || '-'} • Daftar {formatDate(r.appliedAt)}
                          {r.interviewScore !== null && r.interviewScore !== undefined
                            ? ` • Nilai Wawancara: ${Number(r.interviewScore).toFixed(1)}/5.0`
                            : ''}
                        </p>
                      </div>
                      <StatusBadge status={r.statusLabel} size="xs" />
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-gray-400">Belum ada riwayat pendaftaran.</p>
                )}
              </div>
            </div>
          </ModalBody>
          <ModalFooter className="flex justify-end bg-gray-50/70 border-t border-gray-200">
            <button
              type="button"
              onClick={() => setSelectedVolunteer(null)}
              className="btn-secondary text-xs py-2 px-4"
            >
              Tutup
            </button>
          </ModalFooter>
        </Modal>
      )}
    </div>
  );
}
