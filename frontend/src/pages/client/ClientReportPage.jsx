import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Building2, Send } from 'lucide-react';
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

  const selectedSite = sites.find((s) => s._id === siteId);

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
    <div style={{ maxWidth: '720px' }}>
      <header className="page-header">
        <div>
          <div className="page-eyebrow">Espace Client</div>
          <h1>Signaler une panne</h1>
          <p className="page-subtitle">
            Créez une demande géolocalisée à partir d&apos;un de vos sites en secteur actif.
          </p>
        </div>
        <Link className="btn-secondary btn-sm" to="/client/interventions">
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Mes signalements</span>
        </Link>
      </header>

      <section className="panel">
        {error && (
          <div className="alert alert-error" role="alert">
            <AlertCircle size={17} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {loadingSites ? (
          <p className="muted">Chargement des sites éligibles...</p>
        ) : sites.length === 0 ? (
          <div className="empty-state">
            <Building2 size={22} aria-hidden="true" />
            <p>Aucun site éligible en secteur actif.</p>
            <Link className="btn-primary btn-sm" to="/client/sites">
              Créer un site
            </Link>
          </div>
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

            {selectedSite && (
              <div className="panel-muted text-sm">
                <div>
                  <strong>Adresse :</strong> {selectedSite.adresse}
                </div>
                <div className="muted">
                  Secteur : <span className="mono">{selectedSite.secteur?.code}</span> —{' '}
                  {selectedSite.secteur?.nom}
                </div>
              </div>
            )}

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
                placeholder="Symptômes constatés, impact et consignes d'accès..."
              />
            </label>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" className="btn-primary" disabled={submitting}>
                <Send size={15} aria-hidden="true" />
                <span>{submitting ? 'Création en cours...' : 'Envoyer le signalement'}</span>
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
