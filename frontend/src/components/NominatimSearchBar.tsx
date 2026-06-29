import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { locationService } from '../services/api';

export type NominatimPlace = {
  placeId: number;
  displayName: string;
  shortName: string;
  category: string;
  latitude: number;
  longitude: number;
};

type Props = {
  value: string;
  onChangeText: (text: string) => void;
  onSelect: (place: NominatimPlace) => void;
  placeholder?: string;
};

const DEBOUNCE_MS = 300;

const formatCategory = (raw: string): string =>
  raw.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

export const NominatimSearchBar: React.FC<Props> = ({
  value,
  onChangeText,
  onSelect,
  placeholder = 'Search a place, landmark, area...',
}) => {
  const { colors, radius, spacing, shadow } = useTheme();
  const [suggestions, setSuggestions] = useState<NominatimPlace[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const query = value.trim();
    if (query.length < 3) {
      setSuggestions([]);
      setLoading(false);
      setError(null);
      return;
    }

    debounceRef.current = setTimeout(async () => {
      if (abortRef.current) abortRef.current.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setLoading(true);
      setError(null);
      try {
        const data = await locationService.search(query, 5);
        if (controller.signal.aborted) return;
        const results: any[] = data?.results ?? [];
        const mapped: NominatimPlace[] = results.map((item) => ({
          placeId: item.placeId,
          displayName: item.displayName,
          shortName: item.shortName,
          category: item.category,
          latitude: item.latitude,
          longitude: item.longitude,
        }));
        setSuggestions(mapped);
      } catch (e: any) {
        if (controller.signal.aborted) return;
        setError(e?.response?.data?.error || e?.message || 'Failed to search');
        setSuggestions([]);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, DEBOUNCE_MS);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [value]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const handleSelect = (place: NominatimPlace) => {
    Keyboard.dismiss();
    setOpen(false);
    setSuggestions([]);
    onSelect(place);
  };

  const showDropdown = open && (loading || suggestions.length > 0 || error);

  return (
    <View style={styles.wrap}>
      <View
        style={[
          styles.field,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderRadius: radius.md,
          },
        ]}
      >
        <Ionicons name="search" size={18} color={colors.textMuted} style={styles.icon} />
        <TextInput
          value={value}
          onChangeText={(t) => {
            onChangeText(t);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder={placeholder}
          placeholderTextColor={colors.textSubtle}
          autoCorrect={false}
          autoCapitalize="words"
          style={[styles.input, { color: colors.text }]}
        />
        {loading ? <ActivityIndicator size="small" color={colors.primary} /> : null}
        {value.length > 0 && !loading ? (
          <Pressable
            onPress={() => {
              onChangeText('');
              setSuggestions([]);
              setError(null);
            }}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Clear search"
            style={Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : undefined}
          >
            <Ionicons name="close-circle" size={18} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>

      {showDropdown ? (
        <View
          style={[
            styles.dropdown,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radius.md,
              top: 56,
              ...shadow.md,
            },
          ]}
        >
          {error ? (
            <View style={[styles.row, { paddingVertical: spacing.md }]}>
              <Ionicons name="alert-circle-outline" size={18} color={colors.danger} />
              <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text>
            </View>
          ) : suggestions.length === 0 && !loading ? (
            <View style={[styles.row, { paddingVertical: spacing.md }]}>
              <Ionicons name="search-outline" size={18} color={colors.textMuted} />
              <Text style={{ color: colors.textMuted, marginLeft: 8 }}>No results found</Text>
            </View>
          ) : suggestions.map((item, index) => (
            <View key={String(item.placeId)}>
              <Pressable
                onPress={() => handleSelect(item)}
                style={({ pressed }) => [
                  styles.suggestion,
                  pressed && { backgroundColor: colors.surfaceAlt },
                  Platform.OS === 'web' && ({ cursor: 'pointer' } as object),
                ]}
              >
                <View style={styles.suggestionMain}>
                  <Text style={[styles.shortName, { color: colors.text }]} numberOfLines={1}>
                    {item.shortName}
                  </Text>
                  <Text style={[styles.fullName, { color: colors.textMuted }]} numberOfLines={2}>
                    {item.displayName}
                  </Text>
                </View>
                <Badge label={formatCategory(item.category)} />
              </Pressable>
              {index < suggestions.length - 1 ? (
                <View style={{ height: 1, backgroundColor: colors.border }} />
              ) : null}
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
};

const Badge: React.FC<{ label: string }> = ({ label }) => {
  const { colors, radius } = useTheme();
  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: colors.surfaceAlt, borderRadius: radius.pill },
      ]}
    >
      <Text style={[styles.badgeText, { color: colors.textMuted }]}>{label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { zIndex: 10, position: 'relative' },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  icon: { marginRight: 8 },
  input: { flex: 1, paddingVertical: 12, fontSize: 16 },
  dropdown: {
    position: 'absolute',
    left: 0,
    right: 0,
    borderWidth: 1,
    maxHeight: 280,
    overflow: 'hidden',
  },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12 },
  errorText: { marginLeft: 8, fontSize: 14 },
  suggestion: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 12,
  },
  suggestionMain: { flex: 1 },
  shortName: { fontSize: 15, fontWeight: '600' },
  fullName: { fontSize: 12, marginTop: 2 },
  badge: { paddingHorizontal: 10, paddingVertical: 3 },
  badgeText: { fontSize: 11, fontWeight: '700', letterSpacing: 0.3 },
});