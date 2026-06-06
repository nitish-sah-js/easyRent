import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, FlatList, StyleSheet, Alert } from 'react-native';
import { propertyService, requestService } from '../services/api';
import { Property, Room, Flat } from '../types';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';

type Props = {
  navigation: NativeStackNavigationProp<any>;
  route: RouteProp<{ params: { id: string } }, 'params'>;
};

export const PropertyDetailScreen: React.FC<Props> = ({ navigation, route }) => {
  const { id } = route.params;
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
      Alert.alert('Error', 'Failed to load property');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  const handleRequest = async () => {
    try {
      await requestService.create(id);
      Alert.alert('Success', 'Request sent! The owner will contact you soon.');
    } catch (error: any) {
      Alert.alert('Request Failed', error.response?.data?.error || 'Something went wrong');
    }
  };

  if (loading) {
    return <View style={styles.container}><Text>Loading...</Text></View>;
  }

  if (!property) {
    return <View style={styles.container}><Text>Property not found</Text></View>;
  }

  const description = property.description as Room[] | Flat[] | undefined;

  return (
    <View style={styles.container}>
      <Text style={styles.type}>{property.type.toUpperCase()}</Text>
      <Text style={styles.location}>{property.location.area}, {property.location.city}</Text>
      <Text style={styles.address}>{property.location.landmark}, {property.location.district}</Text>

      {description && Array.isArray(description) && description.length > 0 && (
        <View style={styles.priceSection}>
          <Text style={styles.priceLabel}>
            {property.type === 'room' ? 'Rent per month' : 'Rent per month'}
          </Text>
          <Text style={styles.price}>
            ${(description[0] as any).rent_price}
          </Text>
        </View>
      )}

      {property.type === 'room' && description && (
        <View style={styles.detailsSection}>
          <Text style={styles.sectionTitle}>Room Details</Text>
          {(description as Room[]).map((room, index) => (
            <View key={room.id || index} style={styles.detailCard}>
              <Text>Size: {room.size}</Text>
              <Text>Rent: ${room.rent_price}</Text>
              <Text>Gender: {room.expected_tenant.gender}</Text>
              <Text>Status: {room.expected_tenant.marital_status}</Text>
              <Text>Occupation: {room.expected_tenant.occupation}</Text>
              <Text>Max Roommates: {room.expected_tenant.max_roommates}</Text>
            </View>
          ))}
        </View>
      )}

      {property.type === 'flat' && description && (
        <View style={styles.detailsSection}>
          <Text style={styles.sectionTitle}>Flat Details</Text>
          {(description as Flat[]).map((flat, index) => (
            <View key={flat.id || index} style={styles.detailCard}>
              <Text>Rooms: {flat.no_of_rooms}</Text>
              <Text>Bathrooms: {flat.bathrooms}</Text>
              <Text>Kitchens: {flat.kitchens}</Text>
              <Text>Rent: ${flat.rent_price}</Text>
            </View>
          ))}
        </View>
      )}

      <TouchableOpacity style={styles.requestButton} onPress={handleRequest}>
        <Text style={styles.requestButtonText}>Request to Rent</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#fff' },
  type: { color: '#2196F3', fontWeight: 'bold', fontSize: 14 },
  location: { fontSize: 24, fontWeight: 'bold', marginTop: 5 },
  address: { color: '#666', marginTop: 5 },
  priceSection: { marginTop: 20, padding: 15, backgroundColor: '#f5f5f5', borderRadius: 8 },
  priceLabel: { fontSize: 14, color: '#666' },
  price: { fontSize: 28, fontWeight: 'bold', color: '#2196F3' },
  detailsSection: { marginTop: 20 },
  sectionTitle: { fontSize: 18, fontWeight: '600', marginBottom: 10 },
  detailCard: { padding: 15, backgroundColor: '#f5f5f5', borderRadius: 8, marginBottom: 10 },
  requestButton: { backgroundColor: '#2196F3', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 20 },
  requestButtonText: { color: '#fff', fontSize: 18, fontWeight: '600' },
});