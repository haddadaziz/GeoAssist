import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Play,
  SquareCheck,
  Wrench,
} from 'lucide-react';
import StatusBadge from '../../components/StatusBadge';
import {
  getInterventionsRequest,
  updateInterventionStatusRequest,
} from '../../services/api';

export default function TechMissionsPage() {
  const [missions, setMissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadMissions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getInterventionsRequest();
      setMissions(res.interventions || []);
    } catch (err) {
      setError(err.message || 'Impossible de charger vos missions');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMissions();
  }, [loadMissions]);

  const handleTransition = async (id, nextStatus) => {
    setError('');
    setFeedback('');
    setUpdatingId(id);
    try {
      await updateInterventionStatusRequest(id, nextStatus);
      setFeedback(`Statut mis à jour : ${nextStatus}.`);
      await loadMissions();
    } catch (err) {
      setError(err.message || 'Transition refusée');
    } finally {
      setUpdatingId(null);
    }
  };

  const activeMission = missions.find(
    (m) => m.statut === 'Affectée' || m.statut === 'En cours'
  );

  return (
    <div>
      <header className="page-header">
        <div>
          <div className="page-eyebrow">Espace Technicien</div>
          <h1>Mes missions</h1>
          <p className="page-subtitle">
            Pilotez votre intervention en cours et consultez votre historique.
          </p>
        </div>
        <Link className="btn-secondary btn-sm" to="/technicien/proches">
          Rechercher des demandes
        </Link>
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

      {activeMission && (
        <section className="panel" style={{ borderColor: 'var(--teal-600)' }}>
          <div className="panel-header">
            <div>
              <div className="page-eyebrow">Mission active</div>
              <h2>{activeMission.titre}</h2>
            </div>
            <StatusBadge label={activeMission.statut} />
          </div>
          <p className="muted text-sm" style={{ marginBottom: '1rem' }}>
            {activeMission.site?.nom} — {activeMission.site?.adresse} ({activeMission.secteur?.nom})
          </p>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            {activeMission.statut === 'Affectée' && (
              <button
                type="button"
                className="btn-primary"
                disabled={updatingId === activeMission._id}
                onClick={() => handleTransition(activeMission._id, 'En cours')}
              >
                <Play size={15} aria-hidden="true" />
                <span>Démarrer l&apos;intervention</span>
              </button>
            )}
            {activeMission.statut === 'En cours' && (
              <button
                type="button"
                className="btn-accent"
                disabled={updatingId === activeMission._id}
                onClick={() => handleTransition(activeMission._id, 'Terminée')}
              >
                <SquareCheck size={15} aria-hidden="true" />
                <span>Terminer l&apos;intervention</span>
              </button>
            )}
            <Link className="btn-secondary" to={`/interventions/${activeMission._id}`}>
              <span>Détail & journal</span>
              <ExternalLink size={14} aria-hidden="true" />
            </Link>
          </div>
        </section>
      )}

      <section className="panel">
        <div className="panel-header">
          <h2>Toutes mes missions ({missions.length})</h2>
        </div>

        {loading ? (
          <p className="muted">Chargement des missions...</p>
        ) : missions.length === 0 ? (
          <div className="empty-state">
            <Wrench size={22} aria-hidden="true" />
            <p>Aucune mission assignée pour le moment.</p>
            <Link className="btn-primary btn-sm" to="/technicien/proches">
              Voir les demandes proches
            </Link>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Titre</th>
                  <th>Site</th>
                  <th>Secteur</th>
                  <th>Statut</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {missions.map((mission) => (
                  <tr key={mission._id}>
                    <td style={{ fontWeight: 500 }}>{mission.titre}</td>
                    <td>{mission.site?.nom || '-'}</td>
                    <td className="muted">{mission.secteur?.nom || '-'}</td>
                    <td>
                      <StatusBadge label={mission.statut} />
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                        {mission.statut === 'Affectée' && (
                          <button
                            type="button"
                            className="btn-primary btn-sm"
                            disabled={updatingId === mission._id}
                            onClick={() => handleTransition(mission._id, 'En cours')}
                          >
                            Démarrer
                          </button>
                        )}
                        {mission.statut === 'En cours' && (
                          <button
                            type="button"
                            className="btn-accent btn-sm"
                            disabled={updatingId === mission._id}
                            onClick={() => handleTransition(mission._id, 'Terminée')}
                          >
                            Terminer
                          </button>
                        )}
                        <Link className="btn-secondary btn-sm" to={`/interventions/${mission._id}`}>
                          <span>Détail</span>
                          <ExternalLink size={13} aria-hidden="true" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
