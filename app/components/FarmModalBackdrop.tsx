import { BlurView } from 'expo-blur';
import { Platform, StyleSheet, View } from 'react-native';
import { farmSurfaceColors } from '../../constants/Colors';

export default function FarmModalBackdrop() {
  const canBlur = Platform.OS === 'ios' || Platform.OS === 'web';

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {canBlur && <BlurView intensity={42} tint="light" style={StyleSheet.absoluteFill} />}
      <View style={[StyleSheet.absoluteFill, styles.shade, !canBlur && styles.fallback]} />
    </View>
  );
}

const styles = StyleSheet.create({
  shade: { backgroundColor: 'rgba(24, 24, 24, 0.16)' },
  fallback: { backgroundColor: farmSurfaceColors.modalBackdrop },
});
