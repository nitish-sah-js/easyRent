import React from 'react';
import { DimensionValue, Image, ImageStyle, StyleProp, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

type Props = {
  uri?: string | null;
  width?: DimensionValue;
  height?: number;
  rounded?: number;
  style?: StyleProp<ViewStyle>;
};

export const Thumbnail: React.FC<Props> = ({ uri, width = '100%', height = 140, rounded, style }) => {
  const { colors, radius } = useTheme();
  const borderRadius = rounded ?? radius.md;
  const box = {
    width,
    height,
    borderRadius,
    backgroundColor: colors.placeholderBg,
    overflow: 'hidden' as const,
  };

  if (uri) {
    return <Image source={{ uri }} style={[box, style] as StyleProp<ImageStyle>} />;
  }
  return (
    <View style={[box, { alignItems: 'center', justifyContent: 'center' }, style]}>
      <Ionicons name="image-outline" size={28} color={colors.textSubtle} />
    </View>
  );
};
