import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../constants/theme';

interface BodyIconProps {
  size?: number;
  iconSize?: number;
  color?: string;
  backgroundColor?: string;
  style?: ViewStyle;
}

export const BodyIcon: React.FC<BodyIconProps> = ({
  size = 32,
  iconSize = 20,
  color = theme.colors.primary,
  backgroundColor = theme.colors.backgroundAlt,
  style,
}) => {
  const containerStyle = [
    styles.container,
    {
      width: size,
      height: size,
      borderRadius: size / 2,
      backgroundColor,
    },
    style,
  ];

  return (
    <View style={containerStyle}>
      <Ionicons name="body" size={iconSize} color={color} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default BodyIcon;