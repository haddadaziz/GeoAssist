import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Lock,
  MapPin,
  Pencil,
  Plus,
} from 'lucide-react';
import GeoMap from '../../components/GeoMap';
import StatusBadge from '../../components/StatusBadge';
import {
  createSiteRequest,
  getSecteursRequest,
  getSitesRequest,
  updateSiteRequest,
} from '../../services/api';

export default function ClientSitesPage() {
  const [secteurs, setSecteurs] = useState([]);
  const [sites, setSites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [nom, setNom] = useState('');
  const [adresse, setAdresse] = useState('');
  const [secteurId, setSecteurId] = useState('');
  const [selectedPoint, setSelectedPoint] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [editingSite, setEditingSite] = useState(null);
  const [editForm, setEditForm] = useState({ nom: '', adresse: '', secteur: '' });
  const [editPoint, setEditPoint] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [secRes, siteRes] = await Promise.all([
        getSecteursRequest({ actif: true }),
        getSitesRequest(),
      ]);
      const activeSecteurs = secRes.secteurs || [];
      setSecteurs(activeSecteurs);
      setSites(siteRes.sites || []);
      if (activeSecteurs.length > 0 && !secteurId) {
        setSecteurId(activeSecteurs[0]._id);
      }
    } catch (err) {
      setError(err.message || 'Impossible de charger les secteurs et sites');
    } finally {
      setLoading(false);
    }
  }, [secteurId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');

    if (!selectedPoint) {
      setError('Cliquez sur la carte pour positionner le site avant validation.');
      return;
    }

    setSubmitting(true);
    try {
      await createSiteRequest({
        nom,
        adresse,
        secteur: secteurId,
        location: selectedPoint,
      });
      setNom('');
      setAdresse('');
      setSelectedPoint(null);
      setFeedback('Site créé avec succès.');
      await loadData();
    } catch (err) {
      setError(err.message || 'Erreur lors de la création du site');
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (site) => {
    setEditingSite(site);
    setEditForm({
      nom: site.nom,
      adresse: site.adresse,
      secteur: site.secteur?._id || '',
    });
    setEditPoint(site.location || null);
    setError('');
    setFeedback('');
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editingSite) return;
    setError('');
    setFeedback('');

    const payload = {
      nom: editForm.nom,
      adresse: editForm.adresse,
    };

    if (!editingSite.verrouilleGeo) {
      payload.secteur = editForm.secteur;
      if (editPoint) {
        payload.location = editPoint;
      }
    }

    try {
      await updateSiteRequest(editingSite._id, payload);
      setEditingSite(null);
      setFeedback('Site mis à jour.');
      await loadData();
    } catch (err) {
      setError(err.message || 'Erreur lors de la mise à jour du site');
    }
  };

  return (
    <div>
      <header className="page-header">
        <div>
          <div className="page-eyebrow">Espace Client</div>
          <h1>Mes sites & secteurs actifs</h1>
          <p className="page-subtitle">
            Gérez vos sites géolocalisés et rattachez-les aux secteurs ouverts.
          </p>
        </div>
        <span className="status-badge status-neutral tabular">
          {sites.length} site{sites.length > 1 ? 's' : ''} · {secteurs.length} secteur
          {secteurs.length > 1 ? 's' : ''} actif{secteurs.length > 1 ? 's' : ''}
        </span>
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

      <div className="grid-split-form">
        <section className="panel" style={{ marginBottom: 0 }}>
          {editingSite ? (
            <>
              <div className="panel-header">
                <h2>Modifier : {editingSite.nom}</h2>
                {editingSite.verrouilleGeo && <StatusBadge label="Figé" />}
              </div>

              {editingSite.verrouilleGeo && (
                <div className="panel-muted text-sm muted" style={{ marginBottom: '1rem' }}>
                  <Lock size={14} style={{ verticalAlign: 'text-bottom', marginRight: '0.35rem' }} aria-hidden="true" />
                  Un signalement existe déjà : le point et le secteur sont verrouillés.
                </div>
              )}

              <form onSubmit={handleUpdate} className="form-stack">
                <label className="form-field">
                  <span>Nom du site</span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={editForm.nom}
                    onChange={(e) => setEditForm({ ...editForm, nom: e.target.value })}
                  />
                </label>

                <label className="form-field">
                  <span>Adresse</span>
                  <input
                    type="text"
                    required
                    minLength={3}
                    value={editForm.adresse}
                    onChange={(e) => setEditForm({ ...editForm, adresse: e.target.value })}
                  />
                </label>

                {!editingSite.verrouilleGeo && (
                  <label className="form-field">
                    <span>Secteur actif</span>
                    <select
                      value={editForm.secteur}
                      onChange={(e) => setEditForm({ ...editForm, secteur: e.target.value })}
                    >
                      {secteurs.map((s) => (
                        <option key={s._id} value={s._id}>
                          {s.code} — {s.nom}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                  <button type="submit" className="btn-primary">
                    Enregistrer
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setEditingSite(null)}
                  >
                    Annuler
                  </button>
                </div>
              </form>
            </>
          ) : (
            <>
              <div className="panel-header">
                <h2>Nouveau site localisé</h2>
              </div>
              <form onSubmit={handleCreate} className="form-stack">
                <label className="form-field">
                  <span>Nom du site</span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={nom}
                    onChange={(e) => setNom(e.target.value)}
                    placeholder="Ex. Agence Rabat Agdal"
                  />
                </label>

                <label className="form-field">
                  <span>Adresse</span>
                  <input
                    type="text"
                    required
                    minLength={3}
                    value={adresse}
                    onChange={(e) => setAdresse(e.target.value)}
                    placeholder="Ex. 24 Avenue Fal Ould Oumeir, Rabat"
                  />
                </label>

                <label className="form-field">
                  <span>Secteur actif</span>
                  <select
                    required
                    value={secteurId}
                    onChange={(e) => setSecteurId(e.target.value)}
                  >
                    {secteurs.length === 0 && <option value="">Aucun secteur actif</option>}
                    {secteurs.map((s) => (
                      <option key={s._id} value={s._id}>
                        {s.code} — {s.nom}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="form-field">
                  <span>Coordonnées (clic sur la carte)</span>
                  <div className="panel-muted mono">
                    <MapPin size={14} style={{ verticalAlign: 'text-bottom', marginRight: '0.35rem' }} aria-hidden="true" />
                    {selectedPoint
                      ? `${selectedPoint.coordinates[1].toFixed(5)}, ${selectedPoint.coordinates[0].toFixed(5)}`
                      : 'Aucun point sélectionné'}
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn-primary"
                  disabled={submitting || secteurs.length === 0}
                >
                  <Plus size={16} aria-hidden="true" />
                  <span>{submitting ? 'Création...' : 'Créer le site'}</span>
                </button>
              </form>
            </>
          )}
        </section>

        <section className="panel" style={{ marginBottom: 0 }}>
          <div className="panel-header">
            <h2>Carte des sites</h2>
            <span className="muted text-sm">
              {editingSite && !editingSite.verrouilleGeo
                ? 'Cliquez pour ajuster le point'
                : editingSite
                ? 'Coordonnées verrouillées'
                : 'Cliquez pour placer le nouveau site'}
            </span>
          </div>
          <GeoMap
            height="390px"
            selectable={!editingSite || !editingSite.verrouilleGeo}
            selectedPoint={editingSite ? editPoint : selectedPoint}
            onSelectPoint={editingSite ? setEditPoint : setSelectedPoint}
            sites={sites}
            fitToMarkers={sites.length > 0 && !selectedPoint && !editingSite}
          />
        </section>
      </div>

      <section className="panel" style={{ marginTop: '1.25rem' }}>
        <div className="panel-header">
          <h2>Sites enregistrés ({sites.length})</h2>
        </div>

        {loading ? (
          <p className="muted">Chargement des sites...</p>
        ) : sites.length === 0 ? (
          <div className="empty-state">
            <Building2 size={22} aria-hidden="true" />
            <p>Aucun site enregistré pour le moment.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Site</th>
                  <th>Adresse</th>
                  <th>Secteur</th>
                  <th>Coordonnées</th>
                  <th>État</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {sites.map((site) => (
                  <tr key={site._id}>
                    <td style={{ fontWeight: 500 }}>{site.nom}</td>
                    <td className="muted">{site.adresse}</td>
                    <td>
                      {site.secteur ? (
                        <span>
                          <span className="mono">{site.secteur.code}</span> · {site.secteur.nom}
                        </span>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td className="mono">
                      {site.location?.coordinates
                        ? `${site.location.coordinates[1].toFixed(4)}, ${site.location.coordinates[0].toFixed(4)}`
                        : '-'}
                    </td>
                    <td>
                      <StatusBadge label={site.verrouilleGeo ? 'Figé' : 'Modifiable'} />
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="btn-secondary btn-sm"
                        onClick={() => startEdit(site)}
                      >
                        <Pencil size={14} aria-hidden="true" />
                        <span>Modifier</span>
                      </button>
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
