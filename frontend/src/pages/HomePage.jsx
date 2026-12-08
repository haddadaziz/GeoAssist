import { useEffect, useState } from 'react';
import { checkApiHealth } from '../services/api';
import GeoMap from '../components/GeoMap';

export default function HomePage() {
  const [apiStatus, setApiStatus] = useState('Vérification...');

  useEffect(() => {
    let active = true;
    checkApiHealth()
      .then((res) => {
        if (active) {
          setApiStatus(`Connectée (${res.service})`);
        }
      })
      .catch(() => {
        if (active) {
          setApiStatus('Hors ligne');
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="container">
      <section className="hero">
        <span className="badge">Socle technique initialisé</span>
        <h1>GeoAssist</h1>
        <p>
          Plateforme de signalement de pannes géolocalisées et de prise en charge
          d&apos;interventions terrain par proximité.
        </p>
        <div className="status-card" style={{ marginBottom: '1.5rem' }}>
          <strong>Statut API :</strong> <span>{apiStatus}</span>
        </div>
        <GeoMap height="280px" />
      </section>
    </main>
  );
}
