import React from 'react';
import { Platform, Pressable, PressableStateCallbackType, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';

export type Option = { value: string; label: string };

type Props = {
  label?: string;
  options: Option[];
  value: string;
  onChange: (value: string) => void;
};

export const OptionGroup: React.FC<Props> = ({ label, options, value, onChange }) => {
  const { colors, radius, spacing } = useTheme();

  return (
    <View style={{ marginBottom: spacing.sm }}>
      {label ? <Text style={[styles.label, { color: colors.textMuted }]}>{label}</Text> : null}
      <View style={styles.row}>
        {options.map((opt) => {
          const active = value === opt.value;
          return (
            <Pressable
              key={opt.value}
              onPress={() => onChange(opt.value)}
              style={(state: PressableStateCallbackType & { hovered?: boolean }) => [
                styles.option,
                {
                  borderRadius: radius.md,
                  borderColor: active ? colors.primary : colors.border,
                  backgroundColor: active ? colors.primary : colors.surface,
                },
                state.hovered && !active && { borderColor: colors.primary },
                Platform.OS === 'web' && ({ cursor: 'pointer' } as object),
              ]}
            >
              <Text style={[styles.text, { color: active ? colors.onPrimary : colors.text }]}>{opt.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  label: { fontSize: 14, fontWeight: '600', marginTop: 12, marginBottom: 8 },
  row: { flexDirection: 'row', gap: 8 },
  option: { flex: 1, paddingVertical: 11, paddingHorizontal: 8, borderWidth: 1, alignItems: 'center' },
  text: { fontWeight: '500', textAlign: 'center' },
});
