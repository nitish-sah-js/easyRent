import React, { useRef, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { authService } from '../services/api';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { ScreenContainer, Input, Button, OptionGroup } from '../components';

type Props = {
  navigation: NativeStackNavigationProp<any>;
};

export const RegisterScreen: React.FC<Props> = ({ navigation }) => {
  const { colors, type: typo, spacing, radius } = useTheme();
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'owner' | 'tenant'>('tenant');
  const [loading, setLoading] = useState(false);
  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);

  const handleRegister = async () => {
    if (!email || !name || !password) {
      toast.error('Please fill in all fields');
      return;
    }
    setLoading(true);
    try {
      await authService.register(email, name, password, role);
      toast.success('Registration successful! Please log in.');
      navigation.navigate('Login');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Registration failed');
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
          <Ionicons name="person-add" size={30} color={colors.onPrimary} />
        </View>
        <Text style={[typo.display, { color: colors.text, marginTop: spacing.md }]}>Create Account</Text>
      </View>

      <Input
        placeholder="Full Name"
        value={name}
        onChangeText={setName}
        returnKeyType="next"
        blurOnSubmit={false}
        onSubmitEditing={() => emailRef.current?.focus()}
      />
      <Input
        ref={emailRef}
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
        onSubmitEditing={handleRegister}
      />

      <OptionGroup
        label="I want to"
        options={[
          { value: 'tenant', label: 'Find a Room' },
          { value: 'owner', label: 'List Property' },
        ]}
        value={role}
        onChange={(v) => setRole(v as 'owner' | 'tenant')}
      />

      <Button title="Register" onPress={handleRegister} loading={loading} fullWidth style={{ marginTop: spacing.md }} />
      <Button title="Already have an account? Login" variant="ghost" onPress={() => navigation.navigate('Login')} style={{ marginTop: spacing.xs }} />
      <View style={{ flex: 1 }} />
    </ScreenContainer>
  );
};
