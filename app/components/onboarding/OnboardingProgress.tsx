import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { farmSurfaceColors } from '../../../constants/Colors';
import { farmPageStyles } from '../FarmPageHeader';

interface OnboardingProgressProps {
  percent: number;
  title: string;
  detail: string;
}

export default function OnboardingProgress({ percent, title, detail }: OnboardingProgressProps) {
  const safePercent = Math.max(0, Math.min(100, Math.round(percent)));
  const radius = 25;
  const circumference = 2 * Math.PI * radius;

  return (
    <View style={styles.container} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: safePercent }}>
      <View style={styles.ring}>
        <Svg width={64} height={64} viewBox="0 0 64 64">
          <Circle cx={32} cy={32} r={radius} stroke={farmSurfaceColors.border} strokeWidth={7} fill="none" />
          <Circle
            cx={32}
            cy={32}
            r={radius}
            stroke={farmSurfaceColors.primary}
            strokeWidth={7}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={circumference * (1 - safePercent / 100)}
            transform="rotate(-90 32 32)"
          />
        </Svg>
        <Text style={styles.percent}>{safePercent}%</Text>
      </View>
      <View style={styles.copy}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.detail}>{detail}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...farmPageStyles.card,
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
    padding: 14,
    marginBottom: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  copy: { flex: 1 },
  title: { color: farmSurfaceColors.text, fontSize: 13, fontWeight: '800' },
  detail: { color: farmSurfaceColors.mutedText, fontSize: 11, marginTop: 2 },
  ring: { width: 64, height: 64, alignItems: 'center', justifyContent: 'center' },
  percent: { position: 'absolute', color: farmSurfaceColors.text, fontSize: 13, fontWeight: '900' },
});
