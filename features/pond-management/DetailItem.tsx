import { Text, View } from 'react-native';
import { styles } from './pondManagementStyles';

export function DetailItem({ label, value, meta }: { label: string; value: string; meta?: string }) {
  return (
    <View style={styles.detailItem}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
      {!!meta && <Text style={styles.pondMeta}>{meta}</Text>}
    </View>
  );
}
