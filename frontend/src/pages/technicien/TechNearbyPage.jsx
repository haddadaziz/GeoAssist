import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Radar, Search } from 'lucide-react';
import GeoMap from '../../components/GeoMap';
import { useAuth } from '../../context/AuthContext';
import {
  claimInterventionRequest,
  getNearbyInterventionsRequest,
} from '../../services/api';

export default function TechNearbyPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [rayonKm, setRayonKm] = useState(10);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [claimingId, setClaimingId] = useState(null);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const handleSearch = useCallback(async () => {
    setLoading(true);
    setError('');
    setFeedback('');
    try {
      const res = await getNearbyInterventionsRequest(rayonKm);
      setResults(res.interventions || []);
    } catch (err) {
      setResults([]);
      setError(err.message || 'Impossible de rechercher les demandes proches');
    } finally {
      setLoading(false);
    }
  }, [rayonKm]);

  useEffect(() => {
    if (user?.disponible && user?.position) {
      handleSearch();
    }
  }, [user?.disponible, user?.position, handleSearch]);

  const handleClaim = async (interventionId) => {
    setError('');
    setFeedback('');
    setClaimingId(interventionId);
    try {
      await claimInterventionRequest(interventionId, rayonKm);
      setFeedback('Intervention prise en charge avec succès.');
      navigate('/technicien/missions');
    } catch (err) {
      setError(
        err.status === 409
          ? `Conflit (409) : ${err.message}`
          : err.message || 'Impossible de prendre en charge cette intervention'
      );
      await handleSearch();
    } finally {
      setClaimingId(null);
    }
  };

  return (
    <div>
      <header className="page-header">
        <div>
          <div className="page-eyebrow">Espace Technicien</div>
          <h1>Demandes proches</h1>
          <p className="page-subtitle">
            Jusqu&apos;à 5 interventions ouvertes dans un rayon de 0,1 à 50 km, triées par
            distance.
          </p>
        </div>
      </header>

      {error && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={17} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {feedback && (
        <div className="alert alert-success" role="status">
          <CheckCircle2 size={17} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      <section className="panel">
        <div
          style={{
            display: 'flex',
            gap: '1.25rem',
            alignItems: 'flex-end',
            flexWrap: 'wrap',
          }}
        >
          <label className="form-field" style={{ flex: '1 1 240px', maxWidth: '340px' }}>
            <span>Rayon de recherche : {rayonKm} km</span>
            <input
              type="range"
              min="0.1"
              max="50"
              step="0.5"
              value={rayonKm}
              onChange={(e) => setRayonKm(Number(e.target.value))}
              style={{ padding: 0, border: 'none', minHeight: '32px' }}
            />
          </label>

          <label className="form-field" style={{ width: '120px' }}>
            <span>Rayon (km)</span>
            <input
              type="number"
              min="0.1"
              max="50"
              step="0.1"
              value={rayonKm}
              onChange={(e) => setRayonKm(Number(e.target.value))}
            />
          </label>

          <button
            type="button"
            className="btn-primary"
            onClick={handleSearch}
            disabled={loading}
          >
            <Search size={15} aria-hidden="true" />
            <span>{loading ? 'Recherche...' : 'Rechercher'}</span>
          </button>
        </div>
      </section>

      <div className="grid-2">
        <section className="panel" style={{ marginBottom: 0 }}>
          <div className="panel-header">
            <h2>Zone de prospection</h2>
          </div>
          <GeoMap
            height="420px"
            technicianPosition={user?.position}
            radiusKm={rayonKm}
            interventions={results}
            fitToMarkers
          />
        </section>

        <section className="panel" style={{ marginBottom: 0 }}>
          <div className="panel-header">
            <h2>Résultats ({results.length})</h2>
          </div>

          {loading ? (
            <p className="muted">Recherche en cours...</p>
          ) : results.length === 0 ? (
            <div className="empty-state">
              <Radar size={22} aria-hidden="true" />
              <p>Aucune demande disponible dans un rayon de {rayonKm} km.</p>
            </div>
          ) : (
            <div className="form-stack">
              {results.map((item) => (
                <article key={item.id} className="panel-muted">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '0.75rem',
                    }}
                  >
                    <strong style={{ fontSize: '0.95rem' }}>{item.titre}</strong>
                    <span className="status-badge status-progress tabular">
                      {item.distanceKm.toFixed(2)} km
                    </span>
                  </div>
                  <div className="muted text-sm" style={{ marginTop: '0.3rem' }}>
                    {item.nomDuSite} · {item.secteur?.nom}
                  </div>
                  <div style={{ marginTop: '0.8rem' }}>
                    <button
                      type="button"
                      className="btn-accent btn-sm"
                      disabled={claimingId === item.id}
                      onClick={() => handleClaim(item.id)}
                    >
                      {claimingId === item.id
                        ? 'Prise en charge...'
                        : 'Prendre en charge'}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
