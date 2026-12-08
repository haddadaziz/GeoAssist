import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <main className="container">
      <section className="hero">
        <h1>Page introuvable</h1>
        <p>La page demandée n&apos;existe pas.</p>
        <Link className="link-btn" to="/">
          Retour à l&apos;accueil
        </Link>
      </section>
    </main>
  );
}
