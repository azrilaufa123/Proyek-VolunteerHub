// routes/AppRoutes.jsx
import { Routes, Route, Navigate } from 'react-router-dom';

// Layouts
import MainLayout from '../layouts/MainLayout';
import VolunteerLayout from '../layouts/VolunteerLayout';
import CoordinatorLayout from '../layouts/CoordinatorLayout';

// Public Pages
import LandingPage from '../pages/LandingPage';
import AboutPage from '../pages/AboutPage';
import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';
import NotFoundPage from '../pages/NotFoundPage';

// Volunteer Pages
import VolunteerDashboard from '../pages/volunteer/VolunteerDashboard';
import ExploreEvents from '../pages/volunteer/ExploreEvents';
import EventDetail from '../pages/volunteer/EventDetail';
import MyRegistrations from '../pages/volunteer/MyRegistrations';
import ParticipationHistory from '../pages/volunteer/ParticipationHistory';
import VolunteerProfile from '../pages/volunteer/VolunteerProfile';

// Coordinator & Selection Pages
import CoordinatorDashboard from '../pages/coordinator/CoordinatorDashboard';
import ManageEvents from '../pages/coordinator/ManageEvents';
import ApplicantManagement from '../pages/coordinator/ApplicantManagement';
import VolunteerManagement from '../pages/coordinator/VolunteerManagement';
import CoordinatorProfile from '../pages/coordinator/CoordinatorProfile';
import AdminJadwalWawancara from '../pages/coordinator/AdminJadwalWawancara';

// Guard
import ProtectedRoute from './ProtectedRoute';

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public Pages with MainLayout */}
      <Route element={<MainLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/tentang" element={<AboutPage />} />
        <Route path="/kegiatan" element={<ExploreEvents />} />
        <Route path="/kegiatan/:id" element={<EventDetail />} />
        <Route path="/masuk" element={<LoginPage />} />
        <Route path="/daftar" element={<RegisterPage />} />
      </Route>

      {/* Relawan Protected Routes */}
      <Route
        path="/relawan"
        element={
          <ProtectedRoute allowedRole="RELAWAN">
            <VolunteerLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<VolunteerDashboard />} />
        <Route path="cari-kegiatan" element={<ExploreEvents />} />
        <Route path="pendaftaran" element={<MyRegistrations />} />
        <Route path="riwayat" element={<ParticipationHistory />} />
        <Route path="profil" element={<VolunteerProfile />} />
      </Route>

      {/* Koordinator & Tim Seleksi UK-PSM Protected Routes */}
      <Route
        path="/koordinator"
        element={
          <ProtectedRoute allowedRole="KOORDINATOR">
            <CoordinatorLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<CoordinatorDashboard />} />
        <Route path="kegiatan" element={<ManageEvents />} />
        <Route path="pendaftar" element={<ApplicantManagement />} />
        <Route path="seleksi-administrasi" element={<Navigate to="/koordinator/pendaftar?tab=administrasi" replace />} />
        <Route path="jadwal-wawancara" element={<AdminJadwalWawancara />} />
        <Route path="penilaian-wawancara" element={<Navigate to="/koordinator/jadwal-wawancara?tab=penilaian" replace />} />
        <Route path="pengumuman" element={<Navigate to="/koordinator/pendaftar?tab=pengumuman" replace />} />
        <Route path="relawan" element={<VolunteerManagement />} />
        <Route path="rekapitulasi" element={<Navigate to="/koordinator#rekapitulasi" replace />} />
        <Route path="profil" element={<CoordinatorProfile />} />
      </Route>

      {/* 404 Fallback */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
