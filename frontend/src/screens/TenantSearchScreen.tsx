import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, FlatList, StyleSheet, Alert } from 'react-native';
import { propertyService } from '../services/api';
import { Property } from '../types';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

type Props = {
  navigation: NativeStackNavigationProp<any>;
};

export const TenantSearchScreen: React.FC<Props> = ({ navigation }) => {
  const [city, setCity] = useState('');
  const [area, setArea] = useState('');
  const [type, setType] = useState<'room' | 'flat' | ''>('');
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(false);

  const handleSearch = async () => {
    setLoading(true);
    try {
      const filters: any = {};
      if (city) filters.city = city;
      if (area) filters.area = area;
      if (type) filters.type = type;

      const data = await propertyService.search(filters);
      setProperties(data.properties || []);
    } catch (error: any) {
      Alert.alert('Search Failed', error.response?.data?.error || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const renderProperty = ({ item }: { item: Property }) => (
    <TouchableOpacity style={styles.propertyCard} onPress={() => navigation.navigate('PropertyDetail', { id: item.id })}>
      <Text style={styles.propertyType}>{item.type.toUpperCase()}</Text>
      <Text style={styles.propertyLocation}>{item.location.area}, {item.location.city}</Text>
      <Text style={styles.propertyAddress}>{item.location.landmark}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Find a Property</Text>

      <TextInput style={styles.input} placeholder="City" value={city} onChangeText={setCity} />
      <TextInput style={styles.input} placeholder="Area" value={area} onChangeText={setArea} />

      <View style={styles.typeContainer}>
        <TouchableOpacity style={[styles.typeButton, type === 'room' && styles.typeButtonActive]} onPress={() => setType('room')}>
          <Text style={[styles.typeText, type === 'room' && styles.typeTextActive]}>Room</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.typeButton, type === 'flat' && styles.typeButtonActive]} onPress={() => setType('flat')}>
          <Text style={[styles.typeText, type === 'flat' && styles.typeTextActive]}>Flat</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.typeButton, type === '' && styles.typeButtonActive]} onPress={() => setType('')}>
          <Text style={[styles.typeText, type === '' && styles.typeTextActive]}>Any</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.searchButton} onPress={handleSearch}>
        <Text style={styles.searchButtonText}>Search</Text>
      </TouchableOpacity>

      <FlatList data={properties} keyExtractor={(item) => item.id} renderItem={renderProperty} style={styles.list} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#f5f5f5' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 20 },
  input: { backgroundColor: '#fff', padding: 15, marginBottom: 10, borderRadius: 8 },
  typeContainer: { flexDirection: 'row', marginBottom: 15 },
  typeButton: { flex: 1, padding: 10, backgroundColor: '#fff', marginHorizontal: 3, borderRadius: 8, alignItems: 'center' },
  typeButtonActive: { backgroundColor: '#2196F3' },
  typeText: { color: '#333' },
  typeTextActive: { color: '#fff' },
  searchButton: { backgroundColor: '#2196F3', padding: 15, borderRadius: 8, alignItems: 'center', marginBottom: 20 },
  searchButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  list: { flex: 1 },
  propertyCard: { backgroundColor: '#fff', padding: 15, marginBottom: 10, borderRadius: 8 },
  propertyType: { color: '#2196F3', fontWeight: 'bold', fontSize: 12 },
  propertyLocation: { fontSize: 18, fontWeight: '600', marginTop: 5 },
  propertyAddress: { color: '#666', marginTop: 5 },
});