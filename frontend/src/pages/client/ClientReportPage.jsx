import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createInterventionRequest, getSitesRequest } from '../../services/api';

export default function ClientReportPage() {
  const navigate = useNavigate();
  const [sites, setSites] = useState([]);
  const [siteId, setSiteId] = useState('');
  const [titre, setTitre] = useState('');
  const [description, setDescription] = useState('');
  const [loadingSites, setLoadingSites] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getSitesRequest()
      .then((res) => {
        if (!active) return;
        const activeSites = (res.sites || []).filter((s) => s.secteur?.actif !== false);
        setSites(activeSites);
        if (activeSites.length > 0) {
          setSiteId(activeSites[0]._id);
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'Impossible de charger vos sites');
      })
      .finally(() => {
        if (active) setLoadingSites(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await createInterventionRequest({
        site: siteId,
        titre,
        description,
      });
      navigate(`/interventions/${res.intervention._id}`);
    } catch (err) {
      setError(err.message || 'Erreur lors du signalement');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="card">
      <h1>Signaler une panne</h1>
      <p className="muted">
        Sélectionnez un site en secteur actif pour déclencher une intervention.
      </p>

      {error && <div className="alert-error">{error}</div>}

      {loadingSites ? (
        <p className="muted">Chargement des sites...</p>
      ) : sites.length === 0 ? (
        <p className="muted">
          Vous n&apos;avez aucun site éligible en secteur actif. Créez un site d&apos;abord.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="form-stack">
          <label className="form-field">
            <span>Site concerné</span>
            <select required value={siteId} onChange={(e) => setSiteId(e.target.value)}>
              {sites.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.nom} ({s.secteur?.nom})
                </option>
              ))}
            </select>
          </label>

          <label className="form-field">
            <span>Titre de la panne</span>
            <input
              type="text"
              required
              minLength={3}
              maxLength={150}
              value={titre}
              onChange={(e) => setTitre(e.target.value)}
              placeholder="Ex. Fuite sur vanne principale"
            />
          </label>

          <label className="form-field">
            <span>Description détaillée</span>
            <textarea
              required
              minLength={5}
              maxLength={2000}
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Décrivez le symptôme, l'urgence et l'accès..."
            />
          </label>

          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? 'Envoi du signalement...' : 'Signaler la panne'}
          </button>
        </form>
      )}
    </section>
  );
}
