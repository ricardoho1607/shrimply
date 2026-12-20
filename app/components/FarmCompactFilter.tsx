import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { farmSurfaceColors } from '../../constants/Colors';

export default function FarmCompactFilter<Key extends string>({ options, value, onChange }: {
  options: readonly { value: Key; label: string; disabled?: boolean }[];
  value: Key;
  onChange: (value: Key) => void;
}) {
  return (
    <View style={styles.bar}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <TouchableOpacity
            key={option.value}
            accessibilityRole="button"
            aria-pressed={selected}
            disabled={option.disabled}
            onPress={() => onChange(option.value)}
            style={[styles.segment, selected && styles.selected]}
          >
            <Text style={[styles.label, selected && styles.selectedLabel]}>{option.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', padding: 3, borderRadius: 12, borderWidth: 1, borderColor: farmSurfaceColors.border, backgroundColor: farmSurfaceColors.control },
  segment: { flex: 1, minHeight: 34, paddingVertical: 4, paddingHorizontal: 4, justifyContent: 'center', alignItems: 'center', borderRadius: 9 },
  selected: { backgroundColor: farmSurfaceColors.selected },
  label: { color: farmSurfaceColors.secondaryText, fontSize: 13, fontWeight: '700', textAlign: 'center' },
  selectedLabel: { color: farmSurfaceColors.text },
});
