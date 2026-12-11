// routes/ProtectedRoute.jsx
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth, normalizeRole } from '../context/AuthContext';

export default function ProtectedRoute({ children, allowedRole }) {
  const { currentUser, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 text-sm text-gray-500 font-medium">
        Memuat data sesi...
      </div>
    );
  }

  // Jika belum login sama sekali, arahkan ke halaman Masuk
  if (!currentUser) {
    return <Navigate to="/masuk" state={{ from: location }} replace />;
  }

  const userRole = normalizeRole(currentUser.role);
  const requiredRole = normalizeRole(allowedRole);

  // Jika role tidak sesuai
  if (requiredRole && userRole !== requiredRole) {
    // Arahkan ke dashboard yang sesuai dengan rolenya
    if (userRole === 'KOORDINATOR') {
      return <Navigate to="/koordinator" replace />;
    }
    return <Navigate to="/relawan" replace />;
  }

  return children;
}
