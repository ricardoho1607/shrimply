import { useEffect } from 'react';
import { BackHandler, Platform, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { farmSurfaceColors } from '../../constants/Colors';
import { farmPageStyles } from './FarmPageHeader';

export default function FarmActionMenu({ visible, top, closeLabel, onClose, actions }: {
  visible: boolean;
  top: number;
  closeLabel: string;
  onClose: () => void;
  actions: readonly { label: string; onPress: () => void }[];
}) {
  const { right } = useSafeAreaInsets();

  useEffect(() => {
    if (!visible) return;
    if (Platform.OS === 'web') {
      const onEscape = (event: KeyboardEvent) => {
        if (event.key === 'Escape') onClose();
      };
      document.addEventListener('keydown', onEscape);
      return () => document.removeEventListener('keydown', onEscape);
    }
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => back.remove();
  }, [visible, onClose]);

  if (!visible) return null;
  return (
    <View style={styles.overlay} accessibilityViewIsModal>
      <Pressable style={StyleSheet.absoluteFill} accessibilityRole="button" accessibilityLabel={closeLabel} onPress={onClose} />
      <View style={[farmPageStyles.card, styles.panel, { top, right: right + 16 }]}>
        {actions.map(({ label, onPress }, index) => (
          <TouchableOpacity key={label} accessibilityRole="button" style={[styles.row, index > 0 && styles.divider]} onPress={onPress}>
            <Text style={styles.label}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFill, zIndex: 4 },
  panel: { position: 'absolute', minWidth: 168, maxWidth: '85%', padding: 4, borderRadius: 14, elevation: 5, shadowColor: farmSurfaceColors.primary, shadowOpacity: 0.14, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
  row: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 8 },
  divider: { borderTopWidth: 1, borderTopColor: farmSurfaceColors.border },
  label: { color: farmSurfaceColors.text, fontSize: 14, fontWeight: '600' },
});
