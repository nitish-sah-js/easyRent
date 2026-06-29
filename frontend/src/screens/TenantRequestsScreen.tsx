import React, { useState, useEffect } from 'react';
import { ActivityIndicator, Alert, FlatList, Text } from 'react-native';
import { requestService } from '../services/api';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { ScreenContainer, Button, Card, Thumbnail, Badge, EmptyState } from '../components';

type Props = {
  navigation: NativeStackNavigationProp<any>;
};

type BadgeVariant = 'primary' | 'success' | 'danger' | 'warning' | 'neutral';
const statusVariant = (s: string): BadgeVariant =>
  s === 'approved' ? 'success' : s === 'rejected' ? 'danger' : s === 'meeting_scheduled' ? 'primary' : 'warning';

export const TenantRequestsScreen: React.FC<Props> = ({ navigation }) => {
  const { colors, type: typo, spacing } = useTheme();
  const toast = useToast();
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
      toast.error('Failed to load requests');
    } finally {
      setLoading(false);
    }
  };

  const handlePayment = (id: string) => {
    Alert.alert('Mock payment', 'Simulate paying to reveal the landmark?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Pay Now',
        onPress: async () => {
          try {
            await requestService.completePayment(id);
            toast.success('Payment completed! Landmark revealed.');
            loadRequests();
          } catch (error: any) {
            toast.error('Payment failed');
          }
        },
      },
    ]);
  };

  const renderRequest = ({ item }: { item: any }) => (
    <Card>
      <Thumbnail uri={item.pic_urls?.[0]} height={150} style={{ marginBottom: spacing.md }} />
      <Text style={[typo.title, { color: colors.text }]}>
        {item.location?.area}, {item.location?.city}
      </Text>
      <Text style={[typo.caption, { color: colors.textMuted, marginTop: 2 }]}>{item.type?.toUpperCase()}</Text>

      <Badge label={String(item.status).replace('_', ' ')} variant={statusVariant(item.status)} style={{ marginTop: spacing.sm }} />

      {item.meeting_time && (
        <Text style={[typo.bodySm, { color: colors.primary, marginTop: spacing.sm }]}>Meeting: {item.meeting_time}</Text>
      )}

      {item.status === 'approved' && !item.payment_completed && (
        <Button title="Pay to Reveal Landmark" icon="card" variant="success" onPress={() => handlePayment(item.id)} style={{ marginTop: spacing.md }} />
      )}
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
      <Text style={[typo.h1, { color: colors.text, marginBottom: spacing.lg }]}>My Requests</Text>
      <FlatList
        data={requests}
        keyExtractor={(item) => item.id}
        renderItem={renderRequest}
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1, paddingBottom: 24 }}
        ListEmptyComponent={<EmptyState icon="file-tray-outline" title="No requests yet" subtitle="Request a property from the Search tab." />}
      />
    </ScreenContainer>
  );
};
