export interface ThemeColors {
  primary: string;
  primaryPressed: string;
  onPrimary: string;
  appBg: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textMuted: string;
  textSubtle: string;
  border: string;
  placeholderBg: string;
  success: string;
  danger: string;
  warning: string;
  onAccent: string; // text/icon on success/danger/warning fills
  overlay: string;
}

export const lightColors: ThemeColors = {
  primary: '#4F46E5',
  primaryPressed: '#4338CA',
  onPrimary: '#FFFFFF',
  appBg: '#F5F5FB',
  surface: '#FFFFFF',
  surfaceAlt: '#F1F1F9',
  text: '#1E1B2E',
  textMuted: '#6B7280',
  textSubtle: '#9CA3AF',
  border: '#E5E7EB',
  placeholderBg: '#ECECF3',
  success: '#16A34A',
  danger: '#E11D48',
  warning: '#F59E0B',
  onAccent: '#FFFFFF',
  overlay: 'rgba(15,23,42,0.45)',
};

export const darkColors: ThemeColors = {
  primary: '#818CF8',
  primaryPressed: '#6366F1',
  onPrimary: '#0B0B12',
  appBg: '#0F0F17',
  surface: '#1A1A24',
  surfaceAlt: '#23232F',
  text: '#F3F4F6',
  textMuted: '#A1A1AA',
  textSubtle: '#71717A',
  border: '#2A2A38',
  placeholderBg: '#23232F',
  success: '#22C55E',
  danger: '#FB7185',
  warning: '#FBBF24',
  onAccent: '#0B0B12',
  overlay: 'rgba(0,0,0,0.6)',
};
