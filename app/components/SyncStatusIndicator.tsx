import { AppAlert as Alert } from '../../components/alerts/appAlert';
import { useState, useEffect } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useDataBackup } from '../hooks/useDataBackup';

export const SyncStatusIndicator = ({ compact = false, animate = true }: { compact?: boolean; animate?: boolean }) => {
  const { syncStatus, triggerSync, hasPendingChanges } = useDataBackup();
  const [pulseAnim] = useState(() => new Animated.Value(1));
  const [rotateAnim] = useState(() => new Animated.Value(0));

  // Animation for syncing state
  useEffect(() => {
    if (animate && syncStatus?.isSyncing) {
      const animation = Animated.loop(
        Animated.timing(rotateAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
          isInteraction: false,
        })
      );
      animation.start();
      return () => {
        animation.stop();
        rotateAnim.setValue(0);
      };
    }
  }, [animate, syncStatus?.isSyncing, rotateAnim]);

  // Pulse animation for pending changes
  useEffect(() => {
    if (animate && hasPendingChanges && !syncStatus?.isSyncing) {
      const animation = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.2,
            duration: 800,
            useNativeDriver: true,
            isInteraction: false,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
            isInteraction: false,
          }),
        ])
      );
      animation.start();
      return () => {
        animation.stop();
        pulseAnim.setValue(1);
      };
    }
  }, [animate, hasPendingChanges, syncStatus?.isSyncing, pulseAnim]);

  const getStatusColor = () => {
    if (syncStatus?.error || !syncStatus?.isOnline) return '#e74c3c'; // Red for offline
    if (syncStatus.isSyncing) return '#f39c12'; // Orange for syncing
    if (hasPendingChanges) return '#315f57'; // Pending sync
    return '#27ae60'; // Green for synced
  };

  const getCloudIcon = (): keyof typeof Ionicons.glyphMap => {
    if (!syncStatus?.isOnline) return 'cloud-offline-outline';
    if (syncStatus.isSyncing) return 'cloud-outline';
    if (hasPendingChanges) return 'cloud-upload-outline';
    return 'cloud-done-outline';
  };

  // Handle cases where syncStatus might be undefined
  if (!syncStatus) {
    return (
      <TouchableOpacity
        style={[styles.container, compact && styles.compact]}
        onPress={() => Alert.alert('Offline', 'Internet connection is unavailable. Changes will sync when you are back online.')}
        accessibilityRole="button"
        accessibilityLabel="Offline"
      >
        <Ionicons name="cloud-offline-outline" size={20} color="#e74c3c" />
        {!compact && <Text style={styles.offlineText}>Offline</Text>}
      </TouchableOpacity>
    );
  }

  // Rotation interpolation
  const spin = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <TouchableOpacity 
      style={[styles.container, !syncStatus.isOnline && styles.offlineContainer, compact && styles.compact]}
      onPress={() => {
        if (!syncStatus.isOnline) {
          Alert.alert('Offline', 'Internet connection is unavailable. Changes will sync when you are back online.');
          return;
        }
        if (syncStatus.error) {
          Alert.alert('Sync needs attention', syncStatus.error, [{ text: 'Close', style: 'cancel' }, { text: 'Retry', onPress: triggerSync }]);
          return;
        }
        triggerSync();
      }}
      disabled={syncStatus.isSyncing}
      accessibilityRole="button"
      accessibilityLabel={!syncStatus.isOnline ? 'Offline' : syncStatus.error ? 'Sync needs attention' : 'Sync status'}
    >
      <Animated.View
        style={{
          transform: [
            { scale: pulseAnim },
            ...(syncStatus.isSyncing ? [{ rotate: spin }] : [])
          ]
        }}
      >
        <Ionicons 
          name={getCloudIcon()} 
          size={20} 
          color={getStatusColor()} 
        />
      </Animated.View>
      {!compact && syncStatus.error && <Text style={styles.offlineText}>Sync needs attention</Text>}
      {!compact && !syncStatus.isOnline && <Text style={styles.offlineText}>Offline</Text>}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 8,
    marginHorizontal: 8,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    minHeight: 36,
  },
  offlineContainer: {
    backgroundColor: 'rgba(231, 76, 60, 0.08)',
    paddingHorizontal: 10,
  },
  compact: {
    width: 44,
    minHeight: 44,
    marginHorizontal: 0,
    paddingHorizontal: 0,
  },
  offlineText: {
    color: '#e74c3c',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
});
