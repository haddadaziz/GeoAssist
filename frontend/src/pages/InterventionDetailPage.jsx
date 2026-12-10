import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Lock, MessageSquarePlus } from 'lucide-react';
import GeoMap from '../components/GeoMap';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import {
  addInterventionNoteRequest,
  getInterventionByIdRequest,
} from '../services/api';

export default function InterventionDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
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

  const backPath =
    user?.role === 'technicien' ? '/technicien/missions' : '/client/interventions';

  if (loading) {
    return (
      <section className="panel">
        <p className="muted">Chargement de l&apos;intervention...</p>
      </section>
    );
  }

  if (error || !intervention) {
    return (
      <section className="panel">
        <div className="alert alert-error" role="alert">
          <AlertCircle size={17} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
          <span>{error || 'Intervention introuvable'}</span>
        </div>
        <Link className="btn-secondary btn-sm" to={backPath}>
          <ArrowLeft size={14} aria-hidden="true" />
          <span>Retour</span>
        </Link>
      </section>
    );
  }

  const isClosed = intervention.statut === 'Terminée';

  return (
    <div>
      <header className="page-header">
        <div>
          <Link
            to={backPath}
            className="btn-ghost btn-sm"
            style={{ paddingLeft: 0, marginBottom: '0.4rem' }}
          >
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Retour à la liste</span>
          </Link>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <h1>{intervention.titre}</h1>
            <StatusBadge label={intervention.statut} />
          </div>
          <p className="page-subtitle">{intervention.description}</p>
        </div>
      </header>

      <section className="panel">
        <div className="grid-2">
          <div className="panel-muted" style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
            <div className="text-sm">
              <span className="muted">Site : </span>
              <strong>{intervention.site?.nom}</strong>
            </div>
            <div className="text-sm">
              <span className="muted">Adresse : </span>
              {intervention.site?.adresse}
            </div>
            <div className="text-sm">
              <span className="muted">Secteur : </span>
              <span className="mono">{intervention.secteur?.code}</span> —{' '}
              {intervention.secteur?.nom}
            </div>
            <div className="text-sm">
              <span className="muted">Client : </span>
              {intervention.client?.nom}
            </div>
            <div className="text-sm">
              <span className="muted">Technicien affecté : </span>
              {intervention.technicien?.nom || 'En attente de prise en charge'}
            </div>
            <div className="text-sm tabular">
              <span className="muted">Créée le : </span>
              {new Date(intervention.createdAt).toLocaleString('fr-FR')}
            </div>
            {intervention.clotureeLe && (
              <div className="text-sm tabular">
                <span className="muted">Clôturée le : </span>
                {new Date(intervention.clotureeLe).toLocaleString('fr-FR')}
              </div>
            )}
          </div>

          <GeoMap
            height="250px"
            interventions={[intervention]}
            fitToMarkers
            showLegend={false}
          />
        </div>
      </section>

      <div className="grid-2">
        <section className="panel" style={{ marginBottom: 0 }}>
          <div className="panel-header">
            <h2>Historique des transitions</h2>
          </div>
          {intervention.historique?.length ? (
            <ul className="timeline">
              {intervention.historique.map((entry, idx) => (
                <li key={entry._id || idx} className="timeline-item">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <StatusBadge label={entry.statut} />
                    <span className="text-sm" style={{ fontWeight: 500 }}>
                      {entry.acteur?.nom || entry.role}
                    </span>
                  </div>
                  <div className="muted text-sm tabular" style={{ marginTop: '0.2rem' }}>
                    {new Date(entry.date).toLocaleString('fr-FR')}
                    {entry.commentaire ? ` — ${entry.commentaire}` : ''}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted text-sm">Aucun historique enregistré.</p>
          )}
        </section>

        <section className="panel" style={{ marginBottom: 0 }}>
          <div className="panel-header">
            <h2>Journal & observations</h2>
          </div>

          {isClosed ? (
            <div className="panel-muted text-sm muted" style={{ marginBottom: '1rem' }}>
              <Lock size={14} style={{ verticalAlign: 'text-bottom', marginRight: '0.35rem' }} aria-hidden="true" />
              Intervention clôturée : le journal reste consultable en lecture seule.
            </div>
          ) : (
            <form onSubmit={handleAddNote} className="form-stack" style={{ marginBottom: '1.25rem' }}>
              {noteError && (
                <div className="alert alert-error" role="alert">
                  <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
                  <span>{noteError}</span>
                </div>
              )}
              <label className="form-field">
                <span>Nouvelle note ({noteText.length}/1000)</span>
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Ajoutez une observation terrain ou une précision..."
                />
              </label>
              <button type="submit" className="btn-primary btn-sm" disabled={savingNote}>
                <MessageSquarePlus size={15} aria-hidden="true" />
                <span>{savingNote ? 'Enregistrement...' : 'Ajouter la note'}</span>
              </button>
            </form>
          )}

          {intervention.notes?.length ? (
            <div className="form-stack">
              {intervention.notes.map((note, idx) => (
                <article key={note._id || idx} className="panel-muted">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: '0.5rem',
                      fontSize: '0.82rem',
                    }}
                  >
                    <strong>{note.auteur?.nom || note.role}</strong>
                    <span className="muted tabular">
                      {new Date(note.date).toLocaleString('fr-FR')}
                    </span>
                  </div>
                  <p className="text-sm" style={{ marginTop: '0.35rem' }}>
                    {note.texte}
                  </p>
                </article>
              ))}
            </div>
          ) : (
            <p className="muted text-sm">Aucune note pour le moment.</p>
          )}
        </section>
      </div>
    </div>
  );
}
