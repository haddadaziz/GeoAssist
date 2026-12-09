import { useCallback, useEffect, useState } from 'react';
import { getClientStatsBySectorRequest } from '../../services/api';

export default function ClientStatsPage() {
  const [dateDebut, setDateDebut] = useState('');
  const [dateFin, setDateFin] = useState('');
  const [stats, setStats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getClientStatsBySectorRequest({ dateDebut, dateFin });
      setStats(res.statistiques || []);
    } catch (err) {
      setError(err.message || 'Impossible de charger les indicateurs');
    } finally {
      setLoading(false);
    }
  }, [dateDebut, dateFin]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const totalSignalements = stats.reduce((acc, s) => acc + s.total, 0);
  const totalTerminees = stats.reduce((acc, s) => acc + s.terminees, 0);

  return (
    <div>
      <section className="card">
        <h1>Indicateurs par secteur</h1>
        <p className="muted">
          Suivez le volume d&apos;interventions et le délai moyen de résolution par secteur sur la
          période souhaitée.
        </p>

        <div
          style={{
            display: 'flex',
            gap: '1rem',
            alignItems: 'flex-end',
            flexWrap: 'wrap',
            marginTop: '1rem',
          }}
        >
          <label className="form-field">
            <span>Date de début</span>
            <input
              type="date"
              value={dateDebut}
              onChange={(e) => setDateDebut(e.target.value)}
            />
          </label>
          <label className="form-field">
            <span>Date de fin</span>
            <input
              type="date"
              value={dateFin}
              onChange={(e) => setDateFin(e.target.value)}
            />
          </label>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              setDateDebut('');
              setDateFin('');
            }}
          >
            Réinitialiser
          </button>
        </div>

        <div className="grid-2" style={{ marginTop: '1.25rem' }}>
          <div className="status-card">
            <strong>Total signalements :</strong> {totalSignalements}
          </div>
          <div className="status-card">
            <strong>Interventions clôturées :</strong> {totalTerminees}
          </div>
        </div>
      </section>

      <section className="card">
        {error && <div className="alert-error">{error}</div>}
        {loading ? (
          <p className="muted">Chargement des statistiques...</p>
        ) : stats.length === 0 ? (
          <p className="muted">Aucune intervention trouvée sur cette période.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Secteur</th>
                <th>État</th>
                <th>Total</th>
                <th>Terminées</th>
                <th>Délai moyen (min)</th>
              </tr>
            </thead>
            <tbody>
              {stats.map((row) => (
                <tr key={row.secteurId}>
                  <td>{row.code}</td>
                  <td>{row.nom}</td>
                  <td>
                    <span className="badge">{row.actif ? 'Actif' : 'Inactif'}</span>
                  </td>
                  <td>{row.total}</td>
                  <td>{row.terminees}</td>
                  <td>
                    {row.delaiMoyenMinutes !== null && row.delaiMoyenMinutes !== undefined
                      ? `${row.delaiMoyenMinutes} min`
                      : 'Non renseigné'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
