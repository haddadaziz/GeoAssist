import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Crosshair,
  MapPin,
  Power,
  Save,
} from 'lucide-react';
import GeoMap from '../../components/GeoMap';
import StatusBadge from '../../components/StatusBadge';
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
          ? 'Statut mis à jour : disponible.'
          : 'Statut mis à jour : indisponible.'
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
      setFeedback('Position enregistrée.');
    } catch (err) {
      setError(err.message || "Erreur lors de l'enregistrement");
    } finally {
      setSavingPos(false);
    }
  };

  return (
    <div>
      <header className="page-header">
        <div>
          <div className="page-eyebrow">Espace Technicien</div>
          <h1>Ma position & disponibilité</h1>
          <p className="page-subtitle">
            Déclarez votre statut et votre localisation pour accéder aux demandes proches.
          </p>
        </div>
        <StatusBadge label={user?.disponible ? 'Disponible' : 'Indisponible'} />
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

      <div className="grid-2" style={{ marginBottom: '1.25rem' }}>
        <section className="panel" style={{ marginBottom: 0 }}>
          <div className="panel-header">
            <h2>Disponibilité</h2>
            <StatusBadge label={user?.disponible ? 'Disponible' : 'Indisponible'} />
          </div>
          <p className="muted text-sm" style={{ marginBottom: '1rem' }}>
            Vous devez être disponible pour rechercher ou prendre en charge une intervention.
          </p>
          <button
            type="button"
            className={user?.disponible ? 'btn-secondary' : 'btn-accent'}
            onClick={handleToggleDispo}
            disabled={savingDispo}
          >
            <Power size={15} aria-hidden="true" />
            <span>
              {savingDispo
                ? 'Mise à jour...'
                : user?.disponible
                ? 'Passer indisponible'
                : 'Me déclarer disponible'}
            </span>
          </button>
        </section>

        <section className="panel" style={{ marginBottom: 0 }}>
          <div className="panel-header">
            <h2>Dernière position enregistrée</h2>
          </div>
          <div className="panel-muted">
            <div className="mono">
              <MapPin size={14} style={{ verticalAlign: 'text-bottom', marginRight: '0.35rem' }} aria-hidden="true" />
              {user?.position?.coordinates
                ? `${user.position.coordinates[1].toFixed(5)}, ${user.position.coordinates[0].toFixed(5)}`
                : 'Non renseignée'}
            </div>
            <div className="muted text-sm tabular" style={{ marginTop: '0.35rem' }}>
              Horodatage :{' '}
              {user?.positionMiseAJourLe
                ? new Date(user.positionMiseAJourLe).toLocaleString('fr-FR')
                : '—'}
            </div>
          </div>
        </section>
      </div>

      <section className="panel">
        <div className="panel-header">
          <div>
            <h2>Mettre à jour ma localisation</h2>
            <p className="muted text-sm">
              Utilisez le GPS du navigateur ou cliquez sur la carte en repli manuel.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn-primary btn-sm"
              onClick={handleGeolocate}
              disabled={locating || savingPos}
            >
              <Crosshair size={15} aria-hidden="true" />
              <span>{locating ? 'Localisation...' : 'Position navigateur'}</span>
            </button>
            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={handleSaveManualPosition}
              disabled={savingPos || !selectedPoint}
            >
              <Save size={15} aria-hidden="true" />
              <span>{savingPos ? 'Enregistrement...' : 'Enregistrer le point'}</span>
            </button>
          </div>
        </div>

        <GeoMap
          height="400px"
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
