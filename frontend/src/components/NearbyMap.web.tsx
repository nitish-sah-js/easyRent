import React, { useEffect, useMemo, useRef } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useTheme } from '../context/ThemeContext';

export type PropertyCoordinates = {
  latitude: number;
  longitude: number;
};

export type NearbyMarker = {
  id: string;
  title: string;
  image?: string;
  rent?: number;
  bedrooms?: number;
  distanceMeters?: number;
  latitude: number;
  longitude: number;
  onViewDetails: () => void;
};

type Props = {
  center: PropertyCoordinates;
  markers: NearbyMarker[];
  selectedId: string | null;
  onMarkerPress: (id: string) => void;
  height?: number;
};

const BLUE_ICON_URL = 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png';
const RED_ICON_URL = 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png';
const SHADOW_URL = 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png';

const escapeHtml = (s: string): string =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));

const formatDistance = (m?: number): string => {
  if (typeof m !== 'number') return '';
  if (m < 1000) return `${Math.round(m)} m away`;
  return `${(m / 1000).toFixed(m < 10000 ? 1 : 0)} km away`;
};

export const NearbyMap: React.FC<Props> = ({ center, markers, selectedId, onMarkerPress, height = 300 }) => {
  const { colors, radius } = useTheme();
  const mapElementRef = useRef<any>(null);
  const mapRef = useRef<L.Map | null>(null);
  const centerMarkerRef = useRef<L.Marker | null>(null);
  const propertyMarkersRef = useRef<L.Marker[]>([]);

  const blueIcon = useMemo(
    () =>
      L.icon({
        iconUrl: BLUE_ICON_URL,
        shadowUrl: SHADOW_URL,
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41],
      }),
    []
  );

  const redIcon = useMemo(
    () =>
      L.icon({
        iconUrl: RED_ICON_URL,
        shadowUrl: SHADOW_URL,
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41],
      }),
    []
  );

  // Initialize map once.
  useEffect(() => {
    if (!mapElementRef.current || mapRef.current) return;
    const map = L.map(mapElementRef.current, {
      zoomControl: true,
      attributionControl: true,
    }).setView([center.latitude, center.longitude], 14);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    mapRef.current = map;

    const resizeTimer = setTimeout(() => map.invalidateSize(), 100);

    return () => {
      clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      centerMarkerRef.current = null;
      propertyMarkersRef.current = [];
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Center marker (searched landmark)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!centerMarkerRef.current) {
      centerMarkerRef.current = L.marker([center.latitude, center.longitude], { icon: blueIcon }).addTo(map);
    } else {
      centerMarkerRef.current.setLatLng([center.latitude, center.longitude]);
    }
    map.setView([center.latitude, center.longitude], Math.max(map.getZoom(), 14), { animate: true });
  }, [center.latitude, center.longitude, blueIcon]);

  // Property markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    propertyMarkersRef.current.forEach((m) => m.remove());
    propertyMarkersRef.current = [];

    if (markers.length === 0) return;

    markers.forEach((m) => {
      const marker = L.marker([m.latitude, m.longitude], { icon: redIcon, title: m.title }).addTo(map);
      const distance = formatDistance(m.distanceMeters);
      const img = m.image ? `<img src="${escapeHtml(m.image)}" alt="" style="width:100%;height:120px;object-fit:cover;border-radius:8px;margin-bottom:8px;"/>` : '';
      const rent = typeof m.rent === 'number' ? `<div style="font-weight:700;color:#4F46E5;margin-bottom:2px;">$${m.rent}/mo</div>` : '';
      const beds = typeof m.bedrooms === 'number' ? `<div style="font-size:12px;color:#6B7280;margin-bottom:2px;">${m.bedrooms} room${m.bedrooms === 1 ? '' : 's'}</div>` : '';
      const dist = distance ? `<div style="font-size:12px;color:#6B7280;margin-bottom:8px;">${distance}</div>` : '';
      const html = `<div style="width:200px;font-family:-apple-system,Roboto,sans-serif;">
          ${img}
          <div style="font-weight:600;color:#1E1B2E;font-size:14px;margin-bottom:4px;">${escapeHtml(m.title)}</div>
          ${rent}${beds}${dist}
          <button onclick="window.__nearbyOpenProperty &amp;&amp; window.__nearbyOpenProperty('${escapeHtml(m.id)}')" style="width:100%;padding:8px;background:#4F46E5;color:white;border:none;border-radius:8px;font-weight:600;cursor:pointer;font-size:13px;">View Details</button>
        </div>`;
      marker.bindPopup(L.popup({ maxWidth: 240 }).setContent(html));
      marker.on('click', () => onMarkerPress(m.id));
      propertyMarkersRef.current.push(marker);
    });
  }, [markers, redIcon, onMarkerPress]);

  // Selected marker behavior: open popup + zoom
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedId) return;
    const idx = markers.findIndex((m) => m.id === selectedId);
    const marker = propertyMarkersRef.current[idx];
    if (marker) {
      marker.openPopup();
      map.setView(marker.getLatLng(), Math.max(map.getZoom(), 15), { animate: true });
    }
  }, [selectedId, markers]);

  // Fit bounds when the marker set changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || markers.length === 0) return;
    const bounds = L.latLngBounds([[center.latitude, center.longitude]]);
    markers.forEach((m) => bounds.extend([m.latitude, m.longitude]));
    map.fitBounds(bounds, { padding: [50, 50], maxZoom: 16 });
  }, [markers, center.latitude, center.longitude]);

  // Re-render property markers whenever the marker list or its handlers change.
  // Popups carry an inline onclick that calls `window.__nearbyOpenProperty(id)`;
  // we wire that here so clicking "View Details" navigates to the property.
  useEffect(() => {
    const w = (globalThis as any);
    const handler = (id: string) => {
      const marker = markers.find((m) => m.id === id);
      if (marker) marker.onViewDetails();
    };
    w.__nearbyOpenProperty = handler;
    return () => {
      if (w.__nearbyOpenProperty === handler) delete w.__nearbyOpenProperty;
    };
  }, [markers]);

  const mapElement = React.createElement('div', {
    ref: mapElementRef,
    style: { height: '100%', width: '100%', borderRadius: radius.md, overflow: 'hidden' },
  });

  return (
    <View
      style={[
        styles.mapFrame,
        { height, borderColor: colors.border, borderRadius: radius.md },
      ]}
    >
      {mapElement}
      {markers.length === 0 ? (
        <View style={[styles.overlay, { backgroundColor: colors.overlay, borderRadius: radius.md }]} pointerEvents="none">
          <ActivityIndicator color={colors.onPrimary} />
          <Text style={[styles.overlayText, { color: colors.onPrimary }]}>Searching nearby…</Text>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  mapFrame: {
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  overlayText: { fontSize: 13, fontWeight: '600' },
});