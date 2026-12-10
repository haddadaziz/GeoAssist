import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <main className="auth-container">
      <section className="auth-panel" style={{ textAlign: 'center' }}>
        <p className="page-eyebrow">Erreur 404</p>
        <h1 style={{ marginBottom: '0.5rem' }}>Page introuvable</h1>
        <p className="muted text-sm" style={{ marginBottom: '1.5rem' }}>
          La ressource demandée n&apos;existe pas ou a été déplacée.
        </p>
        <Link className="btn-primary" to="/">
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Retour à l&apos;accueil</span>
        </Link>
      </section>
    </main>
  );
}
