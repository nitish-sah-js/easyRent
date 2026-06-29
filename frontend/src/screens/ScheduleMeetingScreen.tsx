import React, { useState } from 'react';
import { Text } from 'react-native';
import { requestService } from '../services/api';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { ScreenContainer, Input, Button } from '../components';

type Props = NativeStackScreenProps<RootStackParamList, 'ScheduleMeeting'>;

export const ScheduleMeetingScreen: React.FC<Props> = ({ navigation, route }) => {
  const { request } = route.params;
  const { colors, type: typo, spacing } = useTheme();
  const toast = useToast();
  const [meetingTime, setMeetingTime] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSchedule = async () => {
    if (!meetingTime) {
      toast.error('Please enter a meeting time');
      return;
    }
    setLoading(true);
    try {
      await requestService.updateStatus(request.id, 'meeting_scheduled', meetingTime);
      toast.success('Meeting scheduled!');
      navigation.goBack();
    } catch (error: any) {
      toast.error('Failed to schedule meeting');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer scroll>
      <Text style={[typo.h1, { color: colors.text }]}>Schedule Meeting</Text>
      <Text style={[typo.body, { color: colors.textMuted, marginBottom: spacing.lg }]}>with {request.tenant_name}</Text>

      <Input
        label="Meeting Date & Time"
        placeholder="e.g., 2024-12-20 10:00"
        value={meetingTime}
        onChangeText={setMeetingTime}
        returnKeyType="go"
        onSubmitEditing={handleSchedule}
      />

      <Button title="Confirm Meeting" icon="calendar" onPress={handleSchedule} loading={loading} fullWidth style={{ marginTop: spacing.md }} />
    </ScreenContainer>
  );
};
