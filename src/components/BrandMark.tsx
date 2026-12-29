import React from 'react';
import { Image, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

const ICON = require('../../assets/icon.png');

interface Props {
  size?: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

export function BrandMark({ size = 56, borderRadius = 16, style }: Props) {
  return (
    <View style={[styles.frame, { width: size, height: size, borderRadius }, style]}>
      <Image source={ICON} style={styles.image} resizeMode="cover" />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden' },
  image: { width: '100%', height: '100%' },
});
