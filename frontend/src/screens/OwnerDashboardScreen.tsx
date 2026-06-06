import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { propertyService } from '../services/api';
import { Property } from '../types';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

type Props = {
  navigation: NativeStackNavigationProp<any>;
};

export const OwnerDashboardScreen: React.FC<Props> = ({ navigation }) => {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProperties();
  }, []);

  const loadProperties = async () => {
    try {
      const data = await propertyService.getOwnerProperties();
      setProperties(data.properties || []);
    } catch (error: any) {
      Alert.alert('Error', 'Failed to load properties');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    Alert.alert('Confirm Delete', 'Are you sure you want to delete this property?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await propertyService.delete(id);
            loadProperties();
          } catch (error: any) {
            Alert.alert('Error', 'Failed to delete property');
          }
        },
      },
    ]);
  };

  const renderProperty = ({ item }: { item: Property }) => (
    <View style={styles.propertyCard}>
      <View style={styles.propertyInfo}>
        <Text style={styles.propertyType}>{item.type.toUpperCase()}</Text>
        <Text style={styles.propertyLocation}>{item.location.area}, {item.location.city}</Text>
        <Text style={styles.propertyAddress}>{item.location.landmark}</Text>
      </View>
      <View style={styles.propertyActions}>
        <TouchableOpacity style={styles.editButton} onPress={() => navigation.navigate('EditProperty', { property: item })}>
          <Text style={styles.editButtonText}>Edit</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.deleteButton} onPress={() => handleDelete(item.id)}>
          <Text style={styles.deleteButtonText}>Delete</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  if (loading) {
    return <View style={styles.container}><Text>Loading...</Text></View>;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>My Properties</Text>
        <TouchableOpacity style={styles.addButton} onPress={() => navigation.navigate('AddProperty')}>
          <Text style={styles.addButtonText}>+ Add Property</Text>
        </TouchableOpacity>
      </View>

      {properties.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>No properties listed yet</Text>
        </View>
      ) : (
        <FlatList data={properties} keyExtractor={(item) => item.id} renderItem={renderProperty} />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#f5f5f5' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  title: { fontSize: 24, fontWeight: 'bold' },
  addButton: { backgroundColor: '#2196F3', padding: 10, borderRadius: 8 },
  addButtonText: { color: '#fff', fontWeight: '600' },
  propertyCard: { backgroundColor: '#fff', padding: 15, borderRadius: 8, marginBottom: 10 },
  propertyInfo: { flex: 1 },
  propertyType: { color: '#2196F3', fontWeight: 'bold', fontSize: 12 },
  propertyLocation: { fontSize: 18, fontWeight: '600', marginTop: 5 },
  propertyAddress: { color: '#666', marginTop: 5 },
  propertyActions: { flexDirection: 'row', marginTop: 10 },
  editButton: { backgroundColor: '#4CAF50', padding: 8, borderRadius: 5, marginRight: 10 },
  editButtonText: { color: '#fff', fontSize: 14 },
  deleteButton: { backgroundColor: '#f44336', padding: 8, borderRadius: 5 },
  deleteButtonText: { color: '#fff', fontSize: 14 },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { fontSize: 16, color: '#666' },
});