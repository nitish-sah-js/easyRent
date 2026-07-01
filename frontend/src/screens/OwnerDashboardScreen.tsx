import React, { useState, useCallback } from 'react';
import { ActivityIndicator, Alert, FlatList, Text, View } from 'react-native';
import { propertyService, API_URL } from '../services/api';
import { Property } from '../types';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { ScreenContainer, Button, Card, Thumbnail, Badge, EmptyState } from '../components';

type Props = {
  navigation: NativeStackNavigationProp<any>;
};

export const OwnerDashboardScreen: React.FC<Props> = ({ navigation }) => {
  const { colors, type: typo, spacing } = useTheme();
  const toast = useToast();
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      loadProperties();
    }, [])
  );

  const loadProperties = async () => {
    try {
      const data = await propertyService.getOwnerProperties();
      setProperties(data.properties || []);
      setLoadError(null);
    } catch (error: any) {
      const detail = `${API_URL} — ${
        error?.response?.data?.error || error?.message || 'Cannot reach backend.'
      }`;
      setLoadError(detail);
      toast.error(`Couldn't load properties — ${detail}`);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (id: string) => {
    Alert.alert('Delete property', 'Are you sure you want to delete this property?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await propertyService.delete(id);
            toast.success('Property deleted');
            loadProperties();
          } catch (error: any) {
            toast.error('Failed to delete property');
          }
        },
      },
    ]);
  };

  const renderProperty = ({ item }: { item: Property }) => (
    <Card>
      <Thumbnail uri={item.pic_urls?.[0]} height={150} style={{ marginBottom: spacing.md }} />
      <Badge label={item.type.toUpperCase()} />
      <Text style={[typo.title, { color: colors.text, marginTop: 8 }]}>
        {item.title || `${item.location.area}, ${item.location.city}`}
      </Text>
      <Text style={[typo.bodySm, { color: colors.textMuted, marginTop: 2, marginBottom: spacing.md }]}>
        {item.address || item.location.landmark}
      </Text>
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <Button title="Edit" icon="create-outline" variant="outline" size="sm" onPress={() => navigation.navigate('EditProperty', { property: item })} />
        <Button title="Delete" icon="trash-outline" variant="danger" size="sm" onPress={() => handleDelete(item.id)} />
      </View>
    </Card>
  );

  if (loading) {
    return (
      <ScreenContainer center>
        <ActivityIndicator size="large" color={colors.primary} />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg }}>
        <Text style={[typo.h1, { color: colors.text }]}>My Properties</Text>
        <Button title="Add" icon="add" size="sm" onPress={() => navigation.navigate('AddProperty')} />
      </View>

      <FlatList
        data={properties}
        keyExtractor={(item) => item.id}
        renderItem={renderProperty}
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1, paddingBottom: 24 }}
        refreshing={loading}
        onRefresh={loadProperties}
        ListEmptyComponent={
          loadError ? (
            <EmptyState
              icon="cloud-offline-outline"
              title="Couldn’t load your properties"
              subtitle={loadError}
              actionLabel="Retry"
              onAction={loadProperties}
            />
          ) : (
            <EmptyState icon="home-outline" title="No properties yet" subtitle="Tap Add to list your first property." />
          )
        }
      />
    </ScreenContainer>
  );
};
