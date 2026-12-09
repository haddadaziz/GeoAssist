const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';
export const TOKEN_STORAGE_KEY = 'geoassist_token';

/**
 * Execute an HTTP request against the GeoAssist backend API.
 * Automatically injects the stored Bearer JWT when present.
 * @param {string} path
 * @param {RequestInit} [options]
 */
export async function apiRequest(path, options = {}) {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const message = data?.error?.message || `Erreur HTTP ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    error.details = data?.error?.details || null;
    throw error;
  }

  return data;
}

export function checkApiHealth() {
  return apiRequest('/health');
}

export function loginRequest(credentials) {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  });
}

export function getMeRequest() {
  return apiRequest('/auth/me');
}

export function getSecteursRequest(params = {}) {
  const qs = new URLSearchParams();
  if (params.actif !== undefined) {
    qs.set('actif', String(params.actif));
  }
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return apiRequest(`/secteurs${suffix}`);
}

export function getSitesRequest() {
  return apiRequest('/sites');
}

export function createSiteRequest(payload) {
  return apiRequest('/sites', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateSiteRequest(siteId, payload) {
  return apiRequest(`/sites/${siteId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function createInterventionRequest(payload) {
  return apiRequest('/interventions', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function getInterventionsRequest(filters = {}) {
  const qs = new URLSearchParams();
  if (filters.statut) qs.set('statut', filters.statut);
  if (filters.secteur) qs.set('secteur', filters.secteur);
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return apiRequest(`/interventions${suffix}`);
}

export function getInterventionByIdRequest(id) {
  return apiRequest(`/interventions/${id}`);
}

export function updateTechPositionRequest(position) {
  return apiRequest('/techniciens/me/position', {
    method: 'PATCH',
    body: JSON.stringify({ position }),
  });
}

export function updateTechDisponibiliteRequest(disponible) {
  return apiRequest('/techniciens/me/disponibilite', {
    method: 'PATCH',
    body: JSON.stringify({ disponible }),
  });
}

export function getNearbyInterventionsRequest(rayonKm) {
  return apiRequest(`/interventions/proches?rayonKm=${encodeURIComponent(rayonKm)}`);
}

export function claimInterventionRequest(id, rayonKm) {
  return apiRequest(`/interventions/${id}/prise-en-charge`, {
    method: 'PATCH',
    body: JSON.stringify({ rayonKm }),
  });
}

export function updateInterventionStatusRequest(id, statut) {
  return apiRequest(`/interventions/${id}/statut`, {
    method: 'PATCH',
    body: JSON.stringify({ statut }),
  });
}

export function addInterventionNoteRequest(id, texte) {
  return apiRequest(`/interventions/${id}/notes`, {
    method: 'POST',
    body: JSON.stringify({ texte }),
  });
}

export function getClientStatsBySectorRequest(params = {}) {
  const qs = new URLSearchParams();
  if (params.dateDebut) qs.set('dateDebut', params.dateDebut);
  if (params.dateFin) qs.set('dateFin', params.dateFin);
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return apiRequest(`/statistiques/secteurs${suffix}`);
}
