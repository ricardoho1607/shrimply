import { Link, Stack } from 'expo-router';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { farmSurfaceColors } from '../constants/Colors';
import { farmPageStyles } from './components/FarmPageHeader';

export default function NotFoundScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false, title: 'Page not found' }} />
      <View style={styles.card}>
        <Text accessibilityRole="header" style={farmPageStyles.title}>Page not found</Text>
        <Link href="/" asChild>
          <TouchableOpacity accessibilityRole="link" style={farmPageStyles.primaryButton}>
            <Text style={farmPageStyles.primaryButtonText}>Go to home screen</Text>
          </TouchableOpacity>
        </Link>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20, backgroundColor: farmSurfaceColors.background },
  card: { ...farmPageStyles.card, width: '100%', maxWidth: 400, padding: 24, gap: 20 },
});
