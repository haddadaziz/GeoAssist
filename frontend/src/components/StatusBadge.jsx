const STATUS_CLASS_MAP = {
  'À prendre en charge': 'status-open',
  Affectée: 'status-assigned',
  'En cours': 'status-progress',
  Terminée: 'status-done',
  Actif: 'status-done',
  Disponible: 'status-done',
  Inactif: 'status-neutral',
  Indisponible: 'status-neutral',
  Modifiable: 'status-done',
  Figé: 'status-neutral',
};

export default function StatusBadge({ label }) {
  const variant = STATUS_CLASS_MAP[label] || 'status-neutral';
  return (
    <span className={`status-badge ${variant}`}>
      <span className="status-dot" aria-hidden="true" />
      {label}
    </span>
  );
}
