// pages/coordinator/VolunteerManagement.jsx
import { useState, useMemo } from 'react';
import { Modal, Button } from 'flowbite-react';
import { Users, Search, Eye, Mail, Phone, Award, CheckCircle, RotateCcw } from 'lucide-react';
import EmptyState from '../../components/EmptyState';
import SearchBar from '../../components/SearchBar';
import { useVolunteerData } from '../../context/VolunteerDataContext';
import { formatDate } from '../../utils/dateHelpers';

export default function VolunteerManagement() {
  const { users, registrations, getEventById } = useVolunteerData();

  const allUsers = users();
  const allRegistrations = registrations();

  const [search, setSearch] = useState('');
  const [selectedSkill, setSelectedSkill] = useState('Semua');
  const [selectedVolunteer, setSelectedVolunteer] = useState(null);

  // Ambil hanya user dengan role 'relawan'
  const volunteers = useMemo(() => {
    return allUsers.filter((u) => u.role === 'relawan');
  }, [allUsers]);

  // List opsi keahlian
  const skillList = useMemo(() => {
    const set = new Set();
    volunteers.forEach((v) => {
      if (Array.isArray(v.keahlian)) {
        v.keahlian.forEach((k) => set.add(k));
      }
    });
    return ['Semua', ...Array.from(set)];
  }, [volunteers]);

  // Filter volunteer
  const filteredVolunteers = useMemo(() => {
    return volunteers.filter((v) => {
      const matchSearch =
        v.nama.toLowerCase().includes(search.toLowerCase()) ||
        v.email.toLowerCase().includes(search.toLowerCase());
      const matchSkill =
        selectedSkill === 'Semua' || (Array.isArray(v.keahlian) && v.keahlian.includes(selectedSkill));

      return matchSearch && matchSkill;
    });
  }, [volunteers, search, selectedSkill]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="page-title">Data Relawan</h1>
        <p className="text-sm text-gray-500 mt-1">
          Daftar seluruh relawan terdaftar beserta ringkasan keahlian dan keikutsertaan kegiatan mereka.
        </p>
      </div>

      {/* Filter and Search */}
      <div className="card space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-8">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Cari nama relawan atau email..."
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
              onClick={() => {
                setSearch('');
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
      {filteredVolunteers.length > 0 ? (
        <div className="card p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="table-th">Relawan</th>
                  <th className="table-th">No. HP</th>
                  <th className="table-th">Keahlian Utama</th>
                  <th className="table-th text-center">Pengajuan</th>
                  <th className="table-th text-center">Kegiatan Selesai</th>
                  <th className="table-th text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredVolunteers.map((vol) => {
                  const userRegs = allRegistrations.filter((r) => r.userId === vol.id);
                  const completedCount = userRegs.filter((r) => r.partisipasiSelesai).length;

                  return (
                    <tr key={vol.id} className="hover:bg-gray-50/70 transition-colors">
                      <td className="table-td font-semibold text-gray-900">
                        <div>
                          <p>{vol.nama}</p>
                          <p className="text-xs text-gray-400 font-normal">{vol.email}</p>
                        </div>
                      </td>
                      <td className="table-td text-gray-600 text-xs whitespace-nowrap">
                        {vol.noHp || '-'}
                      </td>
                      <td className="table-td text-xs">
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {vol.keahlian && vol.keahlian.length > 0 ? (
                            vol.keahlian.slice(0, 2).map((k) => (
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
                          {vol.keahlian && vol.keahlian.length > 2 && (
                            <span className="text-[11px] text-gray-400 font-medium">
                              +{vol.keahlian.length - 2}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="table-td text-center text-xs font-bold text-gray-800">
                        {userRegs.length}
                      </td>
                      <td className="table-td text-center text-xs font-bold text-green-700">
                        {completedCount}
                      </td>
                      <td className="table-td text-right whitespace-nowrap">
                        <button
                          onClick={() => setSelectedVolunteer(vol)}
                          className="btn-secondary text-xs py-1.5 px-3 inline-flex items-center gap-1"
                        >
                          <Eye size={13} />
                          <span>Profil Lengkap</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="card">
          <EmptyState
            icon={Users}
            title="Tidak Ada Data Relawan"
            description="Tidak ada relawan yang cocok dengan kriteria pencarian Anda."
          />
        </div>
      )}

      {/* Modal Detail Relawan */}
      {selectedVolunteer && (
        <Modal show={Boolean(selectedVolunteer)} onClose={() => setSelectedVolunteer(null)} size="lg">
          <Modal.Header>
            <span className="font-bold text-gray-900">Profil Lengkap Relawan</span>
          </Modal.Header>
          <Modal.Body className="space-y-5">
            <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100 flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-amber-400 text-gray-950 flex items-center justify-center font-black text-xl shadow-sm">
                {selectedVolunteer.nama.charAt(0).toUpperCase()}
              </div>
              <div className="space-y-1">
                <h3 className="font-extrabold text-base text-gray-900">{selectedVolunteer.nama}</h3>
                <p className="text-xs text-gray-500 flex items-center gap-2">
                  <Mail size={13} className="text-amber-600" />
                  <span>{selectedVolunteer.email}</span>
                  <span>•</span>
                  <Phone size={13} className="text-amber-600" />
                  <span>{selectedVolunteer.noHp || '-'}</span>
                </p>
                <p className="text-[11px] text-gray-400">
                  Terdaftar sejak: {formatDate(selectedVolunteer.createdAt)}
                </p>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                Daftar Keahlian / Minat:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {selectedVolunteer.keahlian && selectedVolunteer.keahlian.length > 0 ? (
                  selectedVolunteer.keahlian.map((k) => (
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
                Riwayat Partisipasi & Pendaftaran:
              </p>
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {allRegistrations
                  .filter((r) => r.userId === selectedVolunteer.id)
                  .map((r) => {
                    const evt = getEventById(r.eventId);
                    return (
                      <div
                        key={r.id}
                        className="p-3 bg-white rounded-xl border border-gray-100 text-xs flex items-center justify-between"
                      >
                        <div>
                          <p className="font-bold text-gray-900">{evt?.nama || 'Kegiatan'}</p>
                          <p className="text-gray-400 text-[11px]">
                            {r.peranVolunteer || '-'} • {formatDate(r.tanggalDaftar)}
                          </p>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                            r.partisipasiSelesai
                              ? 'bg-blue-100 text-blue-800'
                              : r.status === 'Diterima'
                              ? 'bg-green-100 text-green-800'
                              : r.status === 'Ditolak'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-yellow-100 text-yellow-800'
                          }`}
                        >
                          {r.partisipasiSelesai ? 'Selesai' : r.status}
                        </span>
                      </div>
                    );
                  })}
              </div>
            </div>
          </Modal.Body>
          <Modal.Footer className="flex justify-end">
            <Button color="gray" onClick={() => setSelectedVolunteer(null)}>
              Tutup
            </Button>
          </Modal.Footer>
        </Modal>
      )}
    </div>
  );
}
