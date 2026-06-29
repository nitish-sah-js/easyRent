import React, { useState } from 'react';
import { FlatList, Modal, Platform, Pressable, PressableStateCallbackType, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

export type DropdownOption = { label: string; value: string };

type Props = {
  label?: string;
  placeholder?: string;
  value: string;
  options: DropdownOption[];
  onChange: (value: string) => void;
};

export const DropdownPicker: React.FC<Props> = ({ label, placeholder, value, options, onChange }) => {
  const { colors, radius, spacing, shadow } = useTheme();
  const [visible, setVisible] = useState(false);

  const selected = options.find((o) => o.value === value);

  return (
    <View style={{ marginBottom: spacing.md }}>
      {label ? <Text style={[styles.label, { color: colors.textMuted }]}>{label}</Text> : null}
      <Pressable
        onPress={() => setVisible(true)}
        style={(state: PressableStateCallbackType & { hovered?: boolean }) => [
          styles.trigger,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderRadius: radius.md,
          },
          state.hovered && { borderColor: colors.primary },
          Platform.OS === 'web' && ({ cursor: 'pointer' } as object),
        ]}
      >
        <Text style={[styles.triggerText, { color: selected ? colors.text : colors.textSubtle }]}>
          {selected ? selected.label : placeholder || 'Select...'}
        </Text>
        <Ionicons name="chevron-down" size={18} color={colors.textMuted} />
      </Pressable>

      <Modal visible={visible} transparent animationType="fade" onRequestClose={() => setVisible(false)}>
        <Pressable style={styles.backdrop} onPress={() => setVisible(false)}>
          <Pressable
            style={[
              styles.sheet,
              shadow.md,
              { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.lg },
            ]}
            onPress={() => {}}
          >
            <View style={[styles.handle, { backgroundColor: colors.textSubtle }]} />
            <FlatList
              data={options}
              keyExtractor={(item) => item.value}
              renderItem={({ item }) => {
                const active = item.value === value;
                return (
                  <Pressable
                    onPress={() => {
                      onChange(item.value);
                      setVisible(false);
                    }}
                    style={(state: PressableStateCallbackType & { hovered?: boolean }) => [
                      styles.optionRow,
                      active && { backgroundColor: colors.surfaceAlt },
                      state.hovered && { backgroundColor: colors.surfaceAlt },
                      state.pressed && { backgroundColor: colors.surfaceAlt },
                      Platform.OS === 'web' && ({ cursor: 'pointer' } as object),
                    ]}
                  >
                    <Text style={[styles.optionText, { color: active ? colors.primary : colors.text }]}>
                      {item.label}
                    </Text>
                    {active && <Ionicons name="checkmark" size={20} color={colors.primary} />}
                  </Pressable>
                );
              }}
              style={{ maxHeight: 320 }}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  label: { fontSize: 14, fontWeight: '600', marginBottom: 6 },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingVertical: 13,
    paddingHorizontal: 14,
  },
  triggerText: { flex: 1, fontSize: 16 },
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  sheet: {
    borderWidth: 1,
    borderBottomWidth: 0,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    paddingBottom: 24,
    paddingHorizontal: 4,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 8,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  optionText: { flex: 1, fontSize: 16 },
});
