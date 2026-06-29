import React, { forwardRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

type Props = TextInputProps & {
  label?: string;
  containerStyle?: ViewStyle;
};

export const Input = forwardRef<TextInput, Props>(({ label, containerStyle, style, secureTextEntry, ...rest }, ref) => {
  const { colors, radius, spacing } = useTheme();
  const [focused, setFocused] = useState(false);
  const isPassword = !!secureTextEntry;
  const [hidden, setHidden] = useState(true);

  return (
    <View style={[{ marginBottom: spacing.md }, containerStyle]}>
      {label ? <Text style={[styles.label, { color: colors.textMuted }]}>{label}</Text> : null}
      <View
        style={[
          styles.field,
          { backgroundColor: colors.surface, borderColor: focused ? colors.primary : colors.border, borderRadius: radius.md },
        ]}
      >
        <TextInput
          ref={ref}
          {...rest}
          placeholderTextColor={colors.textSubtle}
          secureTextEntry={isPassword ? hidden : false}
          style={[styles.input, { color: colors.text }, style]}
          onFocus={(e) => {
            setFocused(true);
            rest.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            rest.onBlur?.(e);
          }}
        />
        {isPassword && (
          <Pressable
            onPress={() => setHidden((h) => !h)}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
            hitSlop={8}
            style={[styles.eye, Platform.OS === 'web' && ({ cursor: 'pointer' } as object)]}
          >
            <Ionicons name={hidden ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.textMuted} />
          </Pressable>
        )}
      </View>
    </View>
  );
});

Input.displayName = 'Input';

const styles = StyleSheet.create({
  label: { fontSize: 14, fontWeight: '600', marginBottom: 6 },
  field: { flexDirection: 'row', alignItems: 'center', borderWidth: 1 },
  input: { flex: 1, paddingVertical: 13, paddingHorizontal: 14, fontSize: 16 },
  eye: { paddingHorizontal: 12, paddingVertical: 8 },
});
