import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { requestService } from '../services/api';
import { RentalRequest } from '../types';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

type Props = {
  navigation: NativeStackNavigationProp<any>;
};

export const OwnerRequestsScreen: React.FC<Props> = ({ navigation }) => {
  const [requests, setRequests] = useState<RentalRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadRequests();
  }, []);

  const loadRequests = async () => {
    try {
      const data = await requestService.getOwnerRequests();
      setRequests(data.requests || []);
    } catch (error: any) {
      Alert.alert('Error', 'Failed to load requests');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (id: string, status: string) => {
    try {
      await requestService.updateStatus(id, status as any);
      Alert.alert('Success', `Request ${status}`);
      loadRequests();
    } catch (error: any) {
      Alert.alert('Error', 'Failed to update request');
    }
  };

  const renderRequest = ({ item }: { item: any }) => (
    <View style={styles.requestCard}>
      <View style={styles.requestInfo}>
        <Text style={styles.propertyLocation}>{item.location?.area}, {item.location?.city}</Text>
        <Text style={styles.tenantName}>Tenant: {item.tenant_name}</Text>
        <Text style={styles.tenantEmail}>{item.tenant_email}</Text>
        <Text style={styles.status}>Status: {item.status}</Text>
        {item.payment_completed && <Text style={styles.paymentBadge}>Payment Done</Text>}
      </View>
      <View style={styles.requestActions}>
        {item.status === 'pending' && (
          <>
            <TouchableOpacity style={styles.approveButton} onPress={() => handleUpdateStatus(item.id, 'approved')}>
              <Text style={styles.approveButtonText}>Approve</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.rejectButton} onPress={() => handleUpdateStatus(item.id, 'rejected')}>
              <Text style={styles.rejectButtonText}>Reject</Text>
            </TouchableOpacity>
          </>
        )}
        {item.status === 'approved' && (
          <TouchableOpacity style={styles.scheduleButton} onPress={() => navigation.navigate('ScheduleMeeting', { request: item })}>
            <Text style={styles.scheduleButtonText}>Schedule Meeting</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  if (loading) {
    return <View style={styles.container}><Text>Loading...</Text></View>;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Rental Requests</Text>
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
  requestInfo: { flex: 1 },
  propertyLocation: { fontSize: 18, fontWeight: '600' },
  tenantName: { marginTop: 5 },
  tenantEmail: { color: '#666' },
  status: { marginTop: 5, color: '#2196F3' },
  paymentBadge: { backgroundColor: '#4CAF50', color: '#fff', padding: 5, borderRadius: 5, marginTop: 5, alignSelf: 'flex-start' },
  requestActions: { flexDirection: 'row', marginTop: 10 },
  approveButton: { backgroundColor: '#4CAF50', padding: 8, borderRadius: 5, marginRight: 10 },
  approveButtonText: { color: '#fff' },
  rejectButton: { backgroundColor: '#f44336', padding: 8, borderRadius: 5 },
  rejectButtonText: { color: '#fff' },
  scheduleButton: { backgroundColor: '#2196F3', padding: 8, borderRadius: 5 },
  scheduleButtonText: { color: '#fff' },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});