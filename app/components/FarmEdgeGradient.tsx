import { memo, useId } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { farmSurfaceColors } from '../../constants/Colors';

export const FARM_HEADER_OVERLAP = 36;
const HEADER_FADE_HEIGHT = 24;

function FarmEdgeGradient({ direction, style, color = farmSurfaceColors.background, header = false }: {
  direction: 'up' | 'down';
  style: StyleProp<ViewStyle>;
  color?: string;
  header?: boolean;
}) {
  const id = `farm-edge-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const upward = direction === 'up';

  return (
    <View
      pointerEvents="none"
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.overlay, style]}
    >
      {/* Cover the scroll view's top clipping edge before fading below the header controls. */}
      {header && <View style={[styles.overlay, styles.headerFill, { backgroundColor: color }]} />}
      <View style={header ? [styles.overlay, styles.headerFade] : styles.fullFade}>
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id={id} x1="0%" x2="0%" y1={upward ? '100%' : '0%'} y2={upward ? '0%' : '100%'}>
              <Stop offset="0%" stopColor={color} stopOpacity={header ? 1 : 0.88} />
              <Stop offset="42%" stopColor={color} stopOpacity={header ? 0.55 : 0.35} />
              <Stop offset="100%" stopColor={color} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill={`url(#${id})`} />
        </Svg>
      </View>
    </View>
  );
}

export default memo(FarmEdgeGradient);

const styles = StyleSheet.create({
  overlay: { position: 'absolute', left: 0, right: 0 },
  headerFill: { top: 0, bottom: HEADER_FADE_HEIGHT },
  headerFade: { bottom: 0, height: HEADER_FADE_HEIGHT },
  fullFade: { flex: 1 },
});

export const farmEdgeStyles = StyleSheet.create({
  belowHeader: { top: '100%', height: 20 },
  overHeader: { top: 0, bottom: -14 },
  underHeaderScroll: { marginTop: -FARM_HEADER_OVERLAP },
  aboveFooter: { bottom: '100%', height: 20 },
  pageBottom: { bottom: 0, height: 18, zIndex: 2 },
});
