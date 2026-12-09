import { useState } from 'react';
import GeoMap from '../../components/GeoMap';
import { useAuth } from '../../context/AuthContext';
import {
  updateTechDisponibiliteRequest,
  updateTechPositionRequest,
} from '../../services/api';

export default function TechPositionPage() {
  const { user, setUser } = useAuth();
  const [selectedPoint, setSelectedPoint] = useState(user?.position || null);
  const [savingPos, setSavingPos] = useState(false);
  const [savingDispo, setSavingDispo] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const handleToggleDispo = async () => {
    setError('');
    setFeedback('');
    setSavingDispo(true);
    try {
      const res = await updateTechDisponibiliteRequest(!user?.disponible);
      setUser(res.user);
      setFeedback(
        res.user.disponible
          ? 'Vous êtes maintenant déclaré disponible.'
          : 'Vous êtes maintenant déclaré indisponible.'
      );
    } catch (err) {
      setError(err.message || 'Impossible de modifier la disponibilité');
    } finally {
      setSavingDispo(false);
    }
  };

  const handleGeolocate = () => {
    setError('');
    setFeedback('');
    if (!navigator.geolocation) {
      setError('Géolocalisation indisponible : cliquez sur la carte pour saisir votre position.');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const point = {
          type: 'Point',
          coordinates: [
            Number(pos.coords.longitude.toFixed(6)),
            Number(pos.coords.latitude.toFixed(6)),
          ],
        };
        setSelectedPoint(point);
        setLocating(false);
        try {
          setSavingPos(true);
          const res = await updateTechPositionRequest(point);
          setUser(res.user);
          setFeedback('Position GPS enregistrée.');
        } catch (err) {
          setError(err.message || "Erreur lors de l'enregistrement de la position");
        } finally {
          setSavingPos(false);
        }
      },
      () => {
        setLocating(false);
        setError(
          'Géolocalisation refusée ou indisponible. Cliquez directement sur la carte pour définir votre position.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSaveManualPosition = async () => {
    if (!selectedPoint) {
      setError('Sélectionnez un point sur la carte avant d’enregistrer.');
      return;
    }
    setError('');
    setFeedback('');
    setSavingPos(true);
    try {
      const res = await updateTechPositionRequest(selectedPoint);
      setUser(res.user);
      setFeedback('Position manuelle enregistrée.');
    } catch (err) {
      setError(err.message || "Erreur lors de l'enregistrement");
    } finally {
      setSavingPos(false);
    }
  };

  return (
    <div>
      <section className="card">
        <h1>Ma position & disponibilité</h1>
        <p className="muted">
          Déclarez votre disponibilité et mettez à jour votre position pour rechercher des
          interventions proches.
        </p>

        {error && <div className="alert-error">{error}</div>}
        {feedback && <div className="alert-success">{feedback}</div>}

        <div className="grid-2" style={{ marginTop: '1rem' }}>
          <div className="status-card">
            <div>
              <strong>Disponibilité actuelle :</strong>{' '}
              <span className="badge">
                {user?.disponible ? 'Disponible' : 'Indisponible'}
              </span>
            </div>
            <div style={{ marginTop: '0.75rem' }}>
              <button
                type="button"
                className="btn-primary"
                onClick={handleToggleDispo}
                disabled={savingDispo}
              >
                {savingDispo
                  ? 'Mise à jour...'
                  : user?.disponible
                  ? 'Passer indisponible'
                  : 'Me déclarer disponible'}
              </button>
            </div>
          </div>

          <div className="status-card">
            <div>
              <strong>Dernière position enregistrée :</strong>{' '}
              {user?.position?.coordinates
                ? `Lon ${user.position.coordinates[0]}, Lat ${user.position.coordinates[1]}`
                : 'Non renseignée'}
            </div>
            <div>
              <strong>Horodatage :</strong>{' '}
              {user?.positionMiseAJourLe
                ? new Date(user.positionMiseAJourLe).toLocaleString('fr-FR')
                : '-'}
            </div>
          </div>
        </div>
      </section>

      <section className="card">
        <h2>Mettre à jour ma position</h2>
        <p className="muted">
          Utilisez la géolocalisation du navigateur ou cliquez sur la carte en repli manuel.
        </p>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
          <button
            type="button"
            className="btn-primary"
            onClick={handleGeolocate}
            disabled={locating || savingPos}
          >
            {locating ? 'Localisation...' : 'Utiliser ma position navigateur'}
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={handleSaveManualPosition}
            disabled={savingPos || !selectedPoint}
          >
            {savingPos ? 'Enregistrement...' : 'Enregistrer le point sélectionné'}
          </button>
        </div>

        <GeoMap
          height="380px"
          selectable
          selectedPoint={selectedPoint}
          onSelectPoint={setSelectedPoint}
          technicianPosition={user?.position}
          fitToMarkers={Boolean(user?.position || selectedPoint)}
        />
      </section>
    </div>
  );
}
