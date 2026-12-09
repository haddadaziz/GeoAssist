import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import GeoMap from '../components/GeoMap';
import {
  addInterventionNoteRequest,
  getInterventionByIdRequest,
} from '../services/api';

export default function InterventionDetailPage() {
  const { id } = useParams();
  const [intervention, setIntervention] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [noteText, setNoteText] = useState('');
  const [noteError, setNoteError] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getInterventionByIdRequest(id);
      setIntervention(res.intervention);
    } catch (err) {
      setError(err.message || "Impossible de charger le détail de l'intervention");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const handleAddNote = async (e) => {
    e.preventDefault();
    const trimmed = noteText.trim();
    if (!trimmed || trimmed.length > 1000) {
      setNoteError('La note doit contenir entre 1 et 1000 caractères.');
      return;
    }

    setNoteError('');
    setSavingNote(true);
    try {
      const res = await addInterventionNoteRequest(id, trimmed);
      setIntervention(res.intervention);
      setNoteText('');
    } catch (err) {
      setNoteError(err.message || "Impossible d'ajouter la note");
    } finally {
      setSavingNote(false);
    }
  };

  if (loading) {
    return (
      <section className="card">
        <p className="muted">Chargement...</p>
      </section>
    );
  }

  if (error || !intervention) {
    return (
      <section className="card">
        <div className="alert-error">{error || 'Intervention introuvable'}</div>
      </section>
    );
  }

  const isClosed = intervention.statut === 'Terminée';

  return (
    <div>
      <section className="card">
        <span className="badge">{intervention.statut}</span>
        <h1 style={{ marginTop: '0.75rem' }}>{intervention.titre}</h1>
        <p>{intervention.description}</p>
        <div className="grid-2" style={{ marginTop: '1rem' }}>
          <div className="status-card">
            <div>
              <strong>Site :</strong> {intervention.site?.nom}
            </div>
            <div>
              <strong>Adresse :</strong> {intervention.site?.adresse}
            </div>
            <div>
              <strong>Secteur :</strong> {intervention.secteur?.code} — {intervention.secteur?.nom}
            </div>
            <div>
              <strong>Client :</strong> {intervention.client?.nom}
            </div>
            <div>
              <strong>Technicien :</strong>{' '}
              {intervention.technicien?.nom || 'En attente de prise en charge'}
            </div>
            {intervention.clotureeLe && (
              <div>
                <strong>Clôturée le :</strong>{' '}
                {new Date(intervention.clotureeLe).toLocaleString('fr-FR')}
              </div>
            )}
          </div>
          <GeoMap
            height="240px"
            interventions={[intervention]}
            fitToMarkers
            showLegend={false}
          />
        </div>
      </section>

      <div className="grid-2">
        <section className="card">
          <h2>Historique des statuts</h2>
          {intervention.historique?.length ? (
            <ul className="form-stack" style={{ listStyle: 'none', padding: 0 }}>
              {intervention.historique.map((entry, idx) => (
                <li key={entry._id || idx} className="status-card">
                  <strong>{entry.statut}</strong> — {entry.acteur?.nom || entry.role} (
                  {new Date(entry.date).toLocaleString('fr-FR')})
                  {entry.commentaire && <div className="muted">{entry.commentaire}</div>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">Aucun historique enregistré.</p>
          )}
        </section>

        <section className="card">
          <h2>Journal & notes</h2>
          {isClosed ? (
            <p className="muted">
              Intervention clôturée : le journal reste consultable en lecture seule.
            </p>
          ) : (
            <form onSubmit={handleAddNote} className="form-stack" style={{ marginBottom: '1rem' }}>
              {noteError && <div className="alert-error">{noteError}</div>}
              <label className="form-field">
                <span>Nouvelle observation ({noteText.length}/1000)</span>
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Ajoutez une observation terrain ou précision client..."
                />
              </label>
              <button type="submit" className="btn-primary" disabled={savingNote}>
                {savingNote ? 'Envoi...' : 'Ajouter la note'}
              </button>
            </form>
          )}

          {intervention.notes?.length ? (
            <ul className="form-stack" style={{ listStyle: 'none', padding: 0 }}>
              {intervention.notes.map((note, idx) => (
                <li key={note._id || idx} className="status-card">
                  <div>
                    <strong>{note.auteur?.nom || note.role}</strong> (
                    {new Date(note.date).toLocaleString('fr-FR')})
                  </div>
                  <p style={{ margin: '0.35rem 0 0' }}>{note.texte}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">Aucune note pour le moment.</p>
          )}
        </section>
      </div>
    </div>
  );
}
