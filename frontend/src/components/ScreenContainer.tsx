import React, { useEffect, useRef } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View, ViewStyle } from 'react-native';
import { useTheme } from '../context/ThemeContext';

type Props = {
  children: React.ReactNode;
  scroll?: boolean;
  center?: boolean;
  padded?: boolean;
  maxWidth?: number;
  style?: ViewStyle;
};

export const ScreenContainer: React.FC<Props> = ({
  children,
  scroll = false,
  center = false,
  padded = true,
  maxWidth = 720,
  style,
}) => {
  const { colors, spacing } = useTheme();
  const pad = padded ? spacing.xl : 0;
  const inner: ViewStyle = { width: '100%', maxWidth, alignSelf: 'center' };
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    if (!scroll) return;
    const show = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      () => {
        setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
      }
    );
    const hide = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => {
        scrollRef.current?.scrollTo({ y: 0, animated: false });
      }
    );
    return () => { show.remove(); hide.remove(); };
  }, [scroll]);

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
