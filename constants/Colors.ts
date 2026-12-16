/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

const tintColorLight = '#0a7ea4';
const tintColorDark = '#fff';

export const Colors = {
  light: {
    text: '#11181C',
    background: '#fff',
    tint: tintColorLight,
    icon: '#687076',
    tabIconDefault: '#687076',
    tabIconSelected: tintColorLight,
  },
  dark: {
    text: '#ECEDEE',
    background: '#151718',
    tint: tintColorDark,
    icon: '#9BA1A6',
    tabIconDefault: '#9BA1A6',
    tabIconSelected: tintColorDark,
  },
};

export const farmSurfaceColors = {
  background: '#f4f5f6',
  card: '#f9fafb',
  control: 'rgba(233, 237, 240, 0.88)',
  selected: '#dce7f3',
  pondSelected: '#b9d0e7',
  border: '#dfe4e8',
  inset: '#eef1f3',
  ice: '#e8f2f9',
  text: '#0d2137',
  secondaryText: '#425a6c',
  mutedText: '#526777',
  primary: '#0d2137',
  onPrimary: '#ffffff',
  danger: '#a92924',
  modalBackdrop: 'rgba(24, 24, 24, 0.36)',
  warningSurface: '#fff9f4',
  warningBorder: '#f3d6bc',
  warningText: '#934219',
  warningInset: '#fbeade',
};
