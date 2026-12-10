import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, MapPin } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getRoleHomePath } from '../components/ProtectedRoute';

export default function LoginPage() {
  const { isAuthenticated, user, login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated && user) {
    return <Navigate to={getRoleHomePath(user.role)} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const loggedUser = await login(email, motDePasse);
      navigate(getRoleHomePath(loggedUser.role), { replace: true });
    } catch (err) {
      setError(err.message || 'Identifiants invalides');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail, demoPass) => {
    setEmail(demoEmail);
    setMotDePasse(demoPass);
    setError('');
  };

  return (
    <main className="auth-container">
      <section className="auth-panel">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1.25rem' }}>
          <span className="brand-icon" aria-hidden="true">
            <MapPin size={16} strokeWidth={2} />
          </span>
          <span style={{ fontWeight: 600, fontSize: '0.95rem' }}>GeoAssist</span>
        </div>

        <h1>Connexion</h1>
        <p className="muted text-sm" style={{ marginTop: '0.25rem', marginBottom: '1.25rem' }}>
          Accédez à votre espace Client ou Technicien.
        </p>

        {error && (
          <div className="alert alert-error" role="alert">
            <AlertCircle size={17} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-stack">
          <label className="form-field">
            <span>Adresse email</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nom@entreprise.fr"
            />
          </label>

          <label className="form-field">
            <span>Mot de passe</span>
            <div className="input-with-action">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={motDePasse}
                onChange={(e) => setMotDePasse(e.target.value)}
                placeholder="Votre mot de passe"
              />
              <button
                type="button"
                className="input-icon-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={
                  showPassword
                    ? 'Masquer le mot de passe'
                    : 'Afficher le mot de passe'
                }
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>

          <button type="submit" className="btn-primary" disabled={submitting} style={{ width: '100%' }}>
            {submitting ? 'Connexion en cours...' : 'Se connecter'}
          </button>
        </form>

        <div className="demo-box">
          <span className="muted" style={{ fontSize: '0.78rem' }}>
            Comptes de démonstration (seed) :
          </span>
          <div className="demo-actions">
            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={() => fillDemo('client1@geoassist.fr', 'Client123!')}
            >
              Client 1
            </button>
            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={() => fillDemo('tech1@geoassist.fr', 'Tech123!')}
            >
              Technicien 1
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
