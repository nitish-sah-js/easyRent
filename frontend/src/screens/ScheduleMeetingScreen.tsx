import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { requestService } from '../services/api';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';

type Props = {
  navigation: NativeStackNavigationProp<any>;
  route: RouteProp<{ params: { request: any } }, 'params'>;
};

export const ScheduleMeetingScreen: React.FC<Props> = ({ navigation, route }) => {
  const { request } = route.params;
  const [meetingTime, setMeetingTime] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSchedule = async () => {
    if (!meetingTime) {
      Alert.alert('Error', 'Please enter meeting time');
      return;
    }

    setLoading(true);
    try {
      await requestService.updateStatus(request.id, 'meeting_scheduled', meetingTime);
      Alert.alert('Success', 'Meeting scheduled!');
      navigation.goBack();
    } catch (error: any) {
      Alert.alert('Error', 'Failed to schedule meeting');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Schedule Meeting</Text>
      <Text style={styles.subtitle}>with {request.tenant_name}</Text>

      <TextInput
        style={styles.input}
        placeholder="Meeting Date & Time (e.g., 2024-12-20 10:00)"
        value={meetingTime}
        onChangeText={setMeetingTime}
      />

      <TouchableOpacity style={styles.scheduleButton} onPress={handleSchedule} disabled={loading}>
        <Text style={styles.scheduleButtonText}>{loading ? 'Scheduling...' : 'Confirm Meeting'}</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#fff' },
  title: { fontSize: 24, fontWeight: 'bold' },
  subtitle: { fontSize: 16, color: '#666', marginBottom: 20 },
  input: { borderWidth: 1, borderColor: '#ddd', padding: 15, borderRadius: 8, marginBottom: 20 },
  scheduleButton: { backgroundColor: '#2196F3', padding: 15, borderRadius: 8, alignItems: 'center' },
  scheduleButtonText: { color: '#fff', fontSize: 18, fontWeight: '600' },
});