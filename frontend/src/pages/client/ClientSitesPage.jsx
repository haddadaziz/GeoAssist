import { useCallback, useEffect, useState } from 'react';
import GeoMap from '../../components/GeoMap';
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
      setError('Veuillez cliquer sur la carte pour localiser le site.');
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
      <div className="card">
        <h1>Mes sites & secteurs actifs</h1>
        <p className="muted">
          Consultez vos sites géolocalisés et créez de nouveaux sites dans les secteurs actifs.
        </p>
        {error && <div className="alert-error">{error}</div>}
        {feedback && <div className="alert-success">{feedback}</div>}
      </div>

      <div className="grid-2">
        <section className="card">
          <h2>Créer un site localisé</h2>
          <form onSubmit={handleCreate} className="form-stack">
            <label className="form-field">
              <span>Nom du site</span>
              <input
                type="text"
                required
                minLength={2}
                value={nom}
                onChange={(e) => setNom(e.target.value)}
                placeholder="Ex. Entrepôt Paris Nord"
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
                placeholder="Ex. 12 rue de la Gare, Paris"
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
              <span>Position (cliquez sur la carte ci-contre)</span>
              <div className="status-card">
                {selectedPoint
                  ? `Lon: ${selectedPoint.coordinates[0]}, Lat: ${selectedPoint.coordinates[1]}`
                  : 'Aucun point sélectionné'}
              </div>
            </div>

            <button
              type="submit"
              className="btn-primary"
              disabled={submitting || secteurs.length === 0}
            >
              {submitting ? 'Création...' : 'Créer le site'}
            </button>
          </form>
        </section>

        <section className="card">
          <h2>Carte des sites</h2>
          <p className="muted">
            {editingSite && !editingSite.verrouilleGeo
              ? 'Mode édition : cliquez sur la carte pour déplacer le point du site.'
              : 'Cliquez sur la carte pour positionner un nouveau site.'}
          </p>
          <GeoMap
            height="360px"
            selectable={!editingSite || !editingSite.verrouilleGeo}
            selectedPoint={editingSite ? editPoint : selectedPoint}
            onSelectPoint={editingSite ? setEditPoint : setSelectedPoint}
            sites={sites}
            fitToMarkers={sites.length > 0 && !selectedPoint && !editingSite}
          />
        </section>
      </div>

      {editingSite && (
        <section className="card">
          <h2>Modifier : {editingSite.nom}</h2>
          {editingSite.verrouilleGeo && (
            <p className="muted">
              Un signalement existe déjà sur ce site : le secteur et les coordonnées sont figés.
            </p>
          )}
          <form onSubmit={handleUpdate} className="form-stack">
            <label className="form-field">
              <span>Nom</span>
              <input
                type="text"
                required
                value={editForm.nom}
                onChange={(e) => setEditForm({ ...editForm, nom: e.target.value })}
              />
            </label>
            <label className="form-field">
              <span>Adresse</span>
              <input
                type="text"
                required
                value={editForm.adresse}
                onChange={(e) => setEditForm({ ...editForm, adresse: e.target.value })}
              />
            </label>
            {!editingSite.verrouilleGeo && (
              <label className="form-field">
                <span>Secteur</span>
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
            <div style={{ display: 'flex', gap: '0.75rem' }}>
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
        </section>
      )}

      <section className="card">
        <h2>Liste de mes sites ({sites.length})</h2>
        {loading ? (
          <p className="muted">Chargement...</p>
        ) : sites.length === 0 ? (
          <p className="muted">Aucun site enregistré pour le moment.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Nom</th>
                <th>Adresse</th>
                <th>Secteur</th>
                <th>Coordonnées</th>
                <th>Statut géo</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {sites.map((site) => (
                <tr key={site._id}>
                  <td>{site.nom}</td>
                  <td>{site.adresse}</td>
                  <td>{site.secteur ? `${site.secteur.code} — ${site.secteur.nom}` : '-'}</td>
                  <td>
                    {site.location?.coordinates
                      ? `${site.location.coordinates[1].toFixed(4)}, ${site.location.coordinates[0].toFixed(4)}`
                      : '-'}
                  </td>
                  <td>{site.verrouilleGeo ? 'Figé (signalement)' : 'Modifiable'}</td>
                  <td>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => startEdit(site)}
                    >
                      Modifier
                    </button>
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
