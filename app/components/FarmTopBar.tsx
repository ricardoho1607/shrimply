import Ionicons from '@expo/vector-icons/Ionicons';
import { useIsFocused } from 'expo-router';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { farmSurfaceColors } from '../../constants/Colors';
import { useSidebar } from '../../context/sidebarContext';
import FarmEdgeGradient, { farmEdgeStyles } from './FarmEdgeGradient';
import { SyncStatusIndicator } from './SyncStatusIndicator';

export default function FarmTopBar({ title, children, showSync = true, left, right }: {
  title?: string;
  children?: ReactNode;
  showSync?: boolean;
  left?: ReactNode;
  right?: ReactNode;
}) {
  const { toggleSidebar } = useSidebar();
  const isFocused = useIsFocused();
  const { width } = useWindowDimensions();
  const isLargeScreen = Platform.OS === 'web' && width > 1024;

  return (
    <View style={styles.row} aria-hidden={!isFocused}>
      <FarmEdgeGradient direction="down" header style={farmEdgeStyles.overHeader} />
      {left ?? (isLargeScreen ? <View style={styles.side} /> : (
        <TouchableOpacity
          onPress={toggleSidebar}
          style={[styles.side, styles.menuButton]}
          accessibilityRole="button"
          accessibilityLabel="Open menu"
        >
          <Ionicons name="menu-outline" size={24} color={farmSurfaceColors.text} />
        </TouchableOpacity>
      ))}
      <View style={styles.center}>
        {title ? (
          <View style={styles.titlePill}>
            <Text accessibilityRole="header" style={styles.title}>{title}</Text>
          </View>
        ) : children}
      </View>
      <View style={styles.side}>
        {right ?? (showSync && <SyncStatusIndicator compact animate={isFocused} />)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingTop: 6, gap: 8, zIndex: 1 },
  side: { width: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  menuButton: { height: 44, borderRadius: 22, borderWidth: 1, borderColor: farmSurfaceColors.border, backgroundColor: farmSurfaceColors.control },
  center: { flex: 1, minWidth: 0, alignItems: 'center' },
  titlePill: {
    width: '100%',
    maxWidth: 260,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: farmSurfaceColors.border,
    backgroundColor: farmSurfaceColors.control,
  },
  title: { color: farmSurfaceColors.text, fontSize: 14, fontWeight: '800', textAlign: 'center' },
});
