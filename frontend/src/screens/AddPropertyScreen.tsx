import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ScrollView } from 'react-native';
import { propertyService } from '../services/api';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

type Props = {
  navigation: NativeStackNavigationProp<any>;
};

export const AddPropertyScreen: React.FC<Props> = ({ navigation }) => {
  const [type, setType] = useState<'room' | 'flat'>('room');
  const [landmark, setLandmark] = useState('');
  const [area, setArea] = useState('');
  const [city, setCity] = useState('');
  const [district, setDistrict] = useState('');
  const [noOfRooms, setNoOfRooms] = useState('1');
  const [noOfFlats, setNoOfFlats] = useState('1');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!landmark || !area || !city || !district) {
      Alert.alert('Error', 'Please fill in all location fields');
      return;
    }

    setLoading(true);
    try {
      const property = await propertyService.create({
        location: { landmark, area, city, district },
        type,
        no_of_rooms: parseInt(noOfRooms),
        no_of_flats: parseInt(noOfFlats),
        pics: [],
      });

      Alert.alert('Success', 'Property created! Now add room/flat details.');
      navigation.goBack();
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.error || 'Failed to create property');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Add Property</Text>

      <Text style={styles.label}>Property Type</Text>
      <View style={styles.typeContainer}>
        <TouchableOpacity style={[styles.typeButton, type === 'room' && styles.typeButtonActive]} onPress={() => setType('room')}>
          <Text style={[styles.typeText, type === 'room' && styles.typeTextActive]}>Room</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.typeButton, type === 'flat' && styles.typeButtonActive]} onPress={() => setType('flat')}>
          <Text style={[styles.typeText, type === 'flat' && styles.typeTextActive]}>Flat</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.label}>Location</Text>
      <TextInput style={styles.input} placeholder="Landmark" value={landmark} onChangeText={setLandmark} />
      <TextInput style={styles.input} placeholder="Area" value={area} onChangeText={setArea} />
      <TextInput style={styles.input} placeholder="City" value={city} onChangeText={setCity} />
      <TextInput style={styles.input} placeholder="District" value={district} onChangeText={setDistrict} />

      <Text style={styles.label}>Property Details</Text>
      <TextInput style={styles.input} placeholder="Number of Rooms" value={noOfRooms} onChangeText={setNoOfRooms} keyboardType="numeric" />
      <TextInput style={styles.input} placeholder="Number of Flats" value={noOfFlats} onChangeText={setNoOfFlats} keyboardType="numeric" />

      <TouchableOpacity style={styles.submitButton} onPress={handleSubmit} disabled={loading}>
        <Text style={styles.submitButtonText}>{loading ? 'Creating...' : 'Create Property'}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#fff' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 20 },
  label: { fontSize: 16, fontWeight: '600', marginTop: 15, marginBottom: 10 },
  input: { borderWidth: 1, borderColor: '#ddd', padding: 15, marginBottom: 10, borderRadius: 8 },
  typeContainer: { flexDirection: 'row' },
  typeButton: { flex: 1, padding: 15, backgroundColor: '#f5f5f5', marginHorizontal: 5, borderRadius: 8, alignItems: 'center' },
  typeButtonActive: { backgroundColor: '#2196F3' },
  typeText: { fontSize: 16 },
  typeTextActive: { color: '#fff' },
  submitButton: { backgroundColor: '#2196F3', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 20 },
  submitButtonText: { color: '#fff', fontSize: 18, fontWeight: '600' },
});