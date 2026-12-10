import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Clock,
  Layers,
  RotateCcw,
} from 'lucide-react';
import StatusBadge from '../../components/StatusBadge';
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
  const closedSectors = stats.filter(
    (s) => s.delaiMoyenMinutes !== null && s.delaiMoyenMinutes !== undefined && s.terminees > 0
  );
  const avgGlobal =
    closedSectors.length > 0
      ? Math.round(
          closedSectors.reduce((acc, s) => acc + s.delaiMoyenMinutes * s.terminees, 0) /
            closedSectors.reduce((acc, s) => acc + s.terminees, 0)
        )
      : null;

  return (
    <div>
      <header className="page-header">
        <div>
          <div className="page-eyebrow">Espace Client</div>
          <h1>Indicateurs par secteur</h1>
          <p className="page-subtitle">
            Volume de demandes et délai moyen de résolution sur la période sélectionnée.
          </p>
        </div>
      </header>

      <section className="panel">
        <div
          style={{
            display: 'flex',
            gap: '1rem',
            alignItems: 'flex-end',
            flexWrap: 'wrap',
          }}
        >
          <label className="form-field" style={{ minWidth: '180px' }}>
            <span>Date de début</span>
            <input
              type="date"
              value={dateDebut}
              onChange={(e) => setDateDebut(e.target.value)}
            />
          </label>
          <label className="form-field" style={{ minWidth: '180px' }}>
            <span>Date de fin</span>
            <input
              type="date"
              value={dateFin}
              onChange={(e) => setDateFin(e.target.value)}
            />
          </label>
          {(dateDebut || dateFin) && (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setDateDebut('');
                setDateFin('');
              }}
            >
              <RotateCcw size={15} aria-hidden="true" />
              <span>Réinitialiser</span>
            </button>
          )}
        </div>
      </section>

      <div className="grid-kpi">
        <div className="kpi-card">
          <span className="kpi-label">
            <span>Total signalements</span>
            <Layers size={16} color="var(--text-muted)" aria-hidden="true" />
          </span>
          <span className="kpi-value">{totalSignalements}</span>
        </div>

        <div className="kpi-card">
          <span className="kpi-label">
            <span>Interventions clôturées</span>
            <CheckCircle2 size={16} color="var(--emerald-600)" aria-hidden="true" />
          </span>
          <span className="kpi-value">{totalTerminees}</span>
        </div>

        <div className="kpi-card">
          <span className="kpi-label">
            <span>Délai moyen global</span>
            <Clock size={16} color="var(--teal-700)" aria-hidden="true" />
          </span>
          <span className="kpi-value">
            {avgGlobal !== null ? `${avgGlobal} min` : '—'}
          </span>
        </div>
      </div>

      <section className="panel">
        <div className="panel-header">
          <h2>Détail par secteur</h2>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            <AlertCircle size={17} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <p className="muted">Chargement des statistiques...</p>
        ) : stats.length === 0 ? (
          <div className="empty-state">
            <BarChart3 size={22} aria-hidden="true" />
            <p>Aucune intervention trouvée sur cette période.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Secteur</th>
                  <th>État</th>
                  <th>Total</th>
                  <th>Terminées</th>
                  <th>Taux de clôture</th>
                  <th>Délai moyen</th>
                </tr>
              </thead>
              <tbody>
                {stats.map((row) => {
                  const rate = row.total > 0 ? Math.round((row.terminees / row.total) * 100) : 0;
                  return (
                    <tr key={row.secteurId}>
                      <td className="mono">{row.code}</td>
                      <td style={{ fontWeight: 500 }}>{row.nom}</td>
                      <td>
                        <StatusBadge label={row.actif ? 'Actif' : 'Inactif'} />
                      </td>
                      <td className="tabular">{row.total}</td>
                      <td className="tabular">{row.terminees}</td>
                      <td>
                        <span className="progress-track" aria-hidden="true">
                          <span className="progress-fill" style={{ width: `${rate}%`, display: 'block' }} />
                        </span>
                        <span className="tabular text-sm muted">{rate}%</span>
                      </td>
                      <td className="tabular">
                        {row.delaiMoyenMinutes !== null && row.delaiMoyenMinutes !== undefined
                          ? `${row.delaiMoyenMinutes} min`
                          : 'Non renseigné'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
