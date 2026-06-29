import React, { useState, useEffect } from 'react';
import { ActivityIndicator, FlatList, Text, View } from 'react-native';
import { requestService } from '../services/api';
import { RentalRequest } from '../types';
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

export const OwnerRequestsScreen: React.FC<Props> = ({ navigation }) => {
  const { colors, type: typo, spacing } = useTheme();
  const toast = useToast();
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
      toast.error('Failed to load requests');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (id: string, status: string) => {
    try {
      await requestService.updateStatus(id, status as any);
      toast.success(`Request ${status}`);
      loadRequests();
    } catch (error: any) {
      toast.error('Failed to update request');
    }
  };

  const renderRequest = ({ item }: { item: any }) => (
    <Card>
      <Thumbnail uri={item.pic_urls?.[0]} height={150} style={{ marginBottom: spacing.md }} />
      <Text style={[typo.title, { color: colors.text }]}>
        {item.location?.area}, {item.location?.city}
      </Text>
      <Text style={[typo.bodySm, { color: colors.textMuted, marginTop: 2 }]}>Tenant: {item.tenant_name}</Text>
      <Text style={[typo.caption, { color: colors.textSubtle, marginTop: 2 }]}>{item.tenant_email}</Text>

      <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm, alignItems: 'center' }}>
        <Badge label={String(item.status).replace('_', ' ')} variant={statusVariant(item.status)} />
        {item.payment_completed && <Badge label="PAID" variant="success" />}
      </View>

      <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
        {item.status === 'pending' && (
          <>
            <Button title="Approve" icon="checkmark" variant="success" size="sm" onPress={() => handleUpdateStatus(item.id, 'approved')} />
            <Button title="Reject" icon="close" variant="danger" size="sm" onPress={() => handleUpdateStatus(item.id, 'rejected')} />
          </>
        )}
        {item.status === 'approved' && (
          <Button title="Schedule Meeting" icon="calendar" size="sm" onPress={() => navigation.navigate('ScheduleMeeting', { request: item })} />
        )}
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
      <Text style={[typo.h1, { color: colors.text, marginBottom: spacing.lg }]}>Rental Requests</Text>
      <FlatList
        data={requests}
        keyExtractor={(item) => item.id}
        renderItem={renderRequest}
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1, paddingBottom: 24 }}
        ListEmptyComponent={<EmptyState icon="file-tray-outline" title="No requests yet" subtitle="Requests from tenants will appear here." />}
      />
    </ScreenContainer>
  );
};
