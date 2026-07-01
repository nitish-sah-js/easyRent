import React, { useState, useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  findNodeHandle,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  UIManager,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { locationService, propertyService } from '../services/api';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useRoute } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import {
  ScreenContainer,
  Input,
  OptionGroup,
  Button,
  Thumbnail,
  PropertyLocationPicker,
  PropertyCoordinates,
  ReverseGeocodedAddress,
  NominatimSearchBar,
  NominatimPlace,
} from '../components';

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

const getInitialCoordinates = (property: any): PropertyCoordinates | null => {
  const latitude = Number(property?.latitude);
  const longitude = Number(property?.longitude);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  return { latitude, longitude };
};

export const AddPropertyScreen: React.FC<Props> = ({ navigation }) => {
  const route = useRoute() as { params?: { property?: any } };
  const editingProperty = route.params?.property;
  const { colors, type: typo, spacing, radius } = useTheme();
  const toast = useToast();

  const [title, setTitle] = useState(editingProperty?.title ?? '');
  const [propertyDescription, setPropertyDescription] = useState(
    typeof editingProperty?.description === 'string' ? editingProperty.description : ''
  );
  const [type, setType] = useState<'room' | 'flat'>(editingProperty?.type ?? 'room');
  const [address, setAddress] = useState(editingProperty?.address ?? editingProperty?.location?.landmark ?? '');
  const [area, setArea] = useState(editingProperty?.area ?? editingProperty?.location?.area ?? '');
  const [city, setCity] = useState(editingProperty?.city ?? editingProperty?.location?.city ?? '');
  const [district, setDistrict] = useState(editingProperty?.district ?? editingProperty?.location?.district ?? '');
  const [coordinates, setCoordinates] = useState<PropertyCoordinates | null>(getInitialCoordinates(editingProperty));
  const [photos, setPhotos] = useState<{ key: string; url: string }[]>(
    (editingProperty?.pics ?? []).map((key: string, i: number) => ({ key, url: editingProperty?.pic_urls?.[i] ?? key }))
  );
  const [uploadingPhotos, setUploadingPhotos] = useState(false);

  const [rentPrice, setRentPrice] = useState(editingProperty?.rent ? String(editingProperty.rent) : '');
  const [genderPref, setGenderPref] = useState('any');
  const [householdPref, setHouseholdPref] = useState('any');
  const [maritalPref, setMaritalPref] = useState('any');
  const [numberOfRooms, setNumberOfRooms] = useState(String(editingProperty?.no_of_rooms ?? 1));
  const [maxRoommates, setMaxRoommates] = useState('1');
  const [maxPeople, setMaxPeople] = useState('1');
  const [flatRooms, setFlatRooms] = useState('1');
  const [existingDetail, setExistingDetail] = useState<{ id: string; kind: 'room' | 'flat' } | null>(null);
  const [loading, setLoading] = useState(false);
  const [placeQuery, setPlaceQuery] = useState('');
  const [refillingAddress, setRefillingAddress] = useState(false);
  const [suppressReverseKey, setSuppressReverseKey] = useState(0);
  const [forwardGeocoding, setForwardGeocoding] = useState(false);
  const [pickResults, setPickResults] = useState<NominatimPlace[]>([]);
  const autoFilledOnce = useRef(false);
  const userEditedAddressRef = useRef(false);
  const lastForwardQueryRef = useRef<string | null>(null);
  const forwardAbortRef = useRef<AbortController | null>(null);

  const wrapFieldSetter =
    (setter: (value: string) => void) =>
    (value: string) => {
      userEditedAddressRef.current = true;
      setter(value);
    };
  const onChangeAddress = wrapFieldSetter(setAddress);
  const onChangeArea = wrapFieldSetter(setArea);
  const onChangeCity = wrapFieldSetter(setCity);
  const onChangeDistrict = wrapFieldSetter(setDistrict);

  const scrollRef = useRef<ScrollView>(null);
  const titleRef = useRef<TextInput>(null);
  const descriptionRef = useRef<TextInput>(null);
  const streetRef = useRef<TextInput>(null);
  const areaRef = useRef<TextInput>(null);
  const cityRef = useRef<TextInput>(null);
  const districtRef = useRef<TextInput>(null);

  const scrollFieldIntoView = (inputRef: React.RefObject<TextInput | null>) => {
    const input = inputRef.current;
    if (!input) return;
    setTimeout(() => {
      if (Platform.OS === 'web') {
        (input as any)?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
        return;
      }
      const scrollNode = scrollRef.current;
      if (!scrollNode) return;
      const inputHandle = findNodeHandle(input);
      const scrollHandle = findNodeHandle(scrollNode);
      if (inputHandle == null || scrollHandle == null) return;
      try {
        UIManager.measureLayout(
          inputHandle,
          scrollHandle,
          () => {},
          (_x, y) => {
            scrollRef.current?.scrollTo({ y: Math.max(0, y - 140), animated: true });
          }
        );
      } catch {
        // refs not ready — ignore
      }
    }, 150);
  };

  useEffect(() => {
    if (!editingProperty) return;
    loadDetails(editingProperty.id);
  }, []);

  const loadDetails = async (propertyId: string) => {
    try {
      const data = await propertyService.getById(propertyId);
      const property = data.property;
      if (typeof property?.description === 'string') setPropertyDescription(property.description);
      if (property?.title) setTitle(property.title);
      if (property?.address) setAddress(property.address);
      if (property?.area) setArea(property.area);
      if (property?.city) setCity(property.city);
      if (property?.district) setDistrict(property.district);
      const nextCoordinates = getInitialCoordinates(property);
      if (nextCoordinates) setCoordinates(nextCoordinates);

      const details = property?.details ?? (Array.isArray(property?.description) ? property.description : []);
      const detail = details?.[0];
      if (!detail) return;
      setRentPrice(String(property?.rent ?? detail.rent_price ?? ''));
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

const handleAddressAutoFill = (nextAddress: ReverseGeocodedAddress) => {
    if (autoFilledOnce.current) return;
    autoFilledOnce.current = true;
    setAddress((prev: string) => prev || nextAddress.street || '');
    setArea((prev: string) => prev || nextAddress.area || '');
    setCity((prev: string) => prev || nextAddress.city || '');
    setDistrict((prev: string) => prev || nextAddress.district || '');
  };

  const refetchAddressFromMap = async () => {
    if (!coordinates) {
      toast.error('Pick a location on the map first.');
      return;
    }
    try {
      const payload = await locationService.reverse(coordinates.latitude, coordinates.longitude);
      autoFilledOnce.current = true;
      if (payload.address?.street) setAddress(payload.address.street);
      if (payload.address?.area) setArea(payload.address.area);
      if (payload.address?.city) setCity(payload.address.city);
      if (payload.address?.district) setDistrict(payload.address.district);
      toast.success('Address filled from map location.');
    } catch (error: any) {
      toast.error(error?.response?.data?.error || 'Could not fetch address for this point.');
    }
  };

  const handleLocateOnMap = async () => {
    forwardAbortRef.current?.abort();
    const controller = new AbortController();
    forwardAbortRef.current = controller;
    setForwardGeocoding(true);

    const runSearch = async (q: string): Promise<NominatimPlace[]> => {
      const data: any = await locationService.search(q, 5);
      return (data?.results ?? []) as NominatimPlace[];
    };

    try {
      const combined = [address.trim(), area.trim(), city.trim(), district.trim()]
        .filter(Boolean)
        .join(', ')
        .trim();

      let results: NominatimPlace[] =
        combined.length >= 3 ? await runSearch(combined) : [];
      if (controller.signal.aborted) return;

      if (results.length === 0 && city.trim().length >= 2) {
        results = await runSearch(city.trim());
        if (controller.signal.aborted) return;
      }

      if (results.length === 0) {
        toast.info('No matching location found — check the address fields or drop a pin.');
        setPickResults([]);
        return;
      }

      if (results.length === 1) {
        const only = results[0];
        const lat = Number(only.latitude);
        const lng = Number(only.longitude);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
        placeMarker(lat, lng, city.trim());
        setPickResults([]);
        return;
      }

      setPickResults(results);
    } catch (error: any) {
      if (!controller.signal.aborted) {
        toast.error(
          error?.response?.data?.error || error?.message || 'Could not locate address on map',
        );
      }
    } finally {
      if (!controller.signal.aborted) setForwardGeocoding(false);
    }
  };

  const placeMarker = (lat: number, lng: number, queryLabel: string) => {
    lastForwardQueryRef.current = queryLabel;
    userEditedAddressRef.current = true;
    setSuppressReverseKey((k) => k + 1);
    setCoordinates({ latitude: lat, longitude: lng });
  };

  const handlePickResult = (place: NominatimPlace) => {
    const lat = Number(place.latitude);
    const lng = Number(place.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    placeMarker(lat, lng, city.trim());
    setPickResults([]);
  };

  const handleSubmit = async () => {
    if (!title.trim() || !propertyDescription.trim()) {
      toast.error('Please add a title and description');
      return;
    }
if (!coordinates) {
      toast.error('Please select the property location on the map');
      return;
    }
    if (!city.trim()) {
      toast.error('Please fill in the city for this location');
      return;
    }
    if (!rentPrice || parseFloat(rentPrice) <= 0) {
      toast.error('Please enter a valid rent amount');
      return;
    }
    setLoading(true);
    try {
      const normalizedRent = parseFloat(rentPrice) || 0;
      const propertyPayload = {
        title: title.trim(),
        description: propertyDescription.trim(),
        rent: normalizedRent,
        latitude: coordinates.latitude,
        longitude: coordinates.longitude,
        address: address.trim(),
        area: area.trim(),
        city: city.trim(),
        district: district.trim(),
        location: { landmark: address.trim(), area: area.trim(), city: city.trim(), district: district.trim() },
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
    <ScreenContainer scroll scrollRef={scrollRef}>
      <Text style={[typo.h1, { color: colors.text, marginBottom: spacing.lg }]}>
        {editingProperty ? 'Edit Property' : 'Add Property'}
      </Text>

<Input
        ref={titleRef}
        label="Title"
        value={title}
        onChangeText={setTitle}
        placeholder="e.g. Sunny room near Indiranagar metro"
        returnKeyType="next"
        onSubmitEditing={() => descriptionRef.current?.focus()}
        onFocus={() => scrollFieldIntoView(titleRef)}
      />
      <Input
        ref={descriptionRef}
        label="Description"
        value={propertyDescription}
        onChangeText={setPropertyDescription}
        placeholder="Describe the property, access, furnishing, and nearby landmarks"
        multiline
        numberOfLines={4}
        textAlignVertical="top"
        style={{ minHeight: 90 }}
        onFocus={() => scrollFieldIntoView(descriptionRef)}
      />

      <OptionGroup
        label="Property Type"
        options={[{ value: 'room', label: 'Room' }, { value: 'flat', label: 'Flat' }]}
        value={type}
        onChange={(v) => setType(v as 'room' | 'flat')}
      />

<Text style={[typo.h2, { color: colors.text, marginTop: spacing.lg, marginBottom: spacing.sm }]}>Location</Text>

      <View style={{ marginBottom: spacing.md }}>
        <NominatimSearchBar
          value={placeQuery}
          onChangeText={setPlaceQuery}
          onSelect={(place) => {
            userEditedAddressRef.current = true;
            setSuppressReverseKey((k) => k + 1);
            setCoordinates({ latitude: place.latitude, longitude: place.longitude });
            setPlaceQuery(place.shortName);
          }}
          placeholder="Search a place to center the map"
        />
      </View>

      <PropertyLocationPicker
        coordinates={coordinates}
        onCoordinatesChange={(next) => {
          userEditedAddressRef.current = true;
          setCoordinates(next);
        }}
        onAddressChange={handleAddressAutoFill}
        suppressReverseGeocodeKey={suppressReverseKey}
      />

      <View style={styles.addressHeader}>
        <Text style={[typo.title, { color: colors.text, flex: 1 }]}>Address</Text>
        <Pressable
          onPress={refetchAddressFromMap}
          disabled={refillingAddress || !coordinates}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Refill address from map location"
          style={({ pressed }) => [
            styles.refillButton,
            {
              borderColor: colors.border,
              borderRadius: radius.md,
              backgroundColor: pressed ? colors.surfaceAlt : 'transparent',
              opacity: refillingAddress || !coordinates ? 0.5 : 1,
            },
            Platform.OS === 'web' && ({ cursor: 'pointer' } as object),
          ]}
        >
          {refillingAddress ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <Ionicons name="navigate-outline" size={14} color={colors.primary} />
          )}
          <Text style={[styles.refillText, { color: colors.primary }]}>Use map location</Text>
        </Pressable>
      </View>

      <Input
        ref={streetRef}
        label="Street"
        placeholder="Street or building address"
        value={address}
        onChangeText={onChangeAddress}
        returnKeyType="next"
        onSubmitEditing={() => areaRef.current?.focus()}
        onFocus={() => scrollFieldIntoView(streetRef)}
      />
      <Input
        ref={areaRef}
        label="Area"
        placeholder="Area or locality"
        value={area}
        onChangeText={onChangeArea}
        returnKeyType="next"
        onSubmitEditing={() => cityRef.current?.focus()}
        onFocus={() => scrollFieldIntoView(areaRef)}
      />
      <Input
        ref={cityRef}
        label="City"
        placeholder="City"
        value={city}
        onChangeText={onChangeCity}
        returnKeyType="next"
        onSubmitEditing={() => districtRef.current?.focus()}
        onFocus={() => scrollFieldIntoView(cityRef)}
      />
      <Input
        ref={districtRef}
        label="State/District"
        placeholder="State or district"
        value={district}
        onChangeText={onChangeDistrict}
        returnKeyType="done"
        onSubmitEditing={() => Keyboard.dismiss()}
        onFocus={() => scrollFieldIntoView(districtRef)}
      />

      <Button
        title={forwardGeocoding ? 'Locating…' : 'Locate on map'}
        icon="locate"
        variant="outline"
        fullWidth
        loading={forwardGeocoding}
        disabled={!city.trim() || forwardGeocoding}
        onPress={handleLocateOnMap}
        style={{ marginTop: spacing.sm }}
      />

      {pickResults.length > 0 ? (
        <View style={{ marginTop: spacing.sm, gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={[typo.bodySm, { color: colors.textMuted }]}>
              Multiple matches — pick one
            </Text>
            <Pressable
              onPress={() => setPickResults([])}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Dismiss suggestions"
              style={Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : undefined}
            >
              <Ionicons name="close" size={16} color={colors.textMuted} />
            </Pressable>
          </View>
          {pickResults.map((place) => (
            <Pressable
              key={String(place.placeId)}
              onPress={() => handlePickResult(place)}
              style={({ pressed }: any) => [
                {
                  borderWidth: 1,
                  borderColor: colors.border,
                  borderRadius: radius.md,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  backgroundColor: pressed ? colors.surfaceAlt : colors.surface,
                },
                Platform.OS === 'web' && ({ cursor: 'pointer' } as object),
              ]}
            >
              <Text style={[typo.title, { color: colors.text }]} numberOfLines={1}>
                {place.shortName}
              </Text>
              <Text
                style={[typo.bodySm, { color: colors.textMuted, marginTop: 2 }]}
                numberOfLines={2}
              >
                {place.displayName}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}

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
  addressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 4,
  },
  refillButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  refillText: { fontSize: 12, fontWeight: '700' },
});
