import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Property } from '../types';
import { useTheme } from '../context/ThemeContext';
import { Thumbnail } from './Thumbnail';
import { Badge } from './Badge';

export const formatDistance = (meters: number): string => {
  if (typeof meters !== 'number' || Number.isNaN(meters)) return '';
  if (meters < 1000) return `${Math.round(meters)} m away`;
  return `${(meters / 1000).toFixed(meters < 10000 ? 1 : 0)} km away`;
};

type Props = {
  property: Property;
  selected?: boolean;
  onPress: () => void;
};

export const NearbyPropertyCard: React.FC<Props> = ({ property, selected, onPress }) => {
  const { colors, radius, spacing, shadow, type: typo } = useTheme();
  const title = property.title || `${property.location?.area ?? ''}, ${property.location?.city ?? ''}`.replace(/^,\s*/, '');
  const address = property.address || property.location?.landmark;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: selected ? colors.primary : colors.border,
          borderRadius: radius.lg,
          padding: spacing.md,
          marginBottom: spacing.md,
          ...shadow.sm,
        },
        selected && { borderWidth: 2 },
        pressed && { opacity: 0.92 },
        Platform.OS === 'web' && ({ cursor: 'pointer' } as object),
      ]}
    >
      <View style={styles.row}>
        <Thumbnail
          uri={property.pic_urls?.[0]}
          width={88}
          height={88}
          rounded={radius.md}
          style={{ marginRight: spacing.md }}
        />
        <View style={styles.body}>
          <View style={styles.tagsRow}>
            <Badge label={property.type.toUpperCase()} variant="primary" />
            {typeof property.distance === 'number' ? (
              <View style={[styles.distanceChip, { backgroundColor: colors.surfaceAlt, borderRadius: radius.pill }]}>
                <Ionicons name="location-outline" size={12} color={colors.textMuted} />
                <Text style={[styles.distanceText, { color: colors.textMuted }]}>
                  {formatDistance(property.distance)}
                </Text>
              </View>
            ) : null}
          </View>
          <Text style={[typo.body, { color: colors.text, fontWeight: '600', marginTop: 4 }]} numberOfLines={1}>
            {title}
          </Text>
          <Text style={[typo.caption, { color: colors.textMuted }]} numberOfLines={2}>
            {address}
          </Text>
          <Text style={[typo.bodySm, { color: colors.primary, fontWeight: '700', marginTop: 4 }]}>
            View details →
          </Text>
        </View>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
  },
  row: { flexDirection: 'row', alignItems: 'center' },
  body: { flex: 1 },
  tagsRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  distanceChip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 2, gap: 4 },
  distanceText: { fontSize: 11, fontWeight: '600' },
});