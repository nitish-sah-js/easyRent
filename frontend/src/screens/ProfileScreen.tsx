import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { authService } from '../services/api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

type Props = {
  navigation: NativeStackNavigationProp<any>;
};

export const ProfileScreen: React.FC<Props> = ({ navigation }) => {
  const [user, setUser] = useState<any>(null);
  const [preferences, setPreferences] = useState({
    gender: 'any',
    marital_status: 'any',
    roommates: 0,
    budget: 0,
    preference: 'any',
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const userData = await authService.getProfile();
      setUser(userData.user);

      const prefData = await authService.getPreferences();
      if (prefData.preferences) {
        setPreferences(prefData.preferences);
      }
    } catch (error: any) {
      Alert.alert('Error', 'Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const handleSavePreferences = async () => {
    try {
      await authService.updatePreferences(preferences);
      Alert.alert('Success', 'Preferences saved!');
    } catch (error: any) {
      Alert.alert('Error', 'Failed to save preferences');
    }
  };

  const handleLogout = async () => {
    await AsyncStorage.removeItem('token');
    await AsyncStorage.removeItem('user');
    navigation.replace('Auth');
  };

  if (loading) {
    return <View style={styles.container}><ActivityIndicator size="large" /></View>;
  }

  return (
    <View style={styles.container}>
      <View style={styles.profileHeader}>
        <Text style={styles.userName}>{user?.name}</Text>
        <Text style={styles.userEmail}>{user?.email}</Text>
        <View style={styles.roleBadge}>
          <Text style={styles.roleText}>{user?.role?.toUpperCase()}</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Preferences</Text>

      <Text style={styles.label}>Gender Preference</Text>
      <View style={styles.optionsRow}>
        {['male', 'female', 'any'].map((opt) => (
          <TouchableOpacity
            key={opt}
            style={[styles.optionButton, preferences.gender === opt && styles.optionButtonActive]}
            onPress={() => setPreferences({ ...preferences, gender: opt })}
          >
            <Text style={[styles.optionText, preferences.gender === opt && styles.optionTextActive]}>{opt}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Marital Status</Text>
      <View style={styles.optionsRow}>
        {['bachelor', 'married', 'any'].map((opt) => (
          <TouchableOpacity
            key={opt}
            style={[styles.optionButton, preferences.marital_status === opt && styles.optionButtonActive]}
            onPress={() => setPreferences({ ...preferences, marital_status: opt })}
          >
            <Text style={[styles.optionText, preferences.marital_status === opt && styles.optionTextActive]}>{opt}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Max Roommates</Text>
      <TextInput
        style={styles.input}
        value={String(preferences.roommates)}
        onChangeText={(val) => setPreferences({ ...preferences, roommates: parseInt(val) || 0 })}
        keyboardType="numeric"
      />

      <Text style={styles.label}>Budget</Text>
      <TextInput
        style={styles.input}
        value={String(preferences.budget)}
        onChangeText={(val) => setPreferences({ ...preferences, budget: parseFloat(val) || 0 })}
        keyboardType="numeric"
      />

      <Text style={styles.label}>Property Type</Text>
      <View style={styles.optionsRow}>
        {['room', 'flat', 'any'].map((opt) => (
          <TouchableOpacity
            key={opt}
            style={[styles.optionButton, preferences.preference === opt && styles.optionButtonActive]}
            onPress={() => setPreferences({ ...preferences, preference: opt })}
          >
            <Text style={[styles.optionText, preferences.preference === opt && styles.optionTextActive]}>{opt}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity style={styles.saveButton} onPress={handleSavePreferences}>
        <Text style={styles.saveButtonText}>Save Preferences</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutButtonText}>Logout</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#fff' },
  profileHeader: { alignItems: 'center', marginBottom: 30 },
  userName: { fontSize: 24, fontWeight: 'bold' },
  userEmail: { color: '#666', marginTop: 5 },
  roleBadge: { backgroundColor: '#2196F3', paddingHorizontal: 15, paddingVertical: 5, borderRadius: 15, marginTop: 10 },
  roleText: { color: '#fff', fontWeight: '600' },
  sectionTitle: { fontSize: 18, fontWeight: '600', marginBottom: 15 },
  label: { fontSize: 14, color: '#666', marginTop: 15, marginBottom: 5 },
  optionsRow: { flexDirection: 'row' },
  optionButton: { flex: 1, padding: 10, borderWidth: 1, borderColor: '#ddd', marginHorizontal: 3, borderRadius: 8, alignItems: 'center' },
  optionButtonActive: { backgroundColor: '#2196F3', borderColor: '#2196F3' },
  optionText: { color: '#333' },
  optionTextActive: { color: '#fff' },
  input: { borderWidth: 1, borderColor: '#ddd', padding: 15, borderRadius: 8 },
  saveButton: { backgroundColor: '#2196F3', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 20 },
  saveButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  logoutButton: { padding: 15, borderWidth: 1, borderColor: '#f44336', borderRadius: 8, alignItems: 'center', marginTop: 10 },
  logoutButtonText: { color: '#f44336', fontSize: 16 },
});