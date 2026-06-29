import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View, ViewStyle } from 'react-native';
import { useTheme } from '../context/ThemeContext';

type Props = {
  children: React.ReactNode;
  scroll?: boolean;
  center?: boolean;
  padded?: boolean;
  maxWidth?: number;
  style?: ViewStyle;
  scrollRef?: React.Ref<ScrollView>;
};

export const ScreenContainer: React.FC<Props> = ({
  children,
  scroll = false,
  center = false,
  padded = true,
  maxWidth = 720,
  style,
  scrollRef,
}) => {
  const { colors, spacing } = useTheme();
  const pad = padded ? spacing.xl : 0;
  const inner: ViewStyle = { width: '100%', maxWidth, alignSelf: 'center' };

  if (scroll) {
    return (
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <ScrollView
          ref={scrollRef}
          keyboardShouldPersistTaps="handled"
          style={{ backgroundColor: colors.appBg }}
          contentContainerStyle={[
            inner,
            { padding: pad, flexGrow: 1 },
            style,
          ]}
        >
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  return (
    <View style={[styles.flex, { backgroundColor: colors.appBg }]}>
      <View style={[styles.flex, inner, { padding: pad, justifyContent: center ? 'center' : 'flex-start' }, style]}>
        {children}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
});
