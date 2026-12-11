// App.jsx
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { VolunteerDataProvider } from './context/VolunteerDataContext';
import AppRoutes from './routes/AppRoutes';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <VolunteerDataProvider>
          <AppRoutes />
        </VolunteerDataProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
