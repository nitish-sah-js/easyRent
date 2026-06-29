import React from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  PressableStateCallbackType,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

type Variant = 'primary' | 'outline' | 'success' | 'danger' | 'ghost';

type Props = {
  title: string;
  onPress: () => void;
  variant?: Variant;
  size?: 'md' | 'sm';
  loading?: boolean;
  disabled?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  fullWidth?: boolean;
  style?: ViewStyle;
};

export const Button: React.FC<Props> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon,
  fullWidth = false,
  style,
}) => {
  const { colors, radius } = useTheme();
  const map: Record<Variant, { bg: string; fg: string; border: string }> = {
    primary: { bg: colors.primary, fg: colors.onPrimary, border: colors.primary },
    success: { bg: colors.success, fg: colors.onAccent, border: colors.success },
    danger: { bg: colors.danger, fg: colors.onAccent, border: colors.danger },
    outline: { bg: 'transparent', fg: colors.primary, border: colors.border },
    ghost: { bg: 'transparent', fg: colors.primary, border: 'transparent' },
  };
  const m = map[variant];
  const sm = size === 'sm';

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      style={(state: PressableStateCallbackType & { hovered?: boolean }) => [
        styles.base,
        {
          backgroundColor: m.bg,
          borderColor: m.border,
          borderRadius: radius.md,
          paddingVertical: sm ? 8 : 14,
          paddingHorizontal: sm ? 12 : 18,
        },
        fullWidth && styles.fullWidth,
        (disabled || loading) && { opacity: 0.5 },
        state.hovered && { opacity: 0.92 },
        state.pressed && { opacity: 0.8 },
        Platform.OS === 'web' && ({ cursor: 'pointer' } as ViewStyle),
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={m.fg} />
      ) : (
        <View style={styles.row}>
          {icon && <Ionicons name={icon} size={sm ? 16 : 18} color={m.fg} />}
          <Text style={[styles.text, { color: m.fg, fontSize: sm ? 14 : 16 }]}>{title}</Text>
        </View>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: { borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  fullWidth: { alignSelf: 'stretch' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  text: { fontWeight: '600' },
});
