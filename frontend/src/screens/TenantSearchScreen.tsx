import React, { useCallback, useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { propertyService, recommendationService } from '../services/api';
import { Property } from '../types';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { ScreenContainer, DropdownPicker, OptionGroup, Button, Card, Thumbnail, Badge, EmptyState } from '../components';
import { CITIES, AREAS, DISTRICTS } from '../constants/locations';

const cityOptions = CITIES.map((c) => ({ label: c, value: c }));
const areaOptions = AREAS.map((a) => ({ label: a, value: a }));
const districtOptions = DISTRICTS.map((d) => ({ label: d, value: d }));

type Props = {
  navigation: NativeStackNavigationProp<any>;
};

export const TenantSearchScreen: React.FC<Props> = ({ navigation }) => {
  const { colors, type: typo, spacing } = useTheme();
  const toast = useToast();
  const [city, setCity] = useState('');
  const [area, setArea] = useState('');
  const [district, setDistrict] = useState('');
  const [propType, setPropType] = useState<'room' | 'flat' | ''>('');
  const [properties, setProperties] = useState<Property[]>([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [recommendations, setRecommendations] = useState<Property[]>([]);
  const [recsLoading, setRecsLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      loadRecommendations();
    }, [])
  );

  const loadRecommendations = async () => {
    setRecsLoading(true);
    try {
      const data = await recommendationService.getRecommendations();
      setRecommendations(data.properties || []);
    } catch {
      // non-fatal
    } finally {
      setRecsLoading(false);
    }
  };

  const handleSearch = async () => {
    setLoading(true);
    try {
      const filters: any = {};
      if (city) filters.city = city;
      if (area) filters.area = area;
      if (district) filters.district = district;
      if (propType) filters.type = propType;
      const data = await propertyService.search(filters);
      setProperties(data.properties || []);
      setSearched(true);
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Search failed');
    } finally {
      setLoading(false);
    }
  };

  const renderRec = ({ item }: { item: Property }) => (
    <Card onPress={() => navigation.navigate('PropertyDetail', { id: item.id })} style={{ width: 220, marginRight: spacing.sm }}>
      <Thumbnail uri={item.pic_urls?.[0]} height={110} style={{ marginBottom: spacing.sm }} />
      <Badge label={item.type.toUpperCase()} />
      <Text style={[typo.bodySm, { color: colors.text, fontWeight: '600', marginTop: 6 }]} numberOfLines={1}>
        {item.title || `${item.location.area}, ${item.location.city}`}
      </Text>
      <Text style={[typo.caption, { color: colors.textMuted }]} numberOfLines={1}>{item.address || item.location.landmark}</Text>
    </Card>
  );

  const renderProperty = ({ item }: { item: Property }) => (
    <Card onPress={() => navigation.navigate('PropertyDetail', { id: item.id })}>
      <Thumbnail uri={item.pic_urls?.[0]} height={150} style={{ marginBottom: spacing.md }} />
      <Badge label={item.type.toUpperCase()} />
      <Text style={[typo.title, { color: colors.text, marginTop: 8 }]}>
        {item.title || `${item.location.area}, ${item.location.city}`}
      </Text>
      <Text style={[typo.bodySm, { color: colors.textMuted, marginTop: 2 }]}>{item.address || item.location.landmark}</Text>
    </Card>
  );

  return (
    <ScreenContainer scroll>
      <Text style={[typo.h1, { color: colors.text, marginBottom: spacing.lg }]}>Find a Property</Text>

      <Button
        title="Search near a landmark"
        icon="location"
        variant="outline"
        onPress={() => navigation.navigate('NearbySearch')}
        fullWidth
        style={{ marginBottom: spacing.lg }}
      />

      <DropdownPicker placeholder="District" value={district} options={districtOptions} onChange={setDistrict} />
      <DropdownPicker placeholder="City" value={city} options={cityOptions} onChange={setCity} />
      <DropdownPicker placeholder="Area" value={area} options={areaOptions} onChange={setArea} />
      <OptionGroup
        label="Type"
        options={[
          { value: '', label: 'Any' },
          { value: 'room', label: 'Room' },
          { value: 'flat', label: 'Flat' },
        ]}
        value={propType}
        onChange={(v) => setPropType(v as 'room' | 'flat' | '')}
      />

      <Button title="Search" icon="search" onPress={handleSearch} loading={loading} fullWidth style={{ marginTop: spacing.md, marginBottom: spacing.lg }} />

      {recommendations.length > 0 && (
        <>
          <Text style={[typo.h2, { color: colors.text, marginBottom: spacing.sm }]}>Recommended for You</Text>
          <FlatList
            data={recommendations}
            keyExtractor={(item) => item.id}
            renderItem={renderRec}
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginBottom: spacing.lg }}
          />
        </>
      )}

      {properties.length === 0 ? (
        <EmptyState
          icon="search"
          title={searched ? 'No properties found' : 'Search for a place'}
          subtitle={searched ? 'Try a different city, area, or type.' : 'Filter by city, area, or property type.'}
        />
      ) : (
        <View style={{ paddingBottom: spacing.xl }}>
          {properties.map((item) => (
            <View key={item.id}>{renderProperty({ item })}</View>
          ))}
        </View>
      )}
    </ScreenContainer>
  );
};
