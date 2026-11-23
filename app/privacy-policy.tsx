import { Link, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { farmSurfaceColors } from '../constants/Colors';
import { useLanguage } from '../context/LanguageContext';
import FarmPageHeader, { farmPageStyles } from './components/FarmPageHeader';
import { FARM_HEADER_OVERLAP, farmEdgeStyles } from './components/FarmEdgeGradient';

const PRIVACY_POLICY_URL = 'https://www.shrimplytech.com/privacy';

export default function PrivacyPolicyScreen() {
  const router = useRouter();
  const { t } = useLanguage();

  return (
    <SafeAreaView style={styles.page}>
      <FarmPageHeader
        title={t.settings.privacy}
        backLabel={t.actions.back}
        onBack={() => {
          if (router.canGoBack()) router.back();
          else router.replace('/settings');
        }}
      />
      <ScrollView style={farmEdgeStyles.underHeaderScroll} contentContainerStyle={[styles.content, styles.headerInset]}>
        <View style={[farmPageStyles.card, styles.card]}>
          <Text style={styles.body}>{t.settings.privacySummary}</Text>
          <Text style={styles.body} selectable>{t.settings.privacyContact}</Text>
          <Link
            href={PRIVACY_POLICY_URL}
            target="_blank"
            rel="noopener noreferrer"
            style={[farmPageStyles.secondaryButton, farmPageStyles.secondaryButtonText, styles.link]}
          >
            {t.settings.readPrivacyPolicy}
          </Link>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: farmSurfaceColors.background },
  content: { width: '100%', maxWidth: 540, alignSelf: 'center', paddingHorizontal: 16, paddingVertical: 8 },
  headerInset: { paddingTop: 8 + FARM_HEADER_OVERLAP },
  card: { padding: 16, gap: 12 },
  body: { color: farmSurfaceColors.secondaryText, fontSize: 15, lineHeight: 22 },
  link: { textAlign: 'center', lineHeight: 22 },
});
