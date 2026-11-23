import { getUserErrorMessage } from '../shared/userError';
import { AppAlert as Alert } from '../components/alerts/appAlert';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Google from 'expo-auth-session/providers/google';
import { sendPasswordResetEmail } from 'firebase/auth';
import { useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { auth } from '../config/firebase';
import { farmSurfaceColors } from '../constants/Colors';
import { farmPageStyles } from './components/FarmPageHeader';

WebBrowser.maybeCompleteAuthSession();

const LOGO_WIDTH = 220;
const LOGO_HEIGHT = LOGO_WIDTH * 191 / 344;

const GoogleSignInButton = ({ loading, signInWithGoogle, inviteToken }: {
  loading: boolean;
  signInWithGoogle: (inviteToken?: string, idToken?: string) => Promise<void>;
  inviteToken?: string;
}) => {
  const [, , promptAsync] = Google.useAuthRequest({
    androidClientId: '496805431411-krbvmpg014dgq2n6mk5a771ip49ra1tu.apps.googleusercontent.com',
    webClientId: '496805431411-d55t74gq1dpll8g8b3dcjv5epdeicphf.apps.googleusercontent.com',
    iosClientId: 'placeholder-ios-client-id.apps.googleusercontent.com',
  });

  const handlePress = async () => {
    try {
      if (Platform.OS === 'web') {
        await signInWithGoogle(inviteToken);
      } else {
        const result = await promptAsync();
        if (result?.type === 'success') {
          const { id_token } = result.params;
          await signInWithGoogle(inviteToken, id_token);
        }
      }
    } catch (error: any) {
      console.error('Google sign-in failed:', error);
      if (error.code !== 'auth/popup-closed-by-user') {
        Alert.alert('Google Sign-In Error', 'We could not sign you in with Google. Please try again.');
      }
    }
  };

  return (
    <TouchableOpacity
      style={[farmPageStyles.secondaryButton, styles.googleButton, loading && styles.disabled]}
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel="Continue with Google"
      disabled={loading}
    >
      <Ionicons name="logo-google" size={17} color={farmSurfaceColors.text} accessible={false} />
      <Text style={farmPageStyles.secondaryButtonText}>Continue with Google</Text>
    </TouchableOpacity>
  );
};

export default function AuthScreen() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [keepMeSignedIn, setKeepMeSignedIn] = useState(true);
  const [keyboardProgress] = useState(() => new Animated.Value(0));
  const { signIn, signUp, signInWithGoogle, loading } = useAuth();
  const { token: inviteToken } = useLocalSearchParams<{ token?: string }>();
  const isFormValid = Boolean(email.trim() && password.trim());

  const [previousInviteToken, setPreviousInviteToken] = useState<string | undefined>(undefined);
  if (previousInviteToken !== inviteToken) {
    setPreviousInviteToken(inviteToken);
    if (inviteToken) setIsLogin(false);
  }

  useEffect(() => {
    const animateKeyboard = (visible: boolean) => {
      Animated.timing(keyboardProgress, {
        toValue: visible ? 1 : 0,
        duration: 350,
        easing: Easing.bezier(0.33, 1, 0.68, 1),
        useNativeDriver: false,
      }).start();
    };
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', () => animateKeyboard(true));
    const hide = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => animateKeyboard(false));
    return () => {
      show.remove();
      hide.remove();
      keyboardProgress.stopAnimation();
    };
  }, [keyboardProgress]);


  const handleAuth = useCallback(async () => {
    if (!isFormValid) return Alert.alert('Error', 'Please fill in all fields');
    try {
      if (isLogin) {
        await signIn(email.trim(), password, inviteToken, keepMeSignedIn);
      } else {
        await signUp(email.trim(), password, inviteToken, keepMeSignedIn);
      }
    } catch (error: any) {
      console.error('Authentication failed:', error);
      const fallbackMessage = isLogin
        ? 'We could not sign you in. Please check your details and try again.'
        : 'We could not create your account. Please check your details and try again.';
      Alert.alert('Error', getUserErrorMessage(error, fallbackMessage));
    }
  }, [isFormValid, isLogin, signIn, signUp, email, password, inviteToken, keepMeSignedIn]);

  const handleForgotPassword = useCallback(async () => {
    const targetEmail = email.trim();
    if (!targetEmail) {
      Alert.alert('Reset Password', 'Enter your email address first, then tap Forgot password? again.');
      return;
    }

    try {
      await sendPasswordResetEmail(auth, targetEmail);
      Alert.alert('Reset Password', `A password reset email has been sent to ${targetEmail}.`);
    } catch (error: any) {
      console.error('Password reset failed:', error);
      Alert.alert('Reset Password', 'Unable to send a password reset email. Please check the address and try again.');
    }
  }, [email]);

  const toggleAuthMode = useCallback(() => {
    if (!loading) {
      setIsLogin(prev => !prev);
      setEmail('');
      setPassword('');
    }
  }, [loading]);

  const formTitle = isLogin ? (inviteToken ? 'Sign in to join' : 'Sign in') : 'Create your account';
  const buttonText = isLogin ? (inviteToken ? 'Sign in and join' : 'Sign in') : (inviteToken ? 'Create account and join' : 'Create account');
  const submitDisabled = !isFormValid || loading;
  const logoSpace = keyboardProgress.interpolate({ inputRange: [0, 1], outputRange: [LOGO_HEIGHT + 18, 0] });
  const logoOpacity = keyboardProgress.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
  const logoOffset = keyboardProgress.interpolate({ inputRange: [0, 1], outputRange: [0, 120] });

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView style={styles.keyboardContainer} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <View style={styles.content}>
            <Animated.View style={[styles.logoSpace, { height: logoSpace }]} pointerEvents="none">
              <Animated.Image
                source={require('../assets/images/shrimply-drawer-logo.png')}
                style={[styles.logo, { opacity: logoOpacity, transform: [{ translateY: logoOffset }] }]}
                resizeMode="contain"
                accessible
                accessibilityLabel="Shrimply"
              />
            </Animated.View>

            <View style={[farmPageStyles.card, styles.authCard]}>
              <Text accessibilityRole="header" style={styles.formTitle}>{formTitle}</Text>
              {inviteToken ? (
                <View style={styles.inviteBanner}>
                  <Text style={styles.inviteTitle}>Team invitation</Text>
                  <Text style={styles.inviteMessage}>Use the invited email address to join the team.</Text>
                </View>
              ) : null}

              <View style={styles.field}>
                <Text style={styles.label}>Email</Text>
                <TextInput
                  style={styles.input}
                  placeholder="name@example.com"
                  placeholderTextColor={farmSurfaceColors.mutedText}
                  accessibilityLabel="Email"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!loading}
                  autoComplete="email"
                  textContentType="emailAddress"
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Password</Text>
                <View style={styles.passwordField}>
                  <TextInput
                    style={[styles.input, styles.passwordInput]}
                    accessibilityLabel="Password"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                    editable={!loading}
                    autoComplete={isLogin ? 'current-password' : 'new-password'}
                    textContentType={isLogin ? 'password' : 'newPassword'}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword(value => !value)}
                    style={styles.eyeButton}
                    disabled={loading}
                    accessibilityRole="button"
                    accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                  >
                    <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={19} color={farmSurfaceColors.secondaryText} accessible={false} />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.optionsRow}>
                <TouchableOpacity
                  style={styles.checkboxButton}
                  onPress={() => setKeepMeSignedIn(value => !value)}
                  accessibilityRole="checkbox"
                  accessibilityLabel="Keep me signed in"
                  accessibilityState={{ checked: keepMeSignedIn }}
                  aria-checked={keepMeSignedIn}
                  disabled={loading}
                >
                  <View style={[styles.checkbox, keepMeSignedIn && styles.checked]}>
                    {keepMeSignedIn ? <Ionicons name="checkmark" size={14} color={farmSurfaceColors.text} accessible={false} /> : null}
                  </View>
                  <Text style={styles.optionText}>Keep me signed in</Text>
                </TouchableOpacity>

                {isLogin ? (
                  <TouchableOpacity style={styles.textButton} onPress={handleForgotPassword} disabled={loading} accessibilityRole="button">
                    <Text style={styles.linkText}>Forgot password?</Text>
                  </TouchableOpacity>
                ) : null}
              </View>

              <TouchableOpacity
                style={[farmPageStyles.primaryButton, submitDisabled && styles.disabled]}
                onPress={handleAuth}
                accessibilityRole="button"
                accessibilityLabel={buttonText}
                accessibilityState={{ busy: loading }}
                disabled={submitDisabled}
              >
                {loading ? <ActivityIndicator color={farmSurfaceColors.onPrimary} /> : <Text style={farmPageStyles.primaryButtonText}>{buttonText}</Text>}
              </TouchableOpacity>

              <View style={styles.divider} importantForAccessibility="no-hide-descendants" aria-hidden>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>or</Text>
                <View style={styles.dividerLine} />
              </View>

              <GoogleSignInButton loading={loading} signInWithGoogle={signInWithGoogle} inviteToken={inviteToken} />
            </View>

            <View style={styles.switchRow}>
              <Text style={styles.optionText}>{isLogin ? 'New to Shrimply?' : 'Already have an account?'}</Text>
              <TouchableOpacity
                style={[styles.textButton, loading && styles.disabled]}
                onPress={toggleAuthMode}
                disabled={loading}
                accessibilityRole="button"
              >
                <Text style={styles.linkText}>{isLogin ? 'Sign up' : 'Sign in'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: farmSurfaceColors.background },
  keyboardContainer: { flex: 1 },
  scrollContent: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 24 },
  content: { width: '100%', maxWidth: 400 },
  logoSpace: { alignItems: 'center' },
  logo: { position: 'absolute', top: 0, width: '100%', maxWidth: LOGO_WIDTH, height: LOGO_HEIGHT },
  authCard: { padding: 16, gap: 12, zIndex: 1 },
  formTitle: { color: farmSurfaceColors.text, fontSize: 24, fontWeight: '800', marginBottom: 2 },
  field: { gap: 5 },
  label: { color: farmSurfaceColors.text, fontSize: 14, fontWeight: '700' },
  input: {
    minHeight: 46,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: farmSurfaceColors.border,
    backgroundColor: farmSurfaceColors.inset,
    color: farmSurfaceColors.text,
    fontSize: 16,
  },
  passwordField: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, borderWidth: 1, borderColor: farmSurfaceColors.border, backgroundColor: farmSurfaceColors.inset },
  passwordInput: { flex: 1, minWidth: 0, minHeight: 44, borderWidth: 0, backgroundColor: 'transparent' },
  eyeButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  optionsRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 12 },
  checkboxButton: { minHeight: 44, flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 7 },
  checkbox: { width: 18, height: 18, borderRadius: 5, borderWidth: 1, borderColor: farmSurfaceColors.mutedText, alignItems: 'center', justifyContent: 'center' },
  checked: { backgroundColor: farmSurfaceColors.selected, borderColor: farmSurfaceColors.secondaryText },
  optionText: { color: farmSurfaceColors.mutedText, fontSize: 13, flexShrink: 1 },
  textButton: { minHeight: 44, justifyContent: 'center' },
  linkText: { color: farmSurfaceColors.text, fontSize: 13, fontWeight: '700' },
  disabled: { opacity: 0.55 },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dividerLine: { flex: 1, height: 1, backgroundColor: farmSurfaceColors.border },
  dividerText: { color: farmSurfaceColors.mutedText, fontSize: 12, fontWeight: '600' },
  googleButton: { flexDirection: 'row', gap: 8 },
  switchRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', columnGap: 6, marginTop: 12 },
  inviteBanner: { backgroundColor: farmSurfaceColors.selected, borderRadius: 12, padding: 12, gap: 3 },
  inviteTitle: { color: farmSurfaceColors.text, fontSize: 13, fontWeight: '700' },
  inviteMessage: { color: farmSurfaceColors.secondaryText, fontSize: 13, lineHeight: 18 },
});
