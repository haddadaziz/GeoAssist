import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
      <section className="card">
        <h1>Demandes proches</h1>
        <p className="muted">
          Recherchez jusqu&apos;à 5 demandes « À prendre en charge » dans un rayon de 0,1 à 50 km.
        </p>

        {error && <div className="alert-error">{error}</div>}
        {feedback && <div className="alert-success">{feedback}</div>}

        <div
          style={{
            display: 'flex',
            gap: '1rem',
            alignItems: 'flex-end',
            flexWrap: 'wrap',
            marginTop: '1rem',
          }}
        >
          <label className="form-field" style={{ minWidth: '220px' }}>
            <span>Rayon de recherche (km) : {rayonKm} km</span>
            <input
              type="range"
              min="0.1"
              max="50"
              step="0.5"
              value={rayonKm}
              onChange={(e) => setRayonKm(Number(e.target.value))}
            />
          </label>

          <label className="form-field" style={{ width: '120px' }}>
            <span>Valeur exacte</span>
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
            {loading ? 'Recherche...' : 'Rechercher'}
          </button>
        </div>
      </section>

      <div className="grid-2">
        <section className="card">
          <h2>Carte des résultats</h2>
          <GeoMap
            height="380px"
            technicianPosition={user?.position}
            radiusKm={rayonKm}
            interventions={results}
            fitToMarkers
          />
        </section>

        <section className="card">
          <h2>Résultats triés par distance ({results.length})</h2>
          {loading ? (
            <p className="muted">Recherche en cours...</p>
          ) : results.length === 0 ? (
            <p className="muted">Aucune intervention disponible dans ce rayon.</p>
          ) : (
            <div className="form-stack">
              {results.map((item) => (
                <article key={item.id} className="status-card">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '0.5rem',
                    }}
                  >
                    <strong>{item.titre}</strong>
                    <span className="badge">{item.distanceKm.toFixed(2)} km</span>
                  </div>
                  <div className="muted">
                    Site : {item.nomDuSite} — Secteur : {item.secteur?.nom}
                  </div>
                  <div style={{ marginTop: '0.75rem' }}>
                    <button
                      type="button"
                      className="btn-primary"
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
