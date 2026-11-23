import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useLanguage } from '../../context/LanguageContext';
import { farmPageStyles } from './FarmPageHeader';

export default function FarmFormActions({ onCancel, onSave, disabled, saving, saveLabel }: {
  onCancel: () => void;
  onSave: () => void;
  disabled?: boolean;
  saving?: boolean;
  saveLabel?: string;
}) {
  const { t } = useLanguage();

  return (
    <View style={styles.row}>
      <TouchableOpacity accessibilityRole="button" disabled={saving} onPress={onCancel} style={[farmPageStyles.secondaryButton, styles.button]}>
        <Text numberOfLines={1} style={farmPageStyles.secondaryButtonText}>{t.actions.cancel}</Text>
      </TouchableOpacity>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityState={{ busy: saving }}
        disabled={disabled || saving}
        onPress={onSave}
        style={[farmPageStyles.primaryButton, styles.button, (disabled || saving) && styles.disabled]}
      >
        <Text numberOfLines={1} style={farmPageStyles.primaryButtonText}>{saveLabel ?? t.actions.save}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10 },
  button: { flex: 1, minWidth: 0, height: 44 },
  disabled: { opacity: 0.5 },
});
