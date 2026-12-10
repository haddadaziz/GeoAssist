import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  BarChart3,
  Building2,
  ClipboardList,
  LogOut,
  MapPin,
  Navigation,
  Radar,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function getInitials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('') || 'GA';
}

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (!user) {
    return (
      <div className="public-shell">
        <header className="topbar">
          <div className="topbar-inner">
            <Link className="brand-mark" to="/">
              <span className="brand-icon" aria-hidden="true">
                <MapPin size={16} strokeWidth={2} />
              </span>
              <span>GeoAssist</span>
            </Link>
            <Link className="btn-primary btn-sm" to="/login">
              Connexion
            </Link>
          </div>
        </header>
        <Outlet />
      </div>
    );
  }

  const navItems =
    user.role === 'technicien'
      ? [
          { to: '/technicien/position', label: 'Position & Dispo', icon: Navigation },
          { to: '/technicien/proches', label: 'Demandes proches', icon: Radar },
          { to: '/technicien/missions', label: 'Mes missions', icon: Wrench },
        ]
      : [
          { to: '/client/sites', label: 'Mes sites', icon: Building2 },
          { to: '/client/signaler', label: 'Signaler une panne', icon: AlertTriangle },
          { to: '/client/interventions', label: 'Mes signalements', icon: ClipboardList },
          { to: '/client/statistiques', label: 'Statistiques', icon: BarChart3 },
        ];

  const sectionTitle = user.role === 'technicien' ? 'Espace Technicien' : 'Espace Client';

  return (
    <div className="workspace-shell">
      <aside className="sidebar" aria-label="Navigation principale">
        <div className="sidebar-top">
          <div className="sidebar-header">
            <Link className="brand-mark" to="/">
              <span className="brand-icon" aria-hidden="true">
                <MapPin size={16} strokeWidth={2} />
              </span>
              <span>GeoAssist</span>
            </Link>
          </div>

          <div>
            <div className="sidebar-section-label">{sectionTitle}</div>
            <nav className="sidebar-nav">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      isActive ? 'sidebar-link active' : 'sidebar-link'
                    }
                  >
                    <Icon size={17} strokeWidth={1.85} aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>
        </div>

        <div className="sidebar-footer">
          <div className="user-card">
            <div className="user-avatar" aria-hidden="true">
              {getInitials(user.nom)}
            </div>
            <div className="user-meta">
              <span className="user-name">{user.nom}</span>
              <span className="user-role">{user.role}</span>
            </div>
          </div>
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={handleLogout}
            style={{ width: '100%' }}
          >
            <LogOut size={15} strokeWidth={1.85} aria-hidden="true" />
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>

      <div>
        <header className="mobile-bar">
          <div className="mobile-bar-top">
            <Link className="brand-mark" to="/">
              <span className="brand-icon" aria-hidden="true">
                <MapPin size={16} strokeWidth={2} />
              </span>
              <span>GeoAssist</span>
            </Link>
            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={handleLogout}
              aria-label="Se déconnecter"
            >
              <LogOut size={15} aria-hidden="true" />
              <span>Quitter</span>
            </button>
          </div>
          <nav className="mobile-nav" aria-label="Navigation mobile">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    isActive ? 'sidebar-link active' : 'sidebar-link'
                  }
                >
                  <Icon size={15} strokeWidth={1.85} aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </header>

        <main className="workspace-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
