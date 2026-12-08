import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './GeoMap.css';

function toLatLng(point) {
  if (!point) return null;
  if (Array.isArray(point.coordinates) && point.coordinates.length === 2) {
    const [lon, lat] = point.coordinates;
    if (Number.isFinite(lon) && Number.isFinite(lat)) {
      return [lat, lon];
    }
  }
  if (Number.isFinite(point.lat) && Number.isFinite(point.lon)) {
    return [point.lat, point.lon];
  }
  return null;
}

function createDotIcon(className, size = 16) {
  return L.divIcon({
    className: '',
    html: `<div class="geo-marker-dot ${className}" style="width:${size}px;height:${size}px;"></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

/**
 * Reusable Leaflet map component supporting point selection, site markers,
 * intervention markers with distance labels, and technician position + radius.
 */
export default function GeoMap({
  center = [48.8566, 2.3522],
  zoom = 12,
  height = '380px',
  selectable = false,
  selectedPoint = null,
  onSelectPoint = null,
  technicianPosition = null,
  radiusKm = null,
  sites = [],
  interventions = [],
  fitToMarkers = false,
  showLegend = true,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);
  const onSelectRef = useRef(onSelectPoint);

  onSelectRef.current = onSelectPoint;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return undefined;

    const map = L.map(containerRef.current).setView(center, zoom);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = layerGroup;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return undefined;

    const handleClick = (event) => {
      if (!selectable || typeof onSelectRef.current !== 'function') return;
      const lon = Number(event.latlng.lng.toFixed(6));
      const lat = Number(event.latlng.lat.toFixed(6));
      onSelectRef.current({ type: 'Point', coordinates: [lon, lat] });
    };

    map.on('click', handleClick);
    return () => {
      map.off('click', handleClick);
    };
  }, [selectable]);

  useEffect(() => {
    const map = mapRef.current;
    const layerGroup = layerGroupRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();
    const bounds = [];

    const selectedLatLng = toLatLng(selectedPoint);
    if (selectedLatLng) {
      L.marker(selectedLatLng, { icon: createDotIcon('geo-marker-selected', 18) })
        .bindPopup(
          `<strong>Point sélectionné</strong><br/>Lon: ${selectedLatLng[1].toFixed(5)}, Lat: ${selectedLatLng[0].toFixed(5)}`
        )
        .addTo(layerGroup);
      bounds.push(selectedLatLng);
    }

    const techLatLng = toLatLng(technicianPosition);
    if (techLatLng) {
      L.marker(techLatLng, { icon: createDotIcon('geo-marker-technician', 18) })
        .bindPopup('<strong>Ma position (Technicien)</strong>')
        .addTo(layerGroup);
      bounds.push(techLatLng);

      if (Number.isFinite(radiusKm) && radiusKm > 0) {
        L.circle(techLatLng, {
          radius: radiusKm * 1000,
          color: '#7c3aed',
          fillColor: '#7c3aed',
          fillOpacity: 0.08,
          weight: 1.5,
        }).addTo(layerGroup);
      }
    }

    for (const site of sites) {
      const latLng = toLatLng(site.location);
      if (!latLng) continue;
      const secteurLabel = site.secteur?.nom ? `<br/>Secteur : ${site.secteur.nom}` : '';
      L.marker(latLng, { icon: createDotIcon('geo-marker-site', 15) })
        .bindPopup(`<strong>${site.nom || 'Site'}</strong><br/>${site.adresse || ''}${secteurLabel}`)
        .addTo(layerGroup);
      bounds.push(latLng);
    }

    for (const item of interventions) {
      const latLng = toLatLng(item.location);
      if (!latLng) continue;
      const distanceLabel =
        typeof item.distanceKm === 'number'
          ? `<br/><strong>Distance :</strong> ${item.distanceKm.toFixed(2)} km`
          : '';
      const siteLabel = item.siteNom || item.site?.nom || '';
      const secteurLabel = item.secteur?.nom || item.secteurNom || '';
      L.marker(latLng, { icon: createDotIcon('geo-marker-intervention', 16) })
        .bindPopup(
          `<strong>${item.titre || 'Intervention'}</strong>${
            siteLabel ? `<br/>Site : ${siteLabel}` : ''
          }${secteurLabel ? `<br/>Secteur : ${secteurLabel}` : ''}${distanceLabel}`
        )
        .addTo(layerGroup);
      bounds.push(latLng);
    }

    if (fitToMarkers && bounds.length > 0) {
      if (bounds.length === 1) {
        map.setView(bounds[0], zoom);
      } else {
        map.fitBounds(bounds, { padding: [30, 30], maxZoom: 15 });
      }
    }
  }, [selectedPoint, technicianPosition, radiusKm, sites, interventions, fitToMarkers, zoom]);

  return (
    <div className="geo-map-wrapper">
      <div
        ref={containerRef}
        className="geo-map-canvas"
        style={{ height, cursor: selectable ? 'crosshair' : 'grab' }}
      />
      {showLegend && (
        <div className="geo-map-legend">
          {selectable && (
            <span className="geo-legend-item">
              <span className="geo-legend-swatch geo-marker-selected" /> Point sélectionné
            </span>
          )}
          <span className="geo-legend-item">
            <span className="geo-legend-swatch geo-marker-site" /> Site
          </span>
          <span className="geo-legend-item">
            <span className="geo-legend-swatch geo-marker-intervention" /> Intervention
          </span>
          <span className="geo-legend-item">
            <span className="geo-legend-swatch geo-marker-technician" /> Technicien
          </span>
        </div>
      )}
    </div>
  );
}
