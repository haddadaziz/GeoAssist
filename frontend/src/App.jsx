import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import ProtectedRoute, { getRoleHomePath } from './components/ProtectedRoute';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import NotFoundPage from './pages/NotFoundPage';
import ClientSitesPage from './pages/client/ClientSitesPage';
import ClientReportPage from './pages/client/ClientReportPage';
import ClientInterventionsPage from './pages/client/ClientInterventionsPage';
import ClientStatsPage from './pages/client/ClientStatsPage';
import TechPositionPage from './pages/technicien/TechPositionPage';
import TechNearbyPage from './pages/technicien/TechNearbyPage';
import TechMissionsPage from './pages/technicien/TechMissionsPage';
import InterventionDetailPage from './pages/InterventionDetailPage';

function RootRedirect() {
  const { isAuthenticated, user, loading } = useAuth();
  if (loading) return null;
  if (isAuthenticated && user) {
    return <Navigate to={getRoleHomePath(user.role)} replace />;
  }
  return <HomePage />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<RootRedirect />} />
            <Route path="/login" element={<LoginPage />} />

            <Route element={<ProtectedRoute allowedRoles={['client']} />}>
              <Route path="/client" element={<Navigate to="/client/sites" replace />} />
              <Route path="/client/sites" element={<ClientSitesPage />} />
              <Route path="/client/signaler" element={<ClientReportPage />} />
              <Route path="/client/interventions" element={<ClientInterventionsPage />} />
              <Route path="/client/statistiques" element={<ClientStatsPage />} />
            </Route>

            <Route element={<ProtectedRoute allowedRoles={['technicien']} />}>
              <Route path="/technicien" element={<Navigate to="/technicien/position" replace />} />
              <Route path="/technicien/position" element={<TechPositionPage />} />
              <Route path="/technicien/proches" element={<TechNearbyPage />} />
              <Route path="/technicien/missions" element={<TechMissionsPage />} />
            </Route>

            <Route element={<ProtectedRoute allowedRoles={['client', 'technicien']} />}>
              <Route path="/interventions/:id" element={<InterventionDetailPage />} />
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
