import { getUserErrorMessage } from '../shared/userError';
import { AppAlert as Alert } from '../components/alerts/appAlert';
// app/auth.tsx - Fixed for Android navigation bar spacing
import { LibreBaskerville_700Bold } from '@expo-google-fonts/libre-baskerville/700Bold';
import { useFonts } from 'expo-font';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Google from 'expo-auth-session/providers/google';
import { sendPasswordResetEmail } from 'firebase/auth';
import { useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Image, Keyboard, KeyboardAvoidingView, Platform, SafeAreaView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { auth } from '../config/firebase';
import { farmSurfaceColors } from '../constants/Colors';
import { farmPageStyles } from './components/FarmPageHeader';

WebBrowser.maybeCompleteAuthSession();

const GoogleSignInButton = ({ loading, signInWithGoogle, inviteToken }: {
  loading: boolean;
  signInWithGoogle: (inviteToken?: string, idToken?: string) => Promise<void>;
  inviteToken?: string;
}) => {
  const [request, response, promptAsync] = Google.useAuthRequest({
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
      style={[styles.googleButton, loading && styles.googleButtonDisabled]}
      onPress={handlePress}
      accessibilityRole="button"
      disabled={loading}
    >
      <Ionicons name="logo-google" size={20} color="#EA4335" style={styles.googleIcon} />
      <Text style={styles.googleButtonText}>Continue with Google</Text>
    </TouchableOpacity>
  );
};

export default function AuthScreen() {
  const [fontsLoaded] = useFonts({
    LibreBaskerville_700Bold,
  });

  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [keepMeSignedIn, setKeepMeSignedIn] = useState(true);
  // Get safe area insets for proper spacing
  const insets = useSafeAreaInsets();

  // Keyboard animation values
  const logoTranslateY = useMemo(() => new Animated.Value(0), []);
  const logoOpacity = useMemo(() => new Animated.Value(1), []);

  const { signIn, signUp, signInWithGoogle, loading } = useAuth();
  const params = useLocalSearchParams();
  const inviteToken = useMemo(() => params.token as string, [params.token]);
  const isFormValid = useMemo(() => email.trim() && password.trim(), [email, password]);

  // Simple and reliable keyboard animation
  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showListener = Keyboard.addListener(showEvent, () => {
      Animated.parallel([
        Animated.timing(logoTranslateY, {
          toValue: 120,
          duration: 350,
          easing: Easing.bezier(0.33, 1, 0.68, 1), // Smooth cubic easing
          useNativeDriver: true,
        }),
        Animated.timing(logoOpacity, {
          toValue: 0,
          duration: 300,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        })
      ]).start();
    });

    const hideListener = Keyboard.addListener(hideEvent, () => {
      Animated.parallel([
        Animated.timing(logoTranslateY, {
          toValue: 0,
          duration: 350,
          easing: Easing.bezier(0.33, 1, 0.68, 1),
          useNativeDriver: true,
        }),
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 350,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        })
      ]).start();
    });

    return () => {
      showListener?.remove();
      hideListener?.remove();
    };
  }, [logoTranslateY, logoOpacity]);

  const [previousInviteToken, setPreviousInviteToken] = useState<string | undefined>(undefined);
  if (previousInviteToken !== inviteToken) {
    setPreviousInviteToken(inviteToken);
    if (inviteToken) setIsLogin(false);
  }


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
      Alert.alert('Reset Password', 'Enter your email address first, then tap Forgot? again.');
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

  const InviteBanner = useMemo(() => {
    if (!inviteToken) return null;
    return (
      <View style={styles.inviteBanner}>
        <View style={styles.inviteIconContainer}>
          <Ionicons name="mail-open" size={24} color={farmSurfaceColors.text} />
        </View>
        <Text style={[styles.inviteTitle, !fontsLoaded && styles.fontFallback]}>{'You’re Invited!'}</Text>
        <Text style={styles.inviteMessage}>Use the invited email address to join the team.</Text>
      </View>
    );
  }, [inviteToken, fontsLoaded]);

  const formTitle = useMemo(() => {
    if (inviteToken) return isLogin ? 'Sign in to join' : 'Create your account';
    return isLogin ? 'Welcome Back' : 'Welcome';
  }, [inviteToken, isLogin]);

  const buttonText = useMemo(() => {
    if (inviteToken) return isLogin ? 'Sign In & Join Team' : 'Create Account & Join';
    return isLogin ? 'Sign In' : 'Sign Up';
  }, [inviteToken, isLogin]);

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView style={styles.keyboardContainer} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={styles.topSection}>
          <Animated.View style={[
            styles.logoContainer,
            {
              transform: [{ translateY: logoTranslateY }],
              opacity: logoOpacity
            }
          ]}>
            <Image source={require('../assets/images/ShrimplyLogo.png')} style={styles.logo} resizeMode="contain" />
          </Animated.View>
        </View>

        {InviteBanner}

        <View style={[
          styles.bottomSection,
          { paddingBottom: Math.max(insets.bottom, 20) + 20 }
        ]}>
          <View style={styles.authCard}>
            <Text style={[styles.formTitle, !fontsLoaded && styles.fontFallback]}>{formTitle}</Text>

            <View style={styles.inputContainer}>
              <Ionicons name="mail-outline" size={20} color={farmSurfaceColors.secondaryText} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Email"
                accessibilityLabel="Email"
                placeholderTextColor={farmSurfaceColors.mutedText}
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

            <View style={styles.inputContainer}>
              <Ionicons name="lock-closed-outline" size={20} color={farmSurfaceColors.secondaryText} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Password"
                accessibilityLabel="Password"
                placeholderTextColor={farmSurfaceColors.mutedText}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                editable={!loading}
                autoComplete={isLogin ? "current-password" : "new-password"}
                textContentType={isLogin ? "password" : "newPassword"}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeIcon} disabled={loading} accessibilityRole="button" accessibilityLabel={showPassword ? "Hide password" : "Show password"}>
                <Ionicons name={showPassword ? "eye-outline" : "eye-off-outline"} size={20} color={farmSurfaceColors.secondaryText} />
              </TouchableOpacity>
            </View>

            <View style={styles.optionsRow}>
              <TouchableOpacity
                style={styles.checkboxContainer}
                onPress={() => setKeepMeSignedIn(!keepMeSignedIn)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: keepMeSignedIn }}
                disabled={loading}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={keepMeSignedIn ? "checkbox" : "square-outline"}
                  size={22}
                  color={keepMeSignedIn ? "#0d2137" : "#64748B"}
                />
                <Text style={[styles.checkboxText, keepMeSignedIn && styles.checkboxTextActive]}>
                  Keep me signed in
                </Text>
              </TouchableOpacity>

              {isLogin && (
                <TouchableOpacity style={styles.forgotPasswordButton} onPress={handleForgotPassword} disabled={loading} accessibilityRole="button">
                  <Text style={styles.forgotPasswordText}>Forgot password?</Text>
                </TouchableOpacity>
              )}
            </View>

            <TouchableOpacity
              style={[styles.authButton, (!isFormValid || loading) && styles.authButtonDisabled]}
              onPress={handleAuth}
              accessibilityRole="button"
              disabled={!isFormValid || loading}
            >
              {loading ? <ActivityIndicator color={farmSurfaceColors.onPrimary} /> : <Text style={styles.authButtonText}>{buttonText}</Text>}
            </TouchableOpacity>

            <View style={styles.dividerContainer}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>OR</Text>
              <View style={styles.dividerLine} />
            </View>

            <GoogleSignInButton
              loading={loading}
              signInWithGoogle={signInWithGoogle}
              inviteToken={inviteToken}
            />

            <TouchableOpacity style={styles.switchButton} onPress={toggleAuthMode} disabled={loading} accessibilityRole="button">
              <Text style={[styles.switchText, loading && styles.switchTextDisabled]}>
                {isLogin ? "I'm a new user. " : "Already have an account? "}
                <Text style={[styles.switchLinkText, loading && styles.switchTextDisabled]}>
                  {isLogin ? 'Sign Up' : 'Sign In'}
                </Text>
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: farmSurfaceColors.inset
  },
  keyboardContainer: {
    flex: 1
  },
  topSection: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 0,
    overflow: 'hidden'
  },
  logoContainer: {
    width: 120,
    height: 120,
    justifyContent: 'center',
    alignItems: 'center'
  },
  logo: {
    width: '250%',
    height: '250%'
  },
  bottomSection: {
    paddingHorizontal: 20,
    // paddingBottom removed - now applied dynamically via inline style
    zIndex: 10
  },
  authCard: {
    ...farmPageStyles.card,
    padding: Platform.OS === 'android' ? 20 : 24,
    zIndex: 10,
  },
  fontFallback: {
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontWeight: '700',
  },
  formTitle: {
    fontSize: Platform.OS === 'android' ? 28 : 32,
    color: farmSurfaceColors.text,
    textAlign: 'center',
    marginBottom: Platform.OS === 'android' ? 20 : 24,
    fontFamily: 'LibreBaskerville_700Bold',
    letterSpacing: -1.5,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: farmSurfaceColors.background,
    borderRadius: 16,
    marginBottom: 16,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: farmSurfaceColors.border,
    height: Platform.OS === 'android' ? 52 : 56,
  },
  inputIcon: {
    marginRight: 12
  },
  input: {
    flex: 1,
    color: farmSurfaceColors.text,
    fontSize: Platform.OS === 'android' ? 15 : 16,
    fontWeight: '500',
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  inputReadonly: {
    backgroundColor: farmSurfaceColors.inset,
    color: farmSurfaceColors.mutedText
  },
  eyeIcon: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  forgotPasswordButton: {
    minHeight: 44,
    justifyContent: 'center',
    flexShrink: 1
  },
  forgotPasswordText: {
    color: farmSurfaceColors.secondaryText,
    fontSize: Platform.OS === 'android' ? 14 : 15,
    fontWeight: '700',
    textDecorationLine: 'underline'
  },
  optionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Platform.OS === 'android' ? 20 : 24,
    paddingHorizontal: 4,
    gap: 8,
  },
  checkboxContainer: {
    minHeight: 44,
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkboxText: {
    marginLeft: 8,
    fontSize: Platform.OS === 'android' ? 13 : 14,
    color: farmSurfaceColors.mutedText,
    fontWeight: '500',
  },
  checkboxTextActive: {
    color: farmSurfaceColors.text,
    fontWeight: '600',
  },
  authButton: {
    ...farmPageStyles.primaryButton,
    paddingVertical: Platform.OS === 'android' ? 16 : 18,
    marginBottom: Platform.OS === 'android' ? 20 : 24,
  },
  authButtonDisabled: {
    opacity: 0.6
  },
  authButtonText: {
    ...farmPageStyles.primaryButtonText,
    fontSize: Platform.OS === 'android' ? 17 : 18,
    fontWeight: '700'
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Platform.OS === 'android' ? 20 : 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E2E8F0',
  },
  dividerText: {
    paddingHorizontal: 16,
    color: farmSurfaceColors.mutedText,
    fontSize: 12,
    fontWeight: '600',
  },
  googleButton: {
    ...farmPageStyles.secondaryButton,
    flexDirection: 'row',
    paddingVertical: Platform.OS === 'android' ? 14 : 16,
    marginBottom: Platform.OS === 'android' ? 20 : 24,
    borderWidth: 1,
    borderColor: farmSurfaceColors.border,
  },
  googleButtonDisabled: {
    opacity: 0.6
  },
  googleIcon: {
    marginRight: 12
  },
  googleButtonText: {
    ...farmPageStyles.secondaryButtonText,
    color: farmSurfaceColors.text,
    fontSize: Platform.OS === 'android' ? 15 : 16,
    fontWeight: '600'
  },
  switchButton: {
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center'
  },
  switchText: {
    color: farmSurfaceColors.mutedText,
    fontSize: Platform.OS === 'android' ? 14 : 15,
    fontWeight: '500'
  },
  switchTextDisabled: {
    opacity: 0.6
  },
  switchLinkText: {
    color: farmSurfaceColors.secondaryText,
    fontWeight: '700'
  },
  inviteBanner: {
    ...farmPageStyles.card,
    marginHorizontal: 20,
    marginBottom: 20,
    padding: Platform.OS === 'android' ? 16 : 20,
    alignItems: 'center',
    zIndex: 10,
  },
  inviteIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: farmSurfaceColors.inset,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  inviteTitle: {
    fontSize: Platform.OS === 'android' ? 18 : 20,
    color: farmSurfaceColors.text,
    marginBottom: 8,
    fontFamily: 'LibreBaskerville_700Bold',
  },
  inviteMessage: {
    fontSize: Platform.OS === 'android' ? 14 : 15,
    color: farmSurfaceColors.secondaryText,
    textAlign: 'center',
    fontWeight: '500'
  },
  invitePersonalMessage: {
    fontSize: Platform.OS === 'android' ? 12 : 13,
    color: farmSurfaceColors.mutedText,
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 8,
    paddingHorizontal: 16,
  },
});
