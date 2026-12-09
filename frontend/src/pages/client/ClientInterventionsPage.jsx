import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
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
      <section className="card">
        <h1>Mes signalements</h1>
        <p className="muted">Filtrez vos demandes d&apos;intervention par statut et secteur.</p>

        <div className="grid-2" style={{ marginTop: '1rem' }}>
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

      <section className="card">
        {error && <div className="alert-error">{error}</div>}
        {loading ? (
          <p className="muted">Chargement des signalements...</p>
        ) : interventions.length === 0 ? (
          <p className="muted">Aucun signalement ne correspond à ces filtres.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Titre</th>
                <th>Site</th>
                <th>Secteur</th>
                <th>Statut</th>
                <th>Technicien</th>
                <th>Créée le</th>
                <th>Détail</th>
              </tr>
            </thead>
            <tbody>
              {interventions.map((item) => (
                <tr key={item._id}>
                  <td>{item.titre}</td>
                  <td>{item.site?.nom || '-'}</td>
                  <td>{item.secteur?.nom || '-'}</td>
                  <td>
                    <span className="badge">{item.statut}</span>
                  </td>
                  <td>{item.technicien?.nom || 'Non affecté'}</td>
                  <td>{new Date(item.createdAt).toLocaleString('fr-FR')}</td>
                  <td>
                    <Link className="btn-secondary" to={`/interventions/${item._id}`}>
                      Voir
                    </Link>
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
