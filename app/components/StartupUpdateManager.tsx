import FarmMessageDialog from '../../components/alerts/FarmMessageDialog';
import Constants from 'expo-constants';
import * as Updates from 'expo-updates';
import { useEffect, useState } from 'react';
import { Linking, Modal, Platform } from 'react-native';

const UPDATE_COPY = {
  title: 'A better Shrimply is ready',
  message:
    'We’re making Shrimply safer, faster, and better for you. Please update now to continue.',
  update: 'Update Shrimply',
};

let hasCheckedForStartupUpdates = false;

export function StartupUpdateManager() {
  const [isStoreUpdateVisible, setStoreUpdateVisible] = useState(false);
  const [isOpeningStore, setOpeningStore] = useState(false);

  useEffect(() => {
    if (__DEV__ || Platform.OS !== 'android' || hasCheckedForStartupUpdates) return;
    hasCheckedForStartupUpdates = true;

    const checkForStartupUpdates = async () => {
      try {
        const { checkForUpdate } = await import('expo-in-app-updates');
        const storeUpdate = await checkForUpdate();
        if (storeUpdate.updateAvailable) {
          setStoreUpdateVisible(true);
          return;
        }
      } catch (error) {
        console.log('Google Play update check failed:', error);
      }

      if (!Updates.isEnabled) return;
      try {
        const checkResult = await Updates.checkForUpdateAsync();
        if (!checkResult.isAvailable) return;

        const fetchResult = await Updates.fetchUpdateAsync();
        if (fetchResult.isNew) await Updates.reloadAsync();
      } catch (error) {
        console.log('Startup OTA update check failed:', error);
      }
    };

    void checkForStartupUpdates();
  }, []);

  const openGooglePlay = async () => {
    if (isOpeningStore) return;
    setOpeningStore(true);

    const packageName = Constants.expoConfig?.android?.package
      ?? 'com.shrimply.tech.investashrimp';
    const marketUrl = `market://details?id=${packageName}`;
    const browserUrl = `https://play.google.com/store/apps/details?id=${packageName}`;

    try {
      await Linking.openURL(marketUrl);
    } catch {
      try {
        await Linking.openURL(browserUrl);
      } catch (error) {
        console.error('Unable to open Google Play:', error);
        return;
      }
    } finally {
      setOpeningStore(false);
    }
  };

  return (
    <Modal
      animationType="fade"
      onRequestClose={() => undefined}
      statusBarTranslucent
      transparent
      visible={isStoreUpdateVisible}
    >
      <FarmMessageDialog
        title={UPDATE_COPY.title}
        message={UPDATE_COPY.message}
        actions={[{ label: UPDATE_COPY.update, onPress: openGooglePlay, busy: isOpeningStore }]}
      />
    </Modal>
  );
}
