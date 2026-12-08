import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems =
    user?.role === 'technicien'
      ? [
          { to: '/technicien/position', label: 'Position & Dispo' },
          { to: '/technicien/proches', label: 'Demandes proches' },
          { to: '/technicien/missions', label: 'Mes missions' },
        ]
      : [
          { to: '/client/sites', label: 'Mes sites' },
          { to: '/client/signaler', label: 'Signaler une panne' },
          { to: '/client/interventions', label: 'Mes signalements' },
          { to: '/client/statistiques', label: 'Statistiques' },
        ];

  return (
    <div className="app-shell">
      <header className="navbar">
        <div className="navbar-inner">
          <Link className="brand" to="/">
            GeoAssist
          </Link>
          {user && (
            <nav className="nav-links">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          )}
          <div className="nav-actions">
            {user ? (
              <>
                <span className="user-pill">
                  {user.nom} ({user.role})
                </span>
                <button type="button" className="btn-secondary" onClick={handleLogout}>
                  Déconnexion
                </button>
              </>
            ) : (
              <Link className="link-btn" to="/login">
                Connexion
              </Link>
            )}
          </div>
        </div>
      </header>
      <main className="container">
        <Outlet />
      </main>
    </div>
  );
}
