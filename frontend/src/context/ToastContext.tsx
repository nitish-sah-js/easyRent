import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from './ThemeContext';

type ToastType = 'success' | 'error' | 'info';
type ToastState = { message: string; type: ToastType } | null;

type ToastApi = {
  success: (msg: string) => void;
  error: (msg: string) => void;
  info: (msg: string) => void;
};

const ToastCtx = createContext<ToastApi | undefined>(undefined);
const NATIVE = Platform.OS !== 'web';

const META: Record<ToastType, { icon: keyof typeof Ionicons.glyphMap; color: (c: any) => string }> = {
  success: { icon: 'checkmark-circle', color: (c) => c.success },
  error: { icon: 'alert-circle', color: (c) => c.danger },
  info: { icon: 'information-circle', color: (c) => c.primary },
};

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { colors, radius, shadow } = useTheme();
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<ToastState>(null);
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(-16)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hide = useCallback(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 0, duration: 180, useNativeDriver: NATIVE }),
      Animated.timing(translateY, { toValue: -16, duration: 180, useNativeDriver: NATIVE }),
    ]).start(() => setToast(null));
  }, [opacity, translateY]);

  const show = useCallback(
    (message: string, type: ToastType) => {
      if (timer.current) clearTimeout(timer.current);
      setToast({ message, type });
      opacity.setValue(0);
      translateY.setValue(-16);
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: NATIVE }),
        Animated.spring(translateY, { toValue: 0, useNativeDriver: NATIVE }),
      ]).start();
      timer.current = setTimeout(hide, 3000);
    },
    [opacity, translateY, hide]
  );

  const api = useMemo<ToastApi>(
    () => ({
      success: (m) => show(m, 'success'),
      error: (m) => show(m, 'error'),
      info: (m) => show(m, 'info'),
    }),
    [show]
  );

  const meta = toast ? META[toast.type] : null;

  return (
    <ToastCtx.Provider value={api}>
      {children}
      {toast && meta && (
        <Animated.View
          pointerEvents="box-none"
          style={[styles.wrap, { top: insets.top + 8, opacity, transform: [{ translateY }] }]}
        >
          <Pressable
            onPress={hide}
            style={[styles.toast, shadow.md, { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.md }]}
          >
            <Ionicons name={meta.icon} size={20} color={meta.color(colors)} />
            <Text style={[styles.text, { color: colors.text }]} numberOfLines={3}>
              {toast.message}
            </Text>
          </Pressable>
        </Animated.View>
      )}
    </ToastCtx.Provider>
  );
};

export const useToast = (): ToastApi => {
  const ctx = useContext(ToastCtx);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
};

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: 16, zIndex: 9999 },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    width: '100%',
    maxWidth: 480,
  },
  text: { flex: 1, fontSize: 14, fontWeight: '500' },
});
