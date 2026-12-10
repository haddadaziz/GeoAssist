import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowRight, Compass, Lock, MapPin } from 'lucide-react';
import { checkApiHealth } from '../services/api';
import GeoMap from '../components/GeoMap';
import StatusBadge from '../components/StatusBadge';

export default function HomePage() {
  const [apiOnline, setApiOnline] = useState(null);

  useEffect(() => {
    let active = true;
    checkApiHealth()
      .then(() => {
        if (active) setApiOnline(true);
      })
      .catch(() => {
        if (active) setApiOnline(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const statusLabel =
    apiOnline === null ? 'Vérification...' : apiOnline ? 'Disponible' : 'Indisponible';

  return (
    <main className="home-container">
      <section className="home-hero">
        <div>
          <StatusBadge label={`API ${statusLabel}`} />
          <h1 className="home-title">
            Pilotage d&apos;interventions terrain par proximité
          </h1>
          <p className="home-lead">
            Centralisez vos sites géolocalisés, qualifiez les signalements clients et
            affectez les interventions disponibles au technicien le plus proche.
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <Link className="btn-primary" to="/login">
              <span>Accéder à mon espace</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="panel" style={{ marginBottom: 0, padding: '0.75rem' }}>
          <GeoMap height="330px" showLegend={false} />
        </div>
      </section>

      <section className="feature-strip" aria-label="Capacités clés">
        <article className="feature-item">
          <MapPin size={18} strokeWidth={1.85} color="var(--teal-700)" aria-hidden="true" />
          <h2>Sites GeoJSON</h2>
          <p className="muted text-sm">
            Localisation exacte sur carte et rattachement à un secteur actif.
          </p>
        </article>

        <article className="feature-item">
          <Compass size={18} strokeWidth={1.85} color="var(--teal-700)" aria-hidden="true" />
          <h2>Recherche géospatiale</h2>
          <p className="muted text-sm">
            Tri par distance réelle dans un rayon configurable de 0,1 à 50 km.
          </p>
        </article>

        <article className="feature-item">
          <Lock size={18} strokeWidth={1.85} color="var(--teal-700)" aria-hidden="true" />
          <h2>Prise en charge atomique</h2>
          <p className="muted text-sm">
            Affectation sans concurrence et une seule mission active par technicien.
          </p>
        </article>

        <article className="feature-item">
          <Activity size={18} strokeWidth={1.85} color="var(--teal-700)" aria-hidden="true" />
          <h2>Suivi & indicateurs</h2>
          <p className="muted text-sm">
            Journal horodaté complet et délai moyen de résolution par secteur.
          </p>
        </article>
      </section>
    </main>
  );
}
