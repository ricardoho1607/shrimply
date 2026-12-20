import type { ReactNode } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { EdgeInsets } from 'react-native-safe-area-context';
import { farmSurfaceColors } from '../../constants/Colors';
import FarmEdgeGradient from './FarmEdgeGradient';

const TAB_BAR_GUTTER = 12;

export function FarmTabBar({ children, insets, onHeightChange }: {
  children: ReactNode;
  insets: EdgeInsets;
  onHeightChange?: (height: number) => void;
}) {
  return (
    <View
      pointerEvents="box-none"
      onLayout={(event) => onHeightChange?.(event.nativeEvent.layout.height)}
      style={[
        styles.farmTabBarWrap,
        {
          paddingLeft: Math.max(insets.left, TAB_BAR_GUTTER),
          paddingRight: Math.max(insets.right, TAB_BAR_GUTTER),
          paddingBottom: Math.max(insets.bottom, 8),
        },
      ]}
    >
      <FarmEdgeGradient direction="up" style={styles.farmTabGradient} />
      <View role="tablist" style={styles.farmTabBar}>
        {children}
      </View>
    </View>
  );
}

export function FarmTabItem({ focused, label, accessibilityLabel, testID, icon, onPress, onLongPress }: {
  focused: boolean;
  label: string;
  accessibilityLabel?: string;
  testID?: string;
  icon?: (props: { focused: boolean; color: string; size: number }) => ReactNode;
  onPress: () => void;
  onLongPress?: () => void;
}) {
  const color = focused ? farmSurfaceColors.text : farmSurfaceColors.secondaryText;
  return (
    <TouchableOpacity
      accessibilityRole="tab"
      aria-selected={focused}
      accessibilityLabel={accessibilityLabel ?? label}
      testID={testID}
      onPress={onPress}
      onLongPress={onLongPress}
      style={[styles.farmTabItem, focused && styles.selectedFarmTabItem]}
      activeOpacity={0.82}
    >
      {icon?.({ focused, color, size: 24 })}
      <Text style={[styles.farmTabLabel, { color }]} numberOfLines={2}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  farmTabBarWrap: {
    alignItems: 'center',
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1,
  },
  farmTabGradient: { top: -12, bottom: 0 },
  farmTabBar: {
    width: '100%',
    maxWidth: 520,
    flexDirection: 'row',
    padding: 4,
    gap: 2,
    borderRadius: 34,
    borderWidth: 1,
    borderColor: farmSurfaceColors.border,
    backgroundColor: farmSurfaceColors.control,
  },
  farmTabItem: {
    flex: 1,
    minWidth: 0,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
    paddingVertical: 4,
    gap: 2,
    borderRadius: 30,
  },
  selectedFarmTabItem: {
    backgroundColor: farmSurfaceColors.selected,
  },
  farmTabLabel: {
    maxWidth: '100%',
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '700',
    textAlign: 'center',
    includeFontPadding: false,
  },
});
