import { usePathname } from 'expo-router';
import { useEffect, useSyncExternalStore } from 'react';
import { Modal, Platform } from 'react-native';
import { FullWindowOverlay } from 'react-native-screens';
import FarmMessageDialog from './FarmMessageDialog';
import { cancelAppAlertActions, chooseAppAlert, dismissAppAlert, getAppAlert, getServerAppAlert, subscribeAppAlerts } from './appAlert';

export default function AppAlertHost() {
  const alert = useSyncExternalStore(subscribeAppAlerts, getAppAlert, getServerAppAlert);
  const pathname = usePathname();
  useEffect(() => () => cancelAppAlertActions(), [pathname]);
  useEffect(() => () => cancelAppAlertActions(true), []);
  if (!alert) return null;
  const dismiss = () => dismissAppAlert(alert.id);
  const content = (
    <FarmMessageDialog
      key={alert.id}
      title={alert.title}
      message={alert.message}
      actions={alert.buttons.map((button, index) => ({
        label: button.text || 'OK',
        style: button.style,
        onPress: () => chooseAppAlert(alert.id, index),
      }))}
      onDismiss={alert.options?.cancelable ? dismiss : undefined}
    />
  );
  // A window overlay can appear above an existing sheet on iOS, where a second Modal cannot.
  return Platform.OS === 'ios'
    ? <FullWindowOverlay unstable_accessibilityContainerViewIsModal>{content}</FullWindowOverlay>
    : <Modal visible transparent animationType="none" statusBarTranslucent accessibilityLabel={alert.title}
        onRequestClose={dismiss}>{content}</Modal>;
}
