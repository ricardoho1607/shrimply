export async function requestGoogleIdToken(): Promise<string | null> {
  const { GoogleOneTapSignIn } = await import('react-native-nitro-google-signin');
  GoogleOneTapSignIn.configure({ webClientId: 'autoDetect' });
  await GoogleOneTapSignIn.checkPlayServices();

  const result = await GoogleOneTapSignIn.presentExplicitSignIn();
  if (result.type === 'cancelled') return null;
  const idToken = result.data?.idToken;
  if (result.type !== 'success' || !idToken) {
    throw new Error('Google did not return a sign-in token.');
  }
  return idToken;
}
