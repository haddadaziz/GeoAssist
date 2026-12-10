import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ClipboardList, ExternalLink, Plus } from 'lucide-react';
import StatusBadge from '../../components/StatusBadge';
import { getInterventionsRequest, getSecteursRequest } from '../../services/api';

const STATUT_OPTIONS = [
  'À prendre en charge',
  'Affectée',
  'En cours',
  'Terminée',
];

export default function ClientInterventionsPage() {
  const [interventions, setInterventions] = useState([]);
  const [secteurs, setSecteurs] = useState([]);
  const [statut, setStatut] = useState('');
  const [secteur, setSecteur] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getSecteursRequest()
      .then((res) => setSecteurs(res.secteurs || []))
      .catch(() => {});
  }, []);

  const loadInterventions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getInterventionsRequest({ statut, secteur });
      setInterventions(res.interventions || []);
    } catch (err) {
      setError(err.message || 'Impossible de charger vos signalements');
    } finally {
      setLoading(false);
    }
  }, [statut, secteur]);

  useEffect(() => {
    loadInterventions();
  }, [loadInterventions]);

  return (
    <div>
      <header className="page-header">
        <div>
          <div className="page-eyebrow">Espace Client</div>
          <h1>Mes signalements</h1>
          <p className="page-subtitle">
            Consultez et filtrez vos demandes d&apos;intervention par statut et secteur.
          </p>
        </div>
        <Link className="btn-primary" to="/client/signaler">
          <Plus size={16} aria-hidden="true" />
          <span>Signaler une panne</span>
        </Link>
      </header>

      <section className="panel">
        <div className="grid-2">
          <label className="form-field">
            <span>Statut</span>
            <select value={statut} onChange={(e) => setStatut(e.target.value)}>
              <option value="">Tous les statuts</option>
              {STATUT_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>

          <label className="form-field">
            <span>Secteur</span>
            <select value={secteur} onChange={(e) => setSecteur(e.target.value)}>
              <option value="">Tous les secteurs</option>
              {secteurs.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.code} — {s.nom}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <h2>Historique des demandes ({interventions.length})</h2>
          {(statut || secteur) && (
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={() => {
                setStatut('');
                setSecteur('');
              }}
            >
              Réinitialiser les filtres
            </button>
          )}
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            <AlertCircle size={17} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <p className="muted">Chargement des signalements...</p>
        ) : interventions.length === 0 ? (
          <div className="empty-state">
            <ClipboardList size={22} aria-hidden="true" />
            <p>Aucun signalement ne correspond à ces filtres.</p>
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
                  <th>Technicien</th>
                  <th>Créée le</th>
                  <th style={{ textAlign: 'right' }}>Détail</th>
                </tr>
              </thead>
              <tbody>
                {interventions.map((item) => (
                  <tr key={item._id}>
                    <td style={{ fontWeight: 500 }}>{item.titre}</td>
                    <td>{item.site?.nom || '-'}</td>
                    <td className="muted">{item.secteur?.nom || '-'}</td>
                    <td>
                      <StatusBadge label={item.statut} />
                    </td>
                    <td>{item.technicien?.nom || <span className="muted">En attente</span>}</td>
                    <td className="tabular text-sm muted">
                      {new Date(item.createdAt).toLocaleDateString('fr-FR')}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <Link className="btn-secondary btn-sm" to={`/interventions/${item._id}`}>
                        <span>Ouvrir</span>
                        <ExternalLink size={13} aria-hidden="true" />
                      </Link>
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
