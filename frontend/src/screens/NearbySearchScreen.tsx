import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { propertyService } from '../services/api';
import { Property, RootStackParamList } from '../types';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import {
  ScreenContainer,
  EmptyState,
  NominatimSearchBar,
  type NominatimPlace,
  NearbyMap,
  type NearbyMarker,
  NearbyPropertyCard,
  Button,
} from '../components';

const DEFAULT_RADIUS_M = 5000;

type Props = NativeStackScreenProps<RootStackParamList, 'NearbySearch'>;

export const NearbySearchScreen: React.FC<Props> = ({ navigation }) => {
  const { colors, type: typo, spacing, radius, shadow } = useTheme();
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [searchPoint, setSearchPoint] = useState<{ latitude: number; longitude: number; displayName: string } | null>(null);
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const listRef = useRef<FlatList<Property>>(null);

  const fetchNearby = useCallback(
    async (latitude: number, longitude: number) => {
      setLoading(true);
      setError(null);
      setSelectedId(null);
      try {
        const data = await propertyService.nearby(latitude, longitude, DEFAULT_RADIUS_M);
        setProperties(data.properties || []);
        setSearched(true);
      } catch (e: any) {
        const msg = e?.response?.data?.error || 'Could not load nearby properties.';
        setError(msg);
        toast.error(msg);
      } finally {
        setLoading(false);
      }
    },
    [toast]
  );

  const handlePlaceSelect = useCallback(
    (place: NominatimPlace) => {
      setQuery(place.shortName);
      const next = { latitude: place.latitude, longitude: place.longitude, displayName: place.displayName };
      setSearchPoint(next);
      fetchNearby(next.latitude, next.longitude);
    },
    [fetchNearby]
  );

  const handleMarkerPress = useCallback((id: string) => {
    setSelectedId(id);
    const index = properties.findIndex((p) => p.id === id);
    if (index >= 0) {
      try {
        listRef.current?.scrollToIndex({ index, animated: true, viewPosition: 0.2 });
      } catch {
        // ignore
      }
    }
  }, [properties]);

  const handleCardPress = useCallback((property: Property) => {
    setSelectedId(property.id);
  }, []);

  const handleViewDetails = useCallback(
    (id: string) => {
      navigation.navigate('PropertyDetail', { id });
    },
    [navigation]
  );

  const handleClear = useCallback(() => {
    setQuery('');
    setSearchPoint(null);
    setProperties([]);
    setSearched(false);
    setError(null);
    setSelectedId(null);
  }, []);

  const markers: NearbyMarker[] = useMemo(() => {
    if (!searchPoint) return [];
    return properties
      .filter((p) => typeof p.latitude === 'number' && typeof p.longitude === 'number')
      .map((p) => ({
        id: p.id,
        title: p.title || `${p.location?.area ?? ''}, ${p.location?.city ?? ''}`.replace(/^,\s*/, ''),
        image: p.pic_urls?.[0],
        rent: p.rent,
        bedrooms: p.type === 'flat' ? p.no_of_flats || p.no_of_rooms : undefined,
        distanceMeters: p.distance,
        latitude: p.latitude as number,
        longitude: p.longitude as number,
        onViewDetails: () => handleViewDetails(p.id),
      }));
  }, [properties, searchPoint, handleViewDetails]);

  const selectedProperty = useMemo(
    () => (selectedId ? properties.find((p) => p.id === selectedId) ?? null : null),
    [selectedId, properties]
  );

  const isWeb = Platform.OS === 'web';

  return (
    <ScreenContainer padded={false}>
      <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <View style={{ paddingHorizontal: spacing.xl, paddingTop: spacing.md, paddingBottom: spacing.sm }}>
          <Text style={[typo.h1, { color: colors.text }]}>Search Near Landmark</Text>
          <Text style={[typo.bodySm, { color: colors.textMuted, marginTop: 2 }]}>
            Find properties around any place in seconds.
          </Text>
          <View style={{ marginTop: spacing.md }}>
            <NominatimSearchBar
              value={query}
              onChangeText={setQuery}
              onSelect={handlePlaceSelect}
              placeholder="Search a place, landmark, area…"
            />
          </View>
          {searchPoint ? (
            <View style={[styles.activePlaceRow, { marginTop: spacing.sm }]}>
              <Ionicons name="navigate" size={14} color={colors.primary} />
              <Text style={[typo.caption, { color: colors.textMuted, flex: 1 }]} numberOfLines={1}>
                Showing properties within {DEFAULT_RADIUS_M / 1000} km of "{searchPoint.displayName.split(',')[0]}"
              </Text>
              <Pressable
                onPress={handleClear}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Clear search"
                style={Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : undefined}
              >
                <Text style={[typo.caption, { color: colors.primary, fontWeight: '700' }]}>Clear</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      </View>

      {error ? (
        <View style={[styles.errorBanner, { backgroundColor: colors.danger, margin: spacing.md }]}>
          <Ionicons name="alert-circle-outline" size={16} color={colors.onAccent} />
          <Text style={[styles.errorText, { color: colors.onAccent }]}>{error}</Text>
        </View>
      ) : null}

      {searchPoint ? (
        <FlatList
          ref={listRef}
          data={properties}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: spacing.xl }}
          ListHeaderComponent={
            <View style={{ paddingHorizontal: spacing.xl }}>
              <View style={{ marginBottom: spacing.md }}>
                <NearbyMap
                  center={{ latitude: searchPoint.latitude, longitude: searchPoint.longitude }}
                  markers={markers}
                  selectedId={selectedId}
                  onMarkerPress={handleMarkerPress}
                  height={300}
                />
              </View>
              <Text style={[typo.h2, { color: colors.text, marginBottom: spacing.sm }]}>
                {loading
                  ? 'Searching…'
                  : `${properties.length} ${properties.length === 1 ? 'property' : 'properties'} nearby`}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={{ paddingHorizontal: spacing.xl }}>
              <NearbyPropertyCard
                property={item}
                selected={selectedId === item.id}
                onPress={() => {
                  handleCardPress(item);
                  handleViewDetails(item.id);
                }}
              />
            </View>
          )}
          ListEmptyComponent={
            loading ? (
              <View style={{ paddingVertical: spacing.xl }}>
                <ActivityIndicator size="large" color={colors.primary} />
              </View>
            ) : searched ? (
              <View style={{ paddingHorizontal: spacing.xl }}>
                <EmptyState
                  icon="search"
                  title="No nearby properties"
                  subtitle={`No listings within ${DEFAULT_RADIUS_M / 1000} km. Try a different landmark.`}
                />
              </View>
            ) : null
          }
        />
      ) : (
        <View style={styles.introWrap}>
          <EmptyState
            icon="location"
            title="Find properties around any place"
            subtitle="Search a landmark, area, or city above to see what's available nearby."
          />
          <View style={{ paddingHorizontal: spacing.xl, width: '100%', maxWidth: 480, alignSelf: 'center' }}>
            <Button
              title="Search a place"
              icon="search"
              onPress={() => {
                /* focus is already on the search bar — no-op here */
              }}
              variant="outline"
              fullWidth
            />
          </View>
        </View>
      )}

      {/* Mobile bottom-sheet for selected property (web uses Leaflet's built-in popup). */}
      {!isWeb && selectedProperty ? (
        <View
          style={[
            styles.bottomSheet,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderTopLeftRadius: radius.lg,
              borderTopRightRadius: radius.lg,
              ...shadow.md,
            },
          ]}
        >
          <View style={[styles.dragHandle, { backgroundColor: colors.border }]} />
          <View style={styles.sheetHeader}>
            <Text style={[typo.title, { color: colors.text, flex: 1 }]} numberOfLines={1}>
              {selectedProperty.title || `${selectedProperty.location?.area ?? ''}, ${selectedProperty.location?.city ?? ''}`}
            </Text>
            <Pressable
              onPress={() => setSelectedId(null)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Close preview"
            >
              <Ionicons name="close" size={20} color={colors.textMuted} />
            </Pressable>
          </View>
          <Text style={[typo.bodySm, { color: colors.textMuted }]} numberOfLines={2}>
            {selectedProperty.address || selectedProperty.location?.landmark}
          </Text>
          <View style={[styles.sheetMeta, { marginTop: spacing.sm }]}>
            <View style={[styles.metaChip, { backgroundColor: colors.surfaceAlt, borderRadius: radius.pill }]}>
              <Ionicons name="location-outline" size={12} color={colors.textMuted} />
              <Text style={[styles.metaText, { color: colors.textMuted }]}>
                {selectedProperty.distance != null
                  ? selectedProperty.distance < 1000
                    ? `${Math.round(selectedProperty.distance)} m`
                    : `${(selectedProperty.distance / 1000).toFixed(selectedProperty.distance < 10000 ? 1 : 0)} km`
                  : '—'}{' '}
                away
              </Text>
            </View>
            {typeof selectedProperty.rent === 'number' ? (
              <View style={[styles.metaChip, { backgroundColor: colors.surfaceAlt, borderRadius: radius.pill }]}>
                <Ionicons name="cash-outline" size={12} color={colors.textMuted} />
                <Text style={[styles.metaText, { color: colors.textMuted }]}>${selectedProperty.rent}/mo</Text>
              </View>
            ) : null}
          </View>
          <Button
            title="View Details"
            icon="arrow-forward"
            onPress={() => handleViewDetails(selectedProperty.id)}
            fullWidth
            style={{ marginTop: spacing.md }}
          />
        </View>
      ) : null}
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  header: { borderBottomWidth: StyleSheet.hairlineWidth },
  activePlaceRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
  },
  errorText: { fontSize: 13, fontWeight: '600', flex: 1 },
  introWrap: { flex: 1, justifyContent: 'center' },
  bottomSheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 28,
  },
  dragHandle: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 12 },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  sheetMeta: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  metaChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 4 },
  metaText: { fontSize: 12, fontWeight: '600' },
});