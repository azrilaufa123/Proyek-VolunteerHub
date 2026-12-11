// pages/coordinator/EventFormModal.jsx
import { useState, useEffect } from 'react';
import { Modal, ModalHeader, ModalBody, ModalFooter } from 'flowbite-react';
import { AlertCircle } from 'lucide-react';
import { validateEventForm } from '../../utils/validators';
import { formatDateInput } from '../../utils/dateHelpers';

export default function EventFormModal({
  show,
  onClose,
  onSave,
  initialData,
  submitting = false,
  serverError = '',
}) {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    location: '',
    eventDate: '',
    quota: 30,
    status: 'DRAFT',
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (initialData) {
      setFormData({
        title: initialData.title || '',
        description: initialData.description || '',
        location: initialData.location || '',
        eventDate: initialData.eventDate ? formatDateInput(initialData.eventDate) : '',
        quota: initialData.quota ?? 30,
        status: initialData.status || 'DRAFT',
      });
    } else {
      setFormData({
        title: '',
        description: '',
        location: '',
        eventDate: '',
        quota: 30,
        status: 'DRAFT',
      });
    }
    setErrors({});
  }, [initialData, show]);

  function handleChange(field, val) {
    setFormData((prev) => ({ ...prev, [field]: val }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: null }));
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    const valErrors = validateEventForm(formData);
    if (Object.keys(valErrors).length > 0) {
      setErrors(valErrors);
      return;
    }

    const payload = {
      title: formData.title.trim(),
      description: formData.description.trim(),
      location: formData.location.trim(),
      quota: Number(formData.quota),
      eventDate: new Date(formData.eventDate).toISOString(),
      status: formData.status,
    };

    onSave(payload);
  }

  return (
    <Modal show={show} onClose={submitting ? undefined : onClose} size="2xl">
      <ModalHeader className="bg-amber-50/50 border-b border-gray-200">
        <span className="font-bold text-gray-900">
          {initialData ? 'Edit Program Kerja' : 'Buat Program Kerja Baru'}
        </span>
      </ModalHeader>
      <form onSubmit={handleSubmit}>
        <ModalBody className="max-h-[75vh] overflow-y-auto space-y-4">
          {serverError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
              <AlertCircle size={16} className="shrink-0" />
              <span>{serverError}</span>
            </div>
          )}

          {/* Nama Program Kerja */}
          <div>
            <label className="form-label" htmlFor="title">
              Nama Program Kerja / Kegiatan *
            </label>
            <input
              id="title"
              type="text"
              value={formData.title}
              onChange={(e) => handleChange('title', e.target.value)}
              placeholder="Contoh: Konser Tahunan Paduan Suara UK-PSM"
              className="form-input"
              disabled={submitting}
            />
            {errors.title && <p className="form-error">{errors.title}</p>}
          </div>

          {/* Status & Kuota */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="form-label" htmlFor="status">
                Status Kegiatan *
              </label>
              <select
                id="status"
                value={formData.status}
                onChange={(e) => handleChange('status', e.target.value)}
                className="form-input"
                disabled={submitting}
              >
                <option value="DRAFT">Draft (Belum Diterbitkan)</option>
                <option value="OPEN">Dibuka (Menerima Relawan)</option>
                <option value="CLOSED">Ditutup (Pendaftaran Ditutup)</option>
              </select>
              {errors.status && <p className="form-error">{errors.status}</p>}
            </div>

            <div>
              <label className="form-label" htmlFor="quota">
                Kuota Relawan *
              </label>
              <input
                id="quota"
                type="number"
                min="1"
                value={formData.quota}
                onChange={(e) => handleChange('quota', e.target.value)}
                className="form-input"
                disabled={submitting}
              />
              {errors.quota && <p className="form-error">{errors.quota}</p>}
            </div>
          </div>

          {/* Deskripsi */}
          <div>
            <label className="form-label" htmlFor="description">
              Deskripsi Kegiatan *
            </label>
            <textarea
              id="description"
              rows={4}
              value={formData.description}
              onChange={(e) => handleChange('description', e.target.value)}
              placeholder="Jelaskan tujuan, rincian kegiatan, dan peran volunteer..."
              className="form-input"
              disabled={submitting}
            />
            {errors.description && <p className="form-error">{errors.description}</p>}
          </div>

          {/* Lokasi & Tanggal Pelaksanaan */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="form-label" htmlFor="location">
                Lokasi Pelaksanaan *
              </label>
              <input
                id="location"
                type="text"
                value={formData.location}
                onChange={(e) => handleChange('location', e.target.value)}
                placeholder="Contoh: Auditorium Utama Kampus"
                className="form-input"
                disabled={submitting}
              />
              {errors.location && <p className="form-error">{errors.location}</p>}
            </div>

            <div>
              <label className="form-label" htmlFor="eventDate">
                Tanggal & Waktu Pelaksanaan *
              </label>
              <input
                id="eventDate"
                type="datetime-local"
                value={formData.eventDate}
                onChange={(e) => handleChange('eventDate', e.target.value)}
                className="form-input"
                disabled={submitting}
              />
              {errors.eventDate && <p className="form-error">{errors.eventDate}</p>}
            </div>
          </div>
        </ModalBody>
        <ModalFooter className="flex justify-end gap-3 bg-gray-50/70 border-t border-gray-200">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="btn-secondary text-sm py-2 px-4 disabled:opacity-60"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="btn-primary text-sm py-2 px-5 disabled:opacity-60"
          >
            {submitting
              ? 'Menyimpan...'
              : initialData
                ? 'Simpan Perubahan'
                : 'Buat Kegiatan'}
          </button>
        </ModalFooter>
      </form>
    </Modal>
  );
}
