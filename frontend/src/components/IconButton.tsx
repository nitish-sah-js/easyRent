import React from 'react';
import { Platform, Pressable, PressableStateCallbackType, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

type Props = {
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  color?: string;
  size?: number;
  style?: ViewStyle;
  accessibilityLabel?: string;
};

export const IconButton: React.FC<Props> = ({ icon, onPress, color, size = 20, style, accessibilityLabel }) => {
  const { colors, radius } = useTheme();
  const tint = color ?? colors.textMuted;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={8}
      style={(state: PressableStateCallbackType & { hovered?: boolean }) => [
        {
          width: size + 16,
          height: size + 16,
          borderRadius: radius.pill,
          alignItems: 'center',
          justifyContent: 'center',
        },
        state.hovered && { backgroundColor: colors.surfaceAlt },
        state.pressed && { opacity: 0.6 },
        Platform.OS === 'web' && ({ cursor: 'pointer' } as ViewStyle),
        style,
      ]}
    >
      <Ionicons name={icon} size={size} color={tint} />
    </Pressable>
  );
};
