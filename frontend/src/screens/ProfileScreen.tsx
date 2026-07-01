import React, { useState, useEffect } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { authService } from '../services/api';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import { useTheme, ThemeMode } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { ScreenContainer, Input, OptionGroup, Button, Badge, DropdownPicker } from '../components';
import { CITIES, AREAS, DISTRICTS } from '../constants/locations';

const cityOptions = CITIES.map((c) => ({ label: c, value: c }));
const areaOptions = AREAS.map((a) => ({ label: a, value: a }));
const districtOptions = DISTRICTS.map((d) => ({ label: d, value: d }));

type Props = {
  navigation: NativeStackNavigationProp<any>;
};

const defaultPreferences = {
  gender: 'any',
  household_type: 'any',
  marital_status: 'any',
  preference: 'room',
  roommates: 0,
  budget: 0,
  male_adults: 0,
  female_adults: 0,
  children: 0,
  preferred_district: '',
  preferred_city: '',
  preferred_area: '',
};

export const ProfileScreen: React.FC<Props> = ({ navigation }) => {
  const { signOut, user: authUser } = useAuth();
  const { colors, type: typo, spacing, mode, setMode } = useTheme();
  const toast = useToast();
  const [user, setUser] = useState<any>(authUser);
  const [preferences, setPreferences] = useState({ ...defaultPreferences });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authUser) setUser(authUser);
  }, [authUser]);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const userData = await authService.getProfile();
      if (userData?.user) setUser(userData.user);
      const prefData = await authService.getPreferences();
      const p = prefData.preferences;
      if (p && Object.keys(p).length > 0) {
        setPreferences({
          gender: p.gender ?? 'any',
          household_type: p.household_type ?? 'any',
          marital_status: p.marital_status ?? 'any',
          preference: p.preference && p.preference !== 'any' ? p.preference : 'room',
          roommates: Number(p.roommates) || 0,
          budget: Number(p.budget) || 0,
          male_adults: Number(p.male_adults) || 0,
          female_adults: Number(p.female_adults) || 0,
          children: Number(p.children) || 0,
          preferred_district: p.preferred_district ?? '',
          preferred_city: p.preferred_city ?? '',
          preferred_area: p.preferred_area ?? '',
        });
      }
    } catch (error: any) {
      const detail =
        error?.response?.data?.error ||
        error?.message ||
        "Can't reach backend. Showing cached profile — check API_URL matches your dev machine's LAN IP.";
      toast.error(`Couldn't refresh profile — ${detail}`);
    } finally {
      setLoading(false);
    }
  };

  const update = (patch: Partial<typeof preferences>) => setPreferences((prev) => ({ ...prev, ...patch }));

  const numberField = (label: string, value: number, onChange: (n: number) => void) => (
    <Input label={label} value={String(value)} onChangeText={(v) => onChange(parseInt(v) || 0)} keyboardType="numeric" />
  );

  const handleSavePreferences = async () => {
    try {
      const isOwner = user?.role === 'owner';
      const payload = isOwner
        ? { gender: preferences.gender, household_type: preferences.household_type, marital_status: preferences.marital_status }
        : {
            gender: preferences.gender,
            household_type: preferences.household_type,
            marital_status: preferences.marital_status,
            preference: preferences.preference,
            budget: preferences.budget,
            roommates: preferences.preference === 'room' ? preferences.roommates : 0,
            male_adults: preferences.preference === 'flat' ? preferences.male_adults : 0,
            female_adults: preferences.preference === 'flat' ? preferences.female_adults : 0,
            children: preferences.preference === 'flat' ? preferences.children : 0,
            preferred_district: preferences.preferred_district,
            preferred_city: preferences.preferred_city,
            preferred_area: preferences.preferred_area,
          };
      await authService.updatePreferences(payload);
      toast.success('Preferences saved');
    } catch (error: any) {
      toast.error('Failed to save preferences');
    }
  };

  if (loading) {
    return (
      <ScreenContainer center>
        <ActivityIndicator size="large" color={colors.primary} />
      </ScreenContainer>
    );
  }

  const isOwner = user?.role === 'owner';

  const renderTenant = () => (
    <>
      <OptionGroup label="Your Gender" value={preferences.gender} onChange={(v) => update({ gender: v })} options={[{ value: 'male', label: 'Male' }, { value: 'female', label: 'Female' }]} />
      <OptionGroup label="Living As" value={preferences.household_type} onChange={(v) => update({ household_type: v })} options={[{ value: 'individual', label: 'Individual' }, { value: 'family', label: 'Family' }]} />
      <OptionGroup label="Marital Status" value={preferences.marital_status} onChange={(v) => update({ marital_status: v })} options={[{ value: 'bachelor', label: 'Bachelor' }, { value: 'married', label: 'Married' }]} />
      <OptionGroup label="Property Type Wanted" value={preferences.preference} onChange={(v) => update({ preference: v })} options={[{ value: 'room', label: 'Room' }, { value: 'flat', label: 'Flat' }]} />

      <View style={{ marginTop: spacing.sm }}>
        {preferences.preference === 'room' && numberField('Number of Roommates', preferences.roommates, (n) => update({ roommates: n }))}
        {preferences.preference === 'flat' && (
          <>
            {numberField('Male Adults', preferences.male_adults, (n) => update({ male_adults: n }))}
            {numberField('Female Adults', preferences.female_adults, (n) => update({ female_adults: n }))}
            {numberField('Children', preferences.children, (n) => update({ children: n }))}
          </>
        )}
        <Input label="Budget" value={String(preferences.budget)} onChangeText={(v) => update({ budget: parseFloat(v) || 0 })} keyboardType="numeric" />
      </View>

      <Text style={[typo.h2, { color: colors.text, marginTop: spacing.lg, marginBottom: spacing.sm }]}>Preferred Location</Text>
      <DropdownPicker placeholder="District" value={preferences.preferred_district} options={districtOptions} onChange={(v) => update({ preferred_district: v })} />
      <DropdownPicker placeholder="City" value={preferences.preferred_city} options={cityOptions} onChange={(v) => update({ preferred_city: v })} />
      <DropdownPicker placeholder="Area" value={preferences.preferred_area} options={areaOptions} onChange={(v) => update({ preferred_area: v })} />
    </>
  );

  const renderOwner = () => (
    <>
      <OptionGroup label="Gender Preference" value={preferences.gender} onChange={(v) => update({ gender: v })} options={[{ value: 'male', label: 'Male only' }, { value: 'female', label: 'Female only' }, { value: 'any', label: 'Any' }]} />
      <OptionGroup label="Household Preference" value={preferences.household_type} onChange={(v) => update({ household_type: v })} options={[{ value: 'individual', label: 'Individuals' }, { value: 'family', label: 'Family' }, { value: 'any', label: 'Any' }]} />
      <OptionGroup label="Marital Status Preference" value={preferences.marital_status} onChange={(v) => update({ marital_status: v })} options={[{ value: 'bachelor', label: 'Bachelor' }, { value: 'married', label: 'Married' }, { value: 'any', label: 'Any' }]} />
    </>
  );

  return (
    <ScreenContainer scroll>
      <View style={{ alignItems: 'center', marginBottom: spacing.xl }}>
        <Text style={[typo.h1, { color: colors.text }]}>{user?.name}</Text>
        <Text style={[typo.body, { color: colors.textMuted, marginTop: 2, marginBottom: spacing.sm }]}>{user?.email}</Text>
        <Badge label={String(user?.role || '').toUpperCase()} />
      </View>

      <Text style={[typo.h2, { color: colors.text, marginBottom: spacing.sm }]}>Appearance</Text>
      <OptionGroup
        value={mode}
        onChange={(v) => setMode(v as ThemeMode)}
        options={[{ value: 'system', label: 'System' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]}
      />

      <Text style={[typo.h2, { color: colors.text, marginTop: spacing.xl, marginBottom: spacing.sm }]}>
        {isOwner ? 'Tenant Preferences' : 'My Preferences'}
      </Text>
      {isOwner ? renderOwner() : renderTenant()}

      <Button title="Save Preferences" icon="save" onPress={handleSavePreferences} fullWidth style={{ marginTop: spacing.xl }} />
      <Button title="Logout" icon="log-out-outline" variant="danger" onPress={signOut} fullWidth style={{ marginTop: spacing.sm }} />
    </ScreenContainer>
  );
};
