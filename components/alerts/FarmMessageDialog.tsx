import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, type AlertButton } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import FarmModalBackdrop from '../../app/components/FarmModalBackdrop';
import { farmPageStyles } from '../../app/components/FarmPageHeader';
import { farmSurfaceColors } from '../../constants/Colors';

type MessageAction = {
  label: string;
  onPress: () => void;
  style?: AlertButton['style'];
  disabled?: boolean;
  busy?: boolean;
};

export default function FarmMessageDialog({ title, message, children, actions, onDismiss }: {
  title: string;
  message?: string;
  children?: ReactNode;
  actions: readonly MessageAction[];
  onDismiss?: () => void;
}) {
  const pairedActions = actions.length === 2;

  return (
    <SafeAreaView style={styles.overlay} accessibilityViewIsModal>
      <FarmModalBackdrop />
      {onDismiss ? <Pressable style={StyleSheet.absoluteFill} accessible={false} onPress={onDismiss} /> : null}
      <View style={[farmPageStyles.card, styles.card]}>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content} bounces={false}>
          <Text accessibilityRole="header" style={styles.title}>{title}</Text>
          {message ? <Text style={styles.message}>{message}</Text> : null}
          {children}
        </ScrollView>
        <View style={[styles.actions, pairedActions && styles.actionsRow]}>
          {actions.map((action, index) => {
            const secondary = action.style === 'cancel';
            return (
              <Pressable
                key={index}
                accessibilityRole="button"
                accessibilityLabel={action.label}
                accessibilityState={{ busy: action.busy, disabled: action.disabled || action.busy }}
                disabled={action.disabled || action.busy}
                onPress={action.onPress}
                style={({ pressed }) => [
                  secondary ? farmPageStyles.secondaryButton : farmPageStyles.primaryButton,
                  pairedActions && styles.pairedButton,
                  action.style === 'destructive' && styles.danger,
                  (pressed || action.disabled || action.busy) && styles.dimmed,
                ]}
              >
                {action.busy ? (
                  <ActivityIndicator size="small" color={secondary ? farmSurfaceColors.secondaryText : farmSurfaceColors.onPrimary} />
                ) : (
                  <Text style={[secondary ? farmPageStyles.secondaryButtonText : farmPageStyles.primaryButtonText, styles.actionLabel]}>
                    {action.label}
                  </Text>
                )}
              </Pressable>
            );
          })}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 18 },
  card: { width: '100%', maxWidth: 440, maxHeight: '85%', padding: 16, gap: 14 },
  scroll: { flexGrow: 0, flexShrink: 1 },
  content: { gap: 8 },
  title: { fontSize: 19, fontWeight: '700', color: farmSurfaceColors.text },
  message: { fontSize: 15, lineHeight: 23, color: farmSurfaceColors.secondaryText },
  actions: { gap: 8 },
  actionsRow: { flexDirection: 'row' },
  pairedButton: { flex: 1, minWidth: 0 },
  actionLabel: { textAlign: 'center' },
  danger: { backgroundColor: farmSurfaceColors.danger },
  dimmed: { opacity: 0.65 },
});
