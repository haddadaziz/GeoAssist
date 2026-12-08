const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

/**
 * Execute an HTTP request against the GeoAssist backend API.
 * @param {string} path
 * @param {RequestInit} [options]
 */
export async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const message = data?.error?.message || `Erreur HTTP ${response.status}`;
    throw new Error(message);
  }

  return data;
}

export function checkApiHealth() {
  return apiRequest('/health');
}
