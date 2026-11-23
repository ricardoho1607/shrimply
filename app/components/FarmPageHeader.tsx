import Ionicons from '@expo/vector-icons/Ionicons';
import type { NativeStackHeaderProps } from 'expo-router';
import type { ComponentProps, ReactNode } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { farmSurfaceColors } from '../../constants/Colors';
import FarmEdgeGradient, { farmEdgeStyles } from './FarmEdgeGradient';

type IconName = ComponentProps<typeof Ionicons>['name'];

export function FarmHeaderButton({ icon, label, onPress, disabled, color, expanded }: {
  icon: IconName;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  color?: string;
  expanded?: boolean;
}) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={label}
      aria-expanded={expanded}
      disabled={disabled}
      onPress={onPress}
      style={[styles.headerButton, disabled && styles.disabled]}
    >
      <Ionicons name={icon} size={22} color={color ?? farmSurfaceColors.text} />
    </TouchableOpacity>
  );
}

export default function FarmPageHeader({ title, subtitle, onBack, backLabel, right, backIcon = 'arrow-back', backDisabled }: {
  title: string;
  subtitle?: string;
  onBack: () => void;
  backLabel: string;
  right?: ReactNode;
  backIcon?: IconName;
  backDisabled?: boolean;
}) {
  return (
    <View style={[farmPageStyles.header, styles.translucentHeader]}>
      <FarmEdgeGradient direction="down" header style={farmEdgeStyles.overHeader} />
      <FarmHeaderButton icon={backIcon} label={backLabel} onPress={onBack} disabled={backDisabled} />
      <View style={styles.heading}>
        <Text accessibilityRole="header" numberOfLines={2} style={farmPageStyles.title}>{title}</Text>
        {subtitle ? <Text numberOfLines={1} style={farmPageStyles.subtitle}>{subtitle}</Text> : null}
      </View>
      <View style={styles.headerActions}>{right}</View>
    </View>
  );
}

export function FarmStackPageHeader({ navigation, options, route, backLabel, onBackFallback }: NativeStackHeaderProps & {
  backLabel: string;
  onBackFallback: () => void;
}) {
  const onBack = () => {
    if (navigation.canGoBack()) navigation.goBack();
    else onBackFallback();
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <FarmPageHeader title={options.title ?? route.name} onBack={onBack} backLabel={backLabel} />
    </SafeAreaView>
  );
}

export const farmPageStyles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
    zIndex: 1,
    backgroundColor: farmSurfaceColors.background,
  },
  title: { color: farmSurfaceColors.text, fontSize: 19, fontWeight: '700', textAlign: 'center' },
  subtitle: { color: farmSurfaceColors.mutedText, fontSize: 13, textAlign: 'center' },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: farmSurfaceColors.border,
    backgroundColor: farmSurfaceColors.card,
  },
  primaryButton: {
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: farmSurfaceColors.primary,
  },
  primaryButtonText: { color: farmSurfaceColors.onPrimary, fontSize: 14, fontWeight: '700' },
  secondaryButton: {
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: farmSurfaceColors.border,
    backgroundColor: farmSurfaceColors.inset,
  },
  secondaryButtonText: { color: farmSurfaceColors.secondaryText, fontSize: 14, fontWeight: '700' },
});

const styles = StyleSheet.create({
  safeArea: { zIndex: 1 },
  translucentHeader: { backgroundColor: 'transparent' },
  headerButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: farmSurfaceColors.border,
    backgroundColor: farmSurfaceColors.inset,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: { opacity: 0.5 },
  heading: { flex: 1, minWidth: 0, gap: 2 },
  headerActions: { minWidth: 44, flexDirection: 'row', alignItems: 'center', gap: 6 },
});
