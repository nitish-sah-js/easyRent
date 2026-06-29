import React, { useState, useEffect } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { propertyService } from '../services/api';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useRoute } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { ScreenContainer, Input, DropdownPicker, OptionGroup, Button, Thumbnail } from '../components';
import { CITIES, AREAS, DISTRICTS } from '../constants/locations';

const cityOptions = CITIES.map((c) => ({ label: c, value: c }));
const areaOptions = AREAS.map((a) => ({ label: a, value: a }));
const districtOptions = DISTRICTS.map((d) => ({ label: d, value: d }));

type Props = {
  navigation: NativeStackNavigationProp<any>;
};

const genderOptions = [
  { value: 'male', label: 'Male only' },
  { value: 'female', label: 'Female only' },
  { value: 'any', label: 'Any' },
];
const householdOptions = [
  { value: 'individual', label: 'Individuals' },
  { value: 'family', label: 'Family' },
  { value: 'any', label: 'Any' },
];
const maritalOptions = [
  { value: 'bachelor', label: 'Bachelor' },
  { value: 'married', label: 'Married' },
  { value: 'any', label: 'Any' },
];

export const AddPropertyScreen: React.FC<Props> = ({ navigation }) => {
  const route = useRoute() as { params?: { property?: any } };
  const editingProperty = route.params?.property;
  const { colors, type: typo, spacing, radius } = useTheme();
  const toast = useToast();

  const [type, setType] = useState<'room' | 'flat'>(editingProperty?.type ?? 'room');
  const [landmark, setLandmark] = useState(editingProperty?.location?.landmark ?? '');
  const [area, setArea] = useState(editingProperty?.location?.area ?? '');
  const [city, setCity] = useState(editingProperty?.location?.city ?? '');
  const [district, setDistrict] = useState(editingProperty?.location?.district ?? '');
  const [photos, setPhotos] = useState<{ key: string; url: string }[]>(
    (editingProperty?.pics ?? []).map((key: string, i: number) => ({ key, url: editingProperty?.pic_urls?.[i] ?? key }))
  );
  const [uploadingPhotos, setUploadingPhotos] = useState(false);

  const [rentPrice, setRentPrice] = useState('');
  const [genderPref, setGenderPref] = useState('any');
  const [householdPref, setHouseholdPref] = useState('any');
  const [maritalPref, setMaritalPref] = useState('any');
  const [numberOfRooms, setNumberOfRooms] = useState(String(editingProperty?.no_of_rooms ?? 1));
  const [maxRoommates, setMaxRoommates] = useState('1');
  const [maxPeople, setMaxPeople] = useState('1');
  const [flatRooms, setFlatRooms] = useState('1');
  const [existingDetail, setExistingDetail] = useState<{ id: string; kind: 'room' | 'flat' } | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!editingProperty) return;
    loadDetails(editingProperty.id);
  }, []);

  const loadDetails = async (propertyId: string) => {
    try {
      const data = await propertyService.getById(propertyId);
      const detail = data.property?.description?.[0];
      if (!detail) return;
      setRentPrice(String(detail.rent_price ?? ''));
      if (data.property.type === 'room') {
        setExistingDetail({ id: detail.id, kind: 'room' });
        setGenderPref(detail.expected_tenant?.gender ?? 'any');
        setHouseholdPref(detail.expected_tenant?.household ?? 'any');
        setMaritalPref(detail.expected_tenant?.marital_status ?? 'any');
        setMaxRoommates(String(detail.expected_tenant?.max_roommates ?? 1));
      } else {
        setExistingDetail({ id: detail.id, kind: 'flat' });
        setHouseholdPref(detail.tenant_expectations?.type ?? 'any');
        setMaritalPref(detail.tenant_expectations?.marital_status ?? 'any');
        setMaxPeople(String(detail.tenant_expectations?.max_flatmates ?? 1));
        setFlatRooms(String(detail.no_of_rooms ?? 1));
      }
    } catch {
      // non-fatal
    }
  };

  const saveRoomDetail = async (propertyId: string) => {
    const payload = {
      property_id: propertyId,
      rent_price: parseFloat(rentPrice) || 0,
      expected_tenant: { gender: genderPref, household: householdPref, marital_status: maritalPref, max_roommates: parseInt(maxRoommates) || 0 },
    };
    if (existingDetail?.kind === 'room') await propertyService.updateRoom(existingDetail.id, payload);
    else await propertyService.createRoom(payload);
  };

  const saveFlatDetail = async (propertyId: string) => {
    const payload = {
      property_id: propertyId,
      rent_price: parseFloat(rentPrice) || 0,
      no_of_rooms: parseInt(flatRooms) || 1,
      tenant_expectations: { type: householdPref, marital_status: maritalPref, max_flatmates: parseInt(maxPeople) || 0 },
    };
    if (existingDetail?.kind === 'flat') await propertyService.updateFlat(existingDetail.id, payload);
    else await propertyService.createFlat(payload);
  };

  const pickImages = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      toast.error('Allow photo library access to add pictures.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], base64: true, quality: 0.6, allowsMultipleSelection: true });
    if (result.canceled) return;
    const images = result.assets.filter((a) => a.base64).map((a) => ({ data: a.base64 as string, mimeType: a.mimeType || 'image/jpeg' }));
    if (images.length === 0) return;
    setUploadingPhotos(true);
    try {
      const data = await propertyService.uploadImages(images);
      const added = (data.keys || []).map((key: string, i: number) => ({ key, url: data.urls?.[i] ?? key }));
      setPhotos((prev) => [...prev, ...added]);
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to upload images');
    } finally {
      setUploadingPhotos(false);
    }
  };

  const removePhoto = (key: string) => setPhotos((prev) => prev.filter((p) => p.key !== key));

  const handleSubmit = async () => {
    if (!landmark || !area || !city || !district) {
      toast.error('Please fill in all location fields');
      return;
    }
    if (!rentPrice || parseFloat(rentPrice) <= 0) {
      toast.error('Please enter a valid rent amount');
      return;
    }
    setLoading(true);
    try {
      const propertyPayload = {
        location: { landmark, area, city, district },
        type,
        pics: photos.map((p) => p.key),
        no_of_rooms: type === 'room' ? parseInt(numberOfRooms) || 1 : 0,
        no_of_flats: type === 'flat' ? 1 : 0,
      };
      let propertyId: string;
      if (editingProperty) {
        await propertyService.update(editingProperty.id, propertyPayload);
        propertyId = editingProperty.id;
      } else {
        const created = await propertyService.create(propertyPayload);
        propertyId = created.property.id;
      }
      if (type === 'room') await saveRoomDetail(propertyId);
      else await saveFlatDetail(propertyId);
      toast.success(editingProperty ? 'Property updated!' : 'Property created!');
      navigation.goBack();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to save property');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer scroll>
      <Text style={[typo.h1, { color: colors.text, marginBottom: spacing.lg }]}>
        {editingProperty ? 'Edit Property' : 'Add Property'}
      </Text>

      <OptionGroup
        label="Property Type"
        options={[{ value: 'room', label: 'Room' }, { value: 'flat', label: 'Flat' }]}
        value={type}
        onChange={(v) => setType(v as 'room' | 'flat')}
      />

      <Text style={[typo.h2, { color: colors.text, marginTop: spacing.lg, marginBottom: spacing.sm }]}>Location</Text>
      <Input placeholder="Landmark" value={landmark} onChangeText={setLandmark} />
      <DropdownPicker placeholder="Area" value={area} options={areaOptions} onChange={setArea} />
      <DropdownPicker placeholder="City" value={city} options={cityOptions} onChange={setCity} />
      <DropdownPicker placeholder="District" value={district} options={districtOptions} onChange={setDistrict} />

      <Text style={[typo.h2, { color: colors.text, marginTop: spacing.lg, marginBottom: spacing.sm }]}>Photos</Text>
      <View style={styles.photoRow}>
        {photos.map((photo) => (
          <View key={photo.key} style={styles.photoBox}>
            <Thumbnail uri={photo.url} width={90} height={90} rounded={radius.md} />
            <Pressable onPress={() => removePhoto(photo.key)} style={[styles.removePhoto, { backgroundColor: colors.danger }]}>
              <Ionicons name="close" size={14} color={colors.onAccent} />
            </Pressable>
          </View>
        ))}
        <Pressable
          onPress={pickImages}
          disabled={uploadingPhotos}
          style={(s: any) => [
            styles.addPhoto,
            { borderColor: colors.primary, borderRadius: radius.md },
            s.hovered && { backgroundColor: colors.surfaceAlt },
            Platform.OS === 'web' && ({ cursor: 'pointer' } as object),
          ]}
        >
          {uploadingPhotos ? <ActivityIndicator color={colors.primary} /> : <Ionicons name="camera" size={24} color={colors.primary} />}
        </Pressable>
      </View>

      {type === 'room' ? (
        <>
          <Text style={[typo.h2, { color: colors.text, marginTop: spacing.lg, marginBottom: spacing.sm }]}>Room Details</Text>
          <Input label="Number of Rooms" value={numberOfRooms} onChangeText={setNumberOfRooms} keyboardType="numeric" />
          <Input label="Rent per month" value={rentPrice} onChangeText={setRentPrice} keyboardType="numeric" placeholder="e.g. 8000" />
          <Input label="Max Roommates Allowed" value={maxRoommates} onChangeText={setMaxRoommates} keyboardType="numeric" />

          <Text style={[typo.h2, { color: colors.text, marginTop: spacing.md, marginBottom: spacing.sm }]}>Tenant Preferences</Text>
          <OptionGroup label="Gender Preference" options={genderOptions} value={genderPref} onChange={setGenderPref} />
          <OptionGroup label="Household Preference" options={householdOptions} value={householdPref} onChange={setHouseholdPref} />
          <OptionGroup label="Marital Status Preference" options={maritalOptions} value={maritalPref} onChange={setMaritalPref} />
        </>
      ) : (
        <>
          <Text style={[typo.h2, { color: colors.text, marginTop: spacing.lg, marginBottom: spacing.sm }]}>Flat Details</Text>
          <Input label="Number of Rooms in Flat" value={flatRooms} onChangeText={setFlatRooms} keyboardType="numeric" />
          <Input label="Rent per month" value={rentPrice} onChangeText={setRentPrice} keyboardType="numeric" placeholder="e.g. 20000" />
          <Input label="Max Number of People" value={maxPeople} onChangeText={setMaxPeople} keyboardType="numeric" />

          <Text style={[typo.h2, { color: colors.text, marginTop: spacing.md, marginBottom: spacing.sm }]}>Tenant Preferences</Text>
          <OptionGroup label="Household Preference" options={householdOptions} value={householdPref} onChange={setHouseholdPref} />
          <OptionGroup label="Marital Status Preference" options={maritalOptions} value={maritalPref} onChange={setMaritalPref} />
        </>
      )}

      <Button
        title={editingProperty ? 'Update Property' : 'Create Property'}
        icon="checkmark"
        onPress={handleSubmit}
        loading={loading}
        fullWidth
        style={{ marginTop: spacing.xl }}
      />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  photoRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  photoBox: { width: 90, height: 90 },
  removePhoto: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPhoto: { width: 90, height: 90, borderWidth: 1, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
});
