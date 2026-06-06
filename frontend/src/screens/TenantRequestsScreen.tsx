import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { requestService } from '../services/api';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

type Props = {
  navigation: NativeStackNavigationProp<any>;
};

export const TenantRequestsScreen: React.FC<Props> = ({ navigation }) => {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadRequests();
  }, []);

  const loadRequests = async () => {
    try {
      const data = await requestService.getTenantRequests();
      setRequests(data.requests || []);
    } catch (error: any) {
      Alert.alert('Error', 'Failed to load requests');
    } finally {
      setLoading(false);
    }
  };

  const handlePayment = async (id: string) => {
    Alert.alert('Mock Payment', 'Simulating payment...', [
      {
        text: 'Pay Now',
        onPress: async () => {
          try {
            await requestService.completePayment(id);
            Alert.alert('Success', 'Payment completed! Landmark revealed.');
          } catch (error: any) {
            Alert.alert('Error', 'Payment failed');
          }
        },
      },
    ]);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return '#4CAF50';
      case 'rejected': return '#f44336';
      case 'meeting_scheduled': return '#2196F3';
      default: return '#ff9800';
    }
  };

  const renderRequest = ({ item }: { item: any }) => (
    <View style={styles.requestCard}>
      <Text style={styles.propertyLocation}>{item.location?.area}, {item.location?.city}</Text>
      <Text style={styles.propertyType}>{item.type?.toUpperCase()}</Text>
      <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
        <Text style={styles.statusText}>{item.status.replace('_', ' ')}</Text>
      </View>
      {item.meeting_time && <Text style={styles.meetingTime}>Meeting: {item.meeting_time}</Text>}
      {item.status === 'approved' && !item.payment_completed && (
        <TouchableOpacity style={styles.payButton} onPress={() => handlePayment(item.id)}>
          <Text style={styles.payButtonText}>Pay to Reveal Landmark</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  if (loading) {
    return <View style={styles.container}><Text>Loading...</Text></View>;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>My Requests</Text>
      {requests.length === 0 ? (
        <View style={styles.emptyState}><Text>No requests yet</Text></View>
      ) : (
        <FlatList data={requests} keyExtractor={(item) => item.id} renderItem={renderRequest} />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#f5f5f5' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 20 },
  requestCard: { backgroundColor: '#fff', padding: 15, borderRadius: 8, marginBottom: 10 },
  propertyLocation: { fontSize: 18, fontWeight: '600' },
  propertyType: { color: '#666', marginTop: 5 },
  statusBadge: { padding: 5, borderRadius: 5, alignSelf: 'flex-start', marginTop: 10 },
  statusText: { color: '#fff', fontSize: 12 },
  meetingTime: { marginTop: 10, color: '#2196F3' },
  payButton: { backgroundColor: '#4CAF50', padding: 12, borderRadius: 8, marginTop: 10, alignItems: 'center' },
  payButtonText: { color: '#fff', fontWeight: '600' },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});