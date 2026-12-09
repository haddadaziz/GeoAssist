import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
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

  return (
    <section className="card">
      <h1>Mes missions</h1>
      <p className="muted">
        Démarrez votre mission prise en charge puis clôturez-la une fois l&apos;intervention terminée.
      </p>

      {error && <div className="alert-error">{error}</div>}
      {feedback && <div className="alert-success">{feedback}</div>}

      {loading ? (
        <p className="muted">Chargement des missions...</p>
      ) : missions.length === 0 ? (
        <p className="muted">
          Aucune mission assignée. Consultez <Link to="/technicien/proches">Demandes proches</Link>.
        </p>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th>Titre</th>
              <th>Site</th>
              <th>Secteur</th>
              <th>Statut</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {missions.map((mission) => (
              <tr key={mission._id}>
                <td>{mission.titre}</td>
                <td>{mission.site?.nom || '-'}</td>
                <td>{mission.secteur?.nom || '-'}</td>
                <td>
                  <span className="badge">{mission.statut}</span>
                </td>
                <td style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  {mission.statut === 'Affectée' && (
                    <button
                      type="button"
                      className="btn-primary"
                      disabled={updatingId === mission._id}
                      onClick={() => handleTransition(mission._id, 'En cours')}
                    >
                      Démarrer
                    </button>
                  )}
                  {mission.statut === 'En cours' && (
                    <button
                      type="button"
                      className="btn-primary"
                      disabled={updatingId === mission._id}
                      onClick={() => handleTransition(mission._id, 'Terminée')}
                    >
                      Terminer
                    </button>
                  )}
                  <Link className="btn-secondary" to={`/interventions/${mission._id}`}>
                    Détail / Notes
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
