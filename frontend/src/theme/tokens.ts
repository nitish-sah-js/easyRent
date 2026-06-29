import { Platform, TextStyle, ViewStyle } from 'react-native';

// Spacing scale (4-based). Current code used 5/10/15/20/30 — rounded to these.
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  pill: 999,
} as const;

export const type = {
  display: { fontSize: 28, fontWeight: '700' } as TextStyle,
  h1: { fontSize: 24, fontWeight: '700' } as TextStyle,
  h2: { fontSize: 20, fontWeight: '600' } as TextStyle,
  title: { fontSize: 18, fontWeight: '600' } as TextStyle,
  body: { fontSize: 16, fontWeight: '400' } as TextStyle,
  bodySm: { fontSize: 14, fontWeight: '400' } as TextStyle,
  label: { fontSize: 14, fontWeight: '600' } as TextStyle,
  caption: { fontSize: 12, fontWeight: '500' } as TextStyle,
} as const;

// Cross-platform elevation. On native we use shadow*/elevation; on web a boxShadow.
export const shadow = {
  sm: Platform.select<ViewStyle>({
    web: { boxShadow: '0 1px 3px rgba(15,23,42,0.08)' } as ViewStyle,
    ios: { shadowColor: '#0F172A', shadowOpacity: 0.08, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
    android: { elevation: 2 },
    default: {},
  }) as ViewStyle,
  md: Platform.select<ViewStyle>({
    web: { boxShadow: '0 6px 18px rgba(15,23,42,0.12)' } as ViewStyle,
    ios: { shadowColor: '#0F172A', shadowOpacity: 0.14, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } },
    android: { elevation: 6 },
    default: {},
  }) as ViewStyle,
} as const;

export type Spacing = typeof spacing;
export type Radius = typeof radius;
export type Typography = typeof type;
export type Shadow = typeof shadow;
