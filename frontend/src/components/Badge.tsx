import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { useTheme } from '../context/ThemeContext';

type Variant = 'primary' | 'success' | 'danger' | 'warning' | 'neutral';

type Props = {
  label: string;
  variant?: Variant;
  style?: ViewStyle;
};

export const Badge: React.FC<Props> = ({ label, variant = 'primary', style }) => {
  const { colors, radius } = useTheme();
  const map: Record<Variant, { bg: string; fg: string }> = {
    primary: { bg: colors.primary, fg: colors.onPrimary },
    success: { bg: colors.success, fg: colors.onAccent },
    danger: { bg: colors.danger, fg: colors.onAccent },
    warning: { bg: colors.warning, fg: colors.onAccent },
    neutral: { bg: colors.surfaceAlt, fg: colors.textMuted },
  };
  const m = map[variant];

  return (
    <View style={[styles.badge, { backgroundColor: m.bg, borderRadius: radius.pill }, style]}>
      <Text style={[styles.text, { color: m.fg }]}>{label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 4 },
  text: { fontSize: 12, fontWeight: '700', letterSpacing: 0.3 },
});
