import React, { useRef, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { authService } from '../services/api';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { ScreenContainer, Input, Button } from '../components';

type Props = {
  navigation: NativeStackNavigationProp<any>;
};

export const LoginScreen: React.FC<Props> = ({ navigation }) => {
  const { signIn } = useAuth();
  const { colors, type: typo, spacing, radius } = useTheme();
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const passwordRef = useRef<TextInput>(null);

  const handleLogin = async () => {
    if (!email || !password) {
      toast.error('Please fill in all fields');
      return;
    }
    setLoading(true);
    try {
      const data = await authService.login(email, password);
      await signIn(data.token, data.user);
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer scroll maxWidth={480}>
      <View style={{ flex: 1 }} />
      <View style={{ alignItems: 'center', marginBottom: spacing.xl }}>
        <View
          style={{
            width: 64,
            height: 64,
            borderRadius: radius.lg,
            backgroundColor: colors.primary,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name="home" size={32} color={colors.onPrimary} />
        </View>
        <Text style={[typo.display, { color: colors.text, marginTop: spacing.md }]}>EasyRent</Text>
        <Text style={[typo.body, { color: colors.textMuted }]}>Property Rental Platform</Text>
      </View>

      <Input
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        returnKeyType="next"
        blurOnSubmit={false}
        onSubmitEditing={() => passwordRef.current?.focus()}
      />
      <Input
        ref={passwordRef}
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        returnKeyType="go"
        onSubmitEditing={handleLogin}
      />

      <Button title="Login" onPress={handleLogin} loading={loading} fullWidth style={{ marginTop: spacing.sm }} />
      <Button title="Don't have an account? Register" variant="ghost" onPress={() => navigation.navigate('Register')} style={{ marginTop: spacing.xs }} />
      <View style={{ flex: 1 }} />
    </ScreenContainer>
  );
};
