import React from 'react';
import { Platform, Pressable, PressableStateCallbackType, View, ViewStyle } from 'react-native';
import { useTheme } from '../context/ThemeContext';

type Props = {
  children: React.ReactNode;
  onPress?: () => void;
  padded?: boolean;
  style?: ViewStyle;
};

export const Card: React.FC<Props> = ({ children, onPress, padded = true, style }) => {
  const { colors, radius, spacing, shadow } = useTheme();
  const base: ViewStyle = {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: padded ? spacing.lg : 0,
    marginBottom: spacing.md,
    ...shadow.sm,
  };

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={(state: PressableStateCallbackType & { hovered?: boolean }) => [
          base,
          state.hovered && shadow.md,
          state.pressed && { opacity: 0.92 },
          Platform.OS === 'web' && ({ cursor: 'pointer' } as ViewStyle),
          style,
        ]}
      >
        {children}
      </Pressable>
    );
  }

  return <View style={[base, style]}>{children}</View>;
};
