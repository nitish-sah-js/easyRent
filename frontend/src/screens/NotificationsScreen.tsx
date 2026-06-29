import React, { useState, useEffect } from 'react';
import { ActivityIndicator, FlatList, Text, View } from 'react-native';
import { notificationService } from '../services/api';
import { Notification } from '../types';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { ScreenContainer, Button, Card, EmptyState } from '../components';

type Props = {
  navigation: NativeStackNavigationProp<any>;
};

export const NotificationsScreen: React.FC<Props> = ({ navigation }) => {
  const { colors, type: typo, spacing } = useTheme();
  const toast = useToast();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadNotifications();
  }, []);

  const loadNotifications = async () => {
    try {
      const data = await notificationService.getAll();
      setNotifications(data.notifications || []);
    } catch (error: any) {
      toast.error('Failed to load notifications');
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (id: string) => {
    try {
      await notificationService.markAsRead(id);
      loadNotifications();
    } catch (error: any) {
      toast.error('Failed to mark as read');
    }
  };

  const handleMarkAll = async () => {
    try {
      await notificationService.markAllAsRead();
      loadNotifications();
    } catch (error: any) {
      toast.error('Failed to update notifications');
    }
  };

  const renderNotification = ({ item }: { item: Notification }) => (
    <Card
      onPress={() => !item.is_read && handleMarkAsRead(item.id)}
      style={!item.is_read ? { borderLeftWidth: 4, borderLeftColor: colors.primary } : undefined}
    >
      <Text style={[typo.title, { color: colors.text }]}>{item.title}</Text>
      <Text style={[typo.bodySm, { color: colors.textMuted, marginTop: 4 }]}>{item.message}</Text>
      <Text style={[typo.caption, { color: colors.textSubtle, marginTop: 8 }]}>
        {new Date(item.created_at).toLocaleString()}
      </Text>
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
        <Text style={[typo.h1, { color: colors.text }]}>Notifications</Text>
        <Button title="Mark all read" icon="checkmark-done" variant="ghost" size="sm" onPress={handleMarkAll} />
      </View>

      <FlatList
        data={notifications}
        keyExtractor={(item) => item.id}
        renderItem={renderNotification}
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1, paddingBottom: 24 }}
        ListEmptyComponent={<EmptyState icon="notifications-outline" title="No notifications" subtitle="You're all caught up." />}
      />
    </ScreenContainer>
  );
};
