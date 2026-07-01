import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useTheme } from '../context/ThemeContext';
import { locationService } from '../services/api';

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

const roundCoordinate = (value: number) => Number(value.toFixed(7));

const normalizeCoordinates = (coordinates: PropertyCoordinates): PropertyCoordinates => ({
  latitude: roundCoordinate(coordinates.latitude),
  longitude: roundCoordinate(coordinates.longitude),
});

const getBrowserNavigator = () => (globalThis as any).navigator;

export const PropertyLocationPicker: React.FC<Props> = ({
  coordinates,
  onCoordinatesChange,
  onAddressChange,
  height = 320,
  suppressReverseGeocodeKey,
}) => {
  const { colors, radius, spacing } = useTheme();
  const [locating, setLocating] = useState(false);
  const [geocoding, setGeocoding] = useState(false);
  const [status, setStatus] = useState('');
  const mapElementRef = useRef<any>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onCoordinatesChangeRef = useRef(onCoordinatesChange);
  const onAddressChangeRef = useRef(onAddressChange);

  useEffect(() => {
    onCoordinatesChangeRef.current = onCoordinatesChange;
  }, [onCoordinatesChange]);

  useEffect(() => {
    onAddressChangeRef.current = onAddressChange;
  }, [onAddressChange]);

  const markerIcon = useMemo(
    () =>
      L.divIcon({
        className: 'property-location-marker',
        html: `<div style="width:28px;height:28px;background:${colors.primary};border:3px solid white;border-radius:50% 50% 50% 0;transform:rotate(-45deg);box-shadow:0 8px 18px rgba(15,23,42,0.28);"><span style="display:block;width:8px;height:8px;margin:7px;background:white;border-radius:999px;"></span></div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 30],
      }),
    [colors.primary]
  );

  const selectCoordinates = useCallback((nextCoordinates: PropertyCoordinates) => {
    onCoordinatesChangeRef.current(normalizeCoordinates(nextCoordinates));
  }, []);

  const useFallbackLocation = useCallback(() => {
    setStatus('Location permission unavailable. Defaulted to Bengaluru.');
    selectCoordinates(BENGALURU);
  }, [selectCoordinates]);

  const centerOnCurrentLocation = useCallback(() => {
    const browserNavigator = getBrowserNavigator();
    if (!browserNavigator?.geolocation) {
      useFallbackLocation();
      return;
    }

    setLocating(true);
    browserNavigator.geolocation.getCurrentPosition(
      (position: any) => {
        const nextCoordinates = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        };
        setStatus('Using your current location.');
        selectCoordinates(nextCoordinates);
        setLocating(false);
      },
      () => {
        useFallbackLocation();
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
    );
  }, [selectCoordinates, useFallbackLocation]);

  useEffect(() => {
    if (!mapElementRef.current || mapRef.current) return;

    const map = L.map(mapElementRef.current, {
      zoomControl: true,
      attributionControl: true,
    }).setView([BENGALURU.latitude, BENGALURU.longitude], 13);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    map.on('click', (event: L.LeafletMouseEvent) => {
      selectCoordinates({
        latitude: event.latlng.lat,
        longitude: event.latlng.lng,
      });
    });

    mapRef.current = map;
    const resizeTimer = setTimeout(() => map.invalidateSize(), 100);

    return () => {
      clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, [selectCoordinates]);

  useEffect(() => {
    if (coordinates) return;
    centerOnCurrentLocation();
  }, [centerOnCurrentLocation, coordinates]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !coordinates) return;

    const latLng = L.latLng(coordinates.latitude, coordinates.longitude);
    if (!markerRef.current) {
      markerRef.current = L.marker(latLng, { draggable: true, icon: markerIcon }).addTo(map);
      markerRef.current.on('dragend', () => {
        const markerLatLng = markerRef.current?.getLatLng();
        if (!markerLatLng) return;
        selectCoordinates({
          latitude: markerLatLng.lat,
          longitude: markerLatLng.lng,
        });
      });
    } else {
      markerRef.current.setLatLng(latLng);
      markerRef.current.setIcon(markerIcon);
    }

    map.setView(latLng, Math.max(map.getZoom(), 15), { animate: true });
  }, [coordinates, markerIcon, selectCoordinates]);

  const lastSeenSuppressKey = useRef<number | undefined>(suppressReverseGeocodeKey);

  useEffect(() => {
    if (
      suppressReverseGeocodeKey !== undefined &&
      suppressReverseGeocodeKey !== lastSeenSuppressKey.current
    ) {
      lastSeenSuppressKey.current = suppressReverseGeocodeKey;
      return;
    }
    if (!coordinates || !onAddressChangeRef.current) return;

    const abortController = new AbortController();
    const geocodeTimer = setTimeout(async () => {
      setGeocoding(true);
      try {
        const payload = await locationService.reverse(coordinates.latitude, coordinates.longitude);
        if (abortController.signal.aborted) return;
        onAddressChangeRef.current?.({
          street: payload.address?.street,
          area: payload.address?.area,
          city: payload.address?.city,
          district: payload.address?.district,
        });
      } catch (error: any) {
        if (!abortController.signal.aborted) {
          setStatus('Could not auto-fill address for this point.');
        }
      } finally {
        if (!abortController.signal.aborted) setGeocoding(false);
      }
    }, 450);

    return () => {
      abortController.abort();
      clearTimeout(geocodeTimer);
    };
  }, [coordinates, suppressReverseGeocodeKey]);

  const mapElement = React.createElement('div', {
    ref: mapElementRef,
    style: {
      height: '100%',
      width: '100%',
      borderRadius: radius.md,
      overflow: 'hidden',
    },
  });

  return (
    <View style={{ marginBottom: spacing.md }}>
      <View style={[styles.mapFrame, { height, borderColor: colors.border, borderRadius: radius.md }]}>
        {mapElement}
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
            : 'Choose a point on the map'}
        </Text>
        <Pressable
          onPress={centerOnCurrentLocation}
          disabled={locating}
          style={({ hovered, pressed }: any) => [
            styles.locationButton,
            { borderColor: colors.border, borderRadius: radius.md },
            hovered && { backgroundColor: colors.surfaceAlt },
            pressed && { opacity: 0.8 },
            Platform.OS === 'web' && ({ cursor: locating ? 'default' : 'pointer' } as object),
          ]}
        >
          <Ionicons name="locate-outline" size={16} color={colors.primary} />
          <Text style={[styles.locationButtonText, { color: colors.primary }]}>Current location</Text>
        </Pressable>
      </View>

      {status ? <Text style={[styles.status, { color: colors.textMuted }]}>{status}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  mapFrame: {
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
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
