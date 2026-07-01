import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import * as Location from 'expo-location';
import {
  LeafletView,
  MapMarker,
  MapLayer,
  MapLayerType,
  WebviewLeafletMessage,
} from 'react-native-leaflet-view';
import { useTheme } from '../context/ThemeContext';

export type PropertyCoordinates = {
  latitude: number;
  longitude: number;
};

export type ReverseGeocodedAddress = {
  street?: string;
  area?: string;
  city?: string;
  district?: string;
};

type Props = {
  coordinates: PropertyCoordinates | null;
  onCoordinatesChange: (coordinates: PropertyCoordinates) => void;
  onAddressChange?: (address: ReverseGeocodedAddress) => void;
  height?: number;
  suppressReverseGeocodeKey?: number;
};

const BENGALURU: PropertyCoordinates = { latitude: 12.9716, longitude: 77.5946 };

const tileLayer: MapLayer = {
  layerType: MapLayerType.TILE_LAYER,
  url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
  attribution: '&copy; OpenStreetMap contributors',
  maxZoom: 19,
};

const markerIconUrl = 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png';

export const PropertyLocationPicker: React.FC<Props> = ({
  coordinates,
  onCoordinatesChange,
  onAddressChange,
  height = 300,
  suppressReverseGeocodeKey,
}) => {
  const { colors, radius, spacing } = useTheme();
  const [htmlContent, setHtmlContent] = useState<string | null>(null);
  const [htmlError, setHtmlError] = useState(false);
  const [locating, setLocating] = useState(false);
  const [geocoding, setGeocoding] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const permissionRequested = useRef(false);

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
    return () => { isMounted = false; };
  }, []);

  useEffect(() => {
    if (permissionRequested.current) return;
    permissionRequested.current = true;
    Location.requestForegroundPermissionsAsync();
  }, []);

  useEffect(() => {
    if (coordinates) return;
    centerOnCurrentLocation();
  }, []);

  const centerOnCurrentLocation = useCallback(async () => {
    setLocating(true);
    try {
      const { status } = await Location.getForegroundPermissionsAsync();
      if (status !== 'granted') {
        const { status: newStatus } = await Location.requestForegroundPermissionsAsync();
        if (newStatus !== 'granted') {
          setStatusMsg('Location permission denied. Defaulted to Bengaluru.');
          onCoordinatesChange(BENGALURU);
          setLocating(false);
          return;
        }
      }
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      onCoordinatesChange({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
      });
      setStatusMsg('Using your current location.');
    } catch {
      setStatusMsg('Could not get location. Defaulted to Bengaluru.');
      onCoordinatesChange(BENGALURU);
    } finally {
      setLocating(false);
    }
  }, [onCoordinatesChange]);

  const lastSeenSuppressKey = useRef<number | undefined>(suppressReverseGeocodeKey);

  useEffect(() => {
    if (!coordinates || !onAddressChange) return;
    if (
      suppressReverseGeocodeKey !== undefined &&
      suppressReverseGeocodeKey !== lastSeenSuppressKey.current
    ) {
      lastSeenSuppressKey.current = suppressReverseGeocodeKey;
      return;
    }

    const timer = setTimeout(async () => {
      setGeocoding(true);
      try {
        const results = await Location.reverseGeocodeAsync({
          latitude: coordinates.latitude,
          longitude: coordinates.longitude,
        });
        if (results.length > 0) {
          const r = results[0];
          onAddressChange({
            street: r.street || r.name || undefined,
            area: r.district || r.subregion || undefined,
            city: r.city || undefined,
            district: r.region || undefined,
          });
        }
      } catch {
        setStatusMsg('Could not auto-fill address for this point.');
      } finally {
        setGeocoding(false);
      }
    }, 450);

    return () => clearTimeout(timer);
  }, [coordinates, onAddressChange, suppressReverseGeocodeKey]);

  const handleMessage = useCallback(
    (message: WebviewLeafletMessage) => {
      if (message.event === 'onMapClicked') {
        const { lat, lng } = message.payload?.touchLatLng || {};
        if (lat != null && lng != null) {
          onCoordinatesChange({ latitude: lat, longitude: lng });
        }
      }
    },
    [onCoordinatesChange]
  );

  const markers: MapMarker[] = coordinates
    ? [
        {
          position: { lat: coordinates.latitude, lng: coordinates.longitude },
          icon: markerIconUrl,
          size: { x: 25, y: 41 },
          iconAnchor: { x: 12, y: 41 },
          id: 'selected-location',
        },
      ]
    : [];

  if (htmlError) {
    return (
      <View style={[styles.fallback, { height, backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.md, marginBottom: spacing.md }]}>
        <Ionicons name="map-outline" size={28} color={colors.danger} />
        <Text style={[styles.fallbackText, { color: colors.text }]}>Failed to load map. Please try again.</Text>
      </View>
    );
  }

  if (!htmlContent) {
    return (
      <View style={[styles.fallback, { height, backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.md, marginBottom: spacing.md }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={{ marginBottom: spacing.md }}>
      <View style={[styles.mapFrame, { height, borderColor: colors.border, borderRadius: radius.md }]}>
        <LeafletView
          source={{ html: htmlContent }}
          mapCenterPosition={{
            lat: coordinates?.latitude ?? BENGALURU.latitude,
            lng: coordinates?.longitude ?? BENGALURU.longitude,
          }}
          zoom={15}
          mapLayers={[tileLayer]}
          mapMarkers={markers}
          onMessageReceived={handleMessage}
          zoomControl={true}
          attributionControl={true}
          doDebug={false}
        />
        {(locating || geocoding) && (
          <View style={[styles.loadingPill, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <ActivityIndicator color={colors.primary} size="small" />
            <Text style={[styles.loadingText, { color: colors.textMuted }]}>
              {locating ? 'Locating' : 'Finding address'}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.footer}>
        <Text style={[styles.coordinates, { color: colors.textMuted }]}>
          {coordinates
            ? `${coordinates.latitude.toFixed(6)}, ${coordinates.longitude.toFixed(6)}`
            : 'Tap the map to place a marker'}
        </Text>
        <Pressable
          onPress={centerOnCurrentLocation}
          disabled={locating}
          style={({ pressed }: any) => [
            styles.locationButton,
            { borderColor: colors.border, borderRadius: radius.md },
            pressed && { opacity: 0.8 },
          ]}
        >
          <Ionicons name="locate-outline" size={16} color={colors.primary} />
          <Text style={[styles.locationButtonText, { color: colors.primary }]}>Current location</Text>
        </Pressable>
      </View>

      {statusMsg ? (
        <Text style={[styles.status, { color: colors.textMuted }]}>{statusMsg}</Text>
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
  fallback: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  fallbackText: { marginTop: 10, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  loadingPill: {
    position: 'absolute',
    top: 12,
    right: 12,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 7,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  loadingText: { fontSize: 12, fontWeight: '600' },
  footer: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  coordinates: { flex: 1, fontSize: 13 },
  locationButton: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  locationButtonText: { fontSize: 13, fontWeight: '700' },
  status: { marginTop: 6, fontSize: 12 },
});
