import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import {
  LeafletView,
  MapMarker,
  MapLayer,
  MapLayerType,
  WebviewLeafletMessage,
} from 'react-native-leaflet-view';
import { useTheme } from '../context/ThemeContext';

export type NearbyMarker = {
  id: string;
  title: string;
  rent?: number;
  bedrooms?: number;
  distanceMeters?: number;
  latitude: number;
  longitude: number;
};

export type PropertyCoordinates = {
  latitude: number;
  longitude: number;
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

const tileLayer: MapLayer = {
  layerType: MapLayerType.TILE_LAYER,
  url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
  attribution: '&copy; OpenStreetMap contributors',
  maxZoom: 19,
};

const formatDistance = (m?: number): string => {
  if (typeof m !== 'number') return '';
  if (m < 1000) return `${Math.round(m)} m`;
  return `${(m / 1000).toFixed(m < 10000 ? 1 : 0)} km`;
};

export const NearbyMap: React.FC<Props> = ({ center, markers, selectedId, onMarkerPress, height = 300 }) => {
  const { colors, radius } = useTheme();
  const [htmlContent, setHtmlContent] = useState<string | null>(null);
  const [htmlError, setHtmlError] = useState(false);
  const [mapReady, setMapReady] = useState(false);

  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const asset = Asset.fromModule(require('../../assets/leaflet.html'));
        await asset.downloadAsync();
        const file = new File(asset.localUri!);
        const content = await file.text();
        if (isMounted) setHtmlContent(content);
      } catch {
        if (isMounted) setHtmlError(true);
      }
    })();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleMessage = useCallback(
    (message: WebviewLeafletMessage) => {
      if (message.event === 'onMapMarkerClicked') {
        const id = message.payload?.mapMarkerID;
        if (id) onMarkerPress(id);
      }
    },
    [onMarkerPress]
  );

  const mapMarkers: MapMarker[] = useMemo(() => {
    const centerMarker: MapMarker = {
      id: 'searched-location',
      position: { lat: center.latitude, lng: center.longitude },
      icon: BLUE_ICON_URL,
      size: { x: 25, y: 41 },
      iconAnchor: { x: 12, y: 41 },
      title: 'Searched location',
    };
    const propertyMarkers: MapMarker[] = markers.map((m) => ({
      id: m.id,
      position: { lat: m.latitude, lng: m.longitude },
      icon: RED_ICON_URL,
      size: { x: 25, y: 41 },
      iconAnchor: { x: 12, y: 41 },
      title: `${m.title}${typeof m.distanceMeters === 'number' ? ` — ${formatDistance(m.distanceMeters)} away` : ''}`,
    }));
    return [centerMarker, ...propertyMarkers];
  }, [center, markers]);

  if (htmlError) {
    return (
      <View
        style={[
          styles.fallback,
          { height, backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.md },
        ]}
      >
        <Text style={[styles.fallbackText, { color: colors.text }]}>Failed to load map.</Text>
      </View>
    );
  }

  if (!htmlContent) {
    return (
      <View
        style={[
          styles.fallback,
          { height, backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.md },
        ]}
      >
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.mapFrame, { height, borderColor: colors.border, borderRadius: radius.md }]}>
      <LeafletView
        source={{ html: htmlContent }}
        mapCenterPosition={{ lat: center.latitude, lng: center.longitude }}
        zoom={14}
        mapLayers={[tileLayer]}
        mapMarkers={mapMarkers}
        onMessageReceived={(msg) => {
          if (msg.msg === 'MAP_READY') setMapReady(true);
          handleMessage(msg);
        }}
        zoomControl={true}
        attributionControl={true}
        doDebug={false}
      />
      {!mapReady || markers.length === 0 ? (
        <View
          style={[styles.overlay, { backgroundColor: colors.overlay, borderRadius: radius.md }]}
          pointerEvents="none"
        >
          <ActivityIndicator color={colors.onPrimary} />
          <Text style={[styles.overlayText, { color: colors.onPrimary }]}>
            {markers.length === 0 ? 'Searching nearby…' : 'Loading map…'}
          </Text>
        </View>
      ) : null}
      {selectedId ? (
        <View
          style={[
            styles.selectedChip,
            { backgroundColor: colors.surface, borderColor: colors.primary, borderRadius: radius.pill },
          ]}
          pointerEvents="none"
        >
          <Text style={[styles.selectedText, { color: colors.primary }]}>Selected</Text>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  mapFrame: { borderWidth: 1, overflow: 'hidden', position: 'relative' },
  fallback: { borderWidth: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
  fallbackText: { marginTop: 10, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  overlayText: { fontSize: 13, fontWeight: '600' },
  selectedChip: {
    position: 'absolute',
    top: 12,
    left: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
  },
  selectedText: { fontSize: 12, fontWeight: '700' },
});