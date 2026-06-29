import React, { useState, useEffect } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { propertyService, requestService } from '../services/api';
import { Property, Room, Flat, RootStackParamList } from '../types';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { ScreenContainer, Button, Card, Badge, Thumbnail } from '../components';

type Props = NativeStackScreenProps<RootStackParamList, 'PropertyDetail'>;

export const PropertyDetailScreen: React.FC<Props> = ({ navigation, route }) => {
  const { id } = route.params;
  const { colors, type: typo, spacing } = useTheme();
  const toast = useToast();
  const [property, setProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProperty();
  }, [id]);

  const loadProperty = async () => {
    try {
      const data = await propertyService.getById(id);
      setProperty(data.property);
    } catch (error: any) {
      toast.error('Failed to load property');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  const handleRequest = async () => {
    try {
      await requestService.create(id);
      toast.success('Request sent! The owner will contact you soon.');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Request failed');
    }
  };

  const Row = ({ label, value }: { label: string; value: React.ReactNode }) => (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 }}>
      <Text style={[typo.bodySm, { color: colors.textMuted }]}>{label}</Text>
      <Text style={[typo.bodySm, { color: colors.text, fontWeight: '600' }]}>{value}</Text>
    </View>
  );

  if (loading) {
    return (
      <ScreenContainer center>
        <ActivityIndicator size="large" color={colors.primary} />
      </ScreenContainer>
    );
  }
  if (!property) return null;

  const details =
    property.details ?? (Array.isArray(property.description) ? (property.description as Room[] | Flat[]) : undefined);
  const hasDetails = details && Array.isArray(details) && details.length > 0;

  return (
    <ScreenContainer scroll>
      <Badge label={property.type.toUpperCase()} />
      <Text style={[typo.h1, { color: colors.text, marginTop: spacing.sm }]}>
        {property.title || `${property.location.area}, ${property.location.city}`}
      </Text>
      <Text style={[typo.body, { color: colors.textMuted, marginTop: 2 }]}>
        {property.address || property.location.landmark}, {property.district || property.location.district}
      </Text>
      {typeof property.description === 'string' && property.description ? (
        <Text style={[typo.body, { color: colors.text, marginTop: spacing.md }]}>{property.description}</Text>
      ) : null}

      {property.pic_urls && property.pic_urls.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: spacing.lg }}>
          {property.pic_urls.map((uri, i) => (
            <Thumbnail key={i} uri={uri} width={240} height={160} rounded={14} style={{ marginRight: spacing.md }} />
          ))}
        </ScrollView>
      )}

      {hasDetails && (
        <Card padded style={{ marginTop: spacing.lg }}>
          <Text style={[typo.bodySm, { color: colors.textMuted }]}>Rent per month</Text>
          <Text style={[typo.display, { color: colors.primary }]}>${(details![0] as any).rent_price}</Text>
        </Card>
      )}

      {property.type === 'room' && hasDetails && (
        <View style={{ marginTop: spacing.lg }}>
          <Text style={[typo.h2, { color: colors.text, marginBottom: spacing.sm }]}>Room Details</Text>
          {(details as Room[]).map((room, index) => (
            <Card key={room.id || index}>
              <Row label="Rent" value={`$${room.rent_price}`} />
              <Row label="Gender preference" value={room.expected_tenant.gender} />
              <Row label="Household preference" value={room.expected_tenant.household} />
              <Row label="Marital preference" value={room.expected_tenant.marital_status} />
              <Row label="Max roommates" value={room.expected_tenant.max_roommates} />
            </Card>
          ))}
        </View>
      )}

      {property.type === 'flat' && hasDetails && (
        <View style={{ marginTop: spacing.lg }}>
          <Text style={[typo.h2, { color: colors.text, marginBottom: spacing.sm }]}>Flat Details</Text>
          {(details as Flat[]).map((flat, index) => (
            <Card key={flat.id || index}>
              <Row label="Rooms" value={flat.no_of_rooms} />
              <Row label="Rent" value={`$${flat.rent_price}`} />
              <Row label="Max people" value={flat.tenant_expectations.max_flatmates} />
              <Row label="Household preference" value={flat.tenant_expectations.type} />
              <Row label="Marital preference" value={flat.tenant_expectations.marital_status} />
            </Card>
          ))}
        </View>
      )}

      <Button title="Request to Rent" icon="paper-plane" onPress={handleRequest} fullWidth style={{ marginTop: spacing.lg }} />
    </ScreenContainer>
  );
};
