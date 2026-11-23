import { FARM_HEADER_OVERLAP, farmEdgeStyles } from './components/FarmEdgeGradient';
import { AppAlert as Alert } from '../components/alerts/appAlert';
// app/userprofile.tsx - User Profile with Firebase Storage Upload
// app/userprofile.tsx - User Profile with Firebase Storage Upload
import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Image, ActivityIndicator, StatusBar, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { MAX_PROFILE_NICKNAME_LENGTH } from '../shared/userProfile';
import { uploadProfileImage } from './utils/imageUpload';
import { farmSurfaceColors } from '../constants/Colors';
import FarmPageHeader, { farmPageStyles } from './components/FarmPageHeader';

type ProfileDraft = { uid?: string; name?: string; nickname?: string; phone?: string; photo?: string };

export default function UserProfileScreen() {
  const router = useRouter();
  const { user, updateUserProfile } = useAuth();
  const { t } = useLanguage();
  const [draft, setDraft] = useState<ProfileDraft>(() => ({ uid: user?.uid }));
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  if (draft.uid !== user?.uid) setDraft({ uid: user?.uid });

  const name = draft.name ?? user?.name ?? '';
  const nickname = draft.nickname ?? user?.nickname ?? '';
  const phone = draft.phone ?? user?.phone ?? '';
  const profileImage = draft.photo ?? user?.profileImage;
  const saveDisabled = !user || !updateUserProfile || loading || uploading;

  const closeProfile = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/settings');
  };

  const selectPhoto = (photo: string) => {
    setDraft(current => current.uid === user?.uid ? { ...current, photo } : current);
  };

  const pickImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'We need camera roll permissions to upload a profile picture.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.5,
      });

      if (!result.canceled && result.assets[0]) {
        selectPhoto(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const takePhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'We need camera permissions to take a photo.');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.5,
      });

      if (!result.canceled && result.assets[0]) {
        selectPhoto(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Error taking photo:', error);
      Alert.alert('Error', 'Failed to take photo');
    }
  };

  const showImageOptions = () => {
    Alert.alert(
      'Profile Picture',
      'Choose an option',
      [
        { text: 'Take Photo', onPress: takePhoto },
        { text: 'Choose from Library', onPress: pickImage },
        { text: 'Cancel', style: 'cancel' }
      ]
    );
  };

  const handleSave = async () => {
    if (!user || !updateUserProfile || loading) return;
    if (!name.trim()) {
      Alert.alert('Required Field', 'Please enter your name');
      return;
    }

    try {
      setLoading(true);
      
      let imageUrl: string | undefined;
      if (draft.photo) {
        setUploading(true);
        try {
          imageUrl = await uploadProfileImage(draft.photo, user.uid);
        } catch (uploadError) {
          console.error('Image upload failed:', uploadError);
          Alert.alert('Upload Failed', 'Could not upload your profile picture. Please try again.');
          return;
        } finally {
          setUploading(false);
        }
      }

      const savedNickname = nickname.trim();
      await updateUserProfile({
        name: name.trim(),
        phone: phone.trim(),
        ...(savedNickname !== (user.nickname?.trim() ?? '') ? { nickname: savedNickname } : {}),
        ...(imageUrl ? { profileImage: imageUrl } : {}),
      });

      Alert.alert('Success', 'Profile updated successfully!', [
        { text: 'OK', onPress: closeProfile }
      ]);
    } catch (error: any) {
      console.error('Error updating profile:', error);
      Alert.alert('Error', 'Failed to update profile. Please try again.');
    } finally {
      setLoading(false);
      setUploading(false);
    }
  };

  return (
    <View style={styles.outerContainer}>
      <StatusBar barStyle="dark-content" />
      
      <SafeAreaView style={styles.topSafeArea} edges={['top', 'left', 'right']}>
        <FarmPageHeader title="My Profile" onBack={closeProfile} backLabel={t.actions?.back || 'Go back'} backDisabled={loading} />
      </SafeAreaView>

      <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
        <ScrollView style={[styles.scrollView, farmEdgeStyles.underHeaderScroll]} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          {/* Profile Picture Section */}
          <View style={styles.profileImageSection}>
            <TouchableOpacity style={styles.profileImageContainer} onPress={showImageOptions} disabled={loading} accessibilityRole="button" accessibilityLabel="Change profile photo">
              {profileImage ? (
                <Image source={{ uri: profileImage }} style={styles.profileImage} />
              ) : (
                <View style={styles.profileImagePlaceholder}>
                  <Ionicons name="person" size={60} color={farmSurfaceColors.mutedText} />
                </View>
              )}
              <View style={styles.editIconContainer}>
                {uploading ? (
                  <ActivityIndicator size="small" color={farmSurfaceColors.onPrimary} />
                ) : (
                  <Ionicons name="camera" size={20} color={farmSurfaceColors.onPrimary} />
                )}
              </View>
            </TouchableOpacity>
            <Text style={styles.profileImageHint}>Tap to change profile picture</Text>
            {uploading && <Text style={styles.uploadingText}>Uploading image...</Text>}
          </View>

          {/* User Info Card */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons name="person-circle" size={24} color={farmSurfaceColors.text} />
              <Text style={styles.cardTitle}>Personal Information</Text>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Full Name *</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={name => setDraft(current => ({ ...current, name }))}
                accessibilityLabel="Full name"
                editable={!loading}
                placeholder="Enter your full name"
                placeholderTextColor={farmSurfaceColors.mutedText}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>{t.settings.nickname}</Text>
              <TextInput
                style={styles.input}
                value={nickname}
                onChangeText={nickname => setDraft(current => ({ ...current, nickname }))}
                accessibilityLabel={t.settings.nickname}
                editable={!loading}
                accessibilityHint={t.settings.nicknameHint}
                maxLength={MAX_PROFILE_NICKNAME_LENGTH}
              />
              <Text style={styles.hint}>{t.settings.nicknameHint}</Text>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Email</Text>
              <View style={styles.disabledInput}>
                <Text style={styles.disabledText}>{user?.email}</Text>
                <Ionicons name="lock-closed" size={16} color={farmSurfaceColors.mutedText} />
              </View>
              <Text style={styles.hint}>Email cannot be changed</Text>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Phone Number</Text>
              <TextInput
                style={styles.input}
                value={phone}
                onChangeText={phone => setDraft(current => ({ ...current, phone }))}
                accessibilityLabel="Phone number"
                editable={!loading}
                placeholder="Enter your phone number"
                placeholderTextColor={farmSurfaceColors.mutedText}
                keyboardType="phone-pad"
              />
            </View>
          </View>

          {/* Account Info Card */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons name="shield-checkmark" size={24} color={farmSurfaceColors.text} />
              <Text style={styles.cardTitle}>Account Information</Text>
            </View>

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Role</Text>
              <View style={styles.roleBadge}>
                <Text style={styles.roleText}>
                  {user?.role === 'owner' ? 'Farm Owner' :
                   user?.role === 'co-owner' ? 'Co-owner' :
                   user?.role === 'manager' ? 'Manager' :
                   user?.role === 'technician' ? 'Technician' :
                   user?.role === 'mechanic' ? 'Mechanic' :
                   user?.role === 'admin' ? 'Administrator' :
                   user?.role === 'buyer' ? 'Buyer' : 'Member'}
                </Text>
              </View>
            </View>

            {user?.joinedDate && (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Member Since</Text>
                <Text style={styles.infoValue}>
                  {new Date(user.joinedDate).toLocaleDateString('en-US', { 
                    year: 'numeric', 
                    month: 'long', 
                    day: 'numeric' 
                  })}
                </Text>
              </View>
            )}
          </View>

          {/* Save Button */}
          <TouchableOpacity 
            style={[styles.saveButton, saveDisabled && styles.saveButtonDisabled]}
            onPress={handleSave}
            accessibilityRole="button"
            disabled={saveDisabled}
          >
            {loading || uploading ? (
              <>
                <ActivityIndicator color={farmSurfaceColors.onPrimary} />
                <Text style={styles.saveButtonText}>
                  {uploading ? 'Uploading...' : 'Saving...'}
                </Text>
              </>
            ) : (
              <>
                <Ionicons name="checkmark-circle" size={22} color={farmSurfaceColors.onPrimary} />
                <Text style={styles.saveButtonText}>Save Changes</Text>
              </>
            )}
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  outerContainer: { flex: 1, backgroundColor: farmSurfaceColors.background },
  topSafeArea: { zIndex: 1 },
  container: { flex: 1, backgroundColor: farmSurfaceColors.background },
  scrollView: { flex: 1 },
  scrollContent: { 
    padding: Platform.OS === 'android' ? 18 : 20, paddingTop: FARM_HEADER_OVERLAP + (Platform.OS === 'android' ? 18 : 20),
    paddingBottom: Platform.OS === 'android' ? 36 : 40 
  },
  profileImageSection: { 
    alignItems: 'center', 
    marginBottom: Platform.OS === 'android' ? 28 : 30 
  },
  profileImageContainer: { 
    position: 'relative', 
    marginBottom: Platform.OS === 'android' ? 10 : 12 
  },
  profileImage: { 
    width: 120, 
    height: 120, 
    borderRadius: 60, 
    borderWidth: 4, 
    borderColor: farmSurfaceColors.border
  },
  profileImagePlaceholder: { 
    width: 120, 
    height: 120, 
    borderRadius: 60, 
    backgroundColor: farmSurfaceColors.inset,
    justifyContent: 'center', 
    alignItems: 'center', 
    borderWidth: 4, 
    borderColor: farmSurfaceColors.border
  },
  editIconContainer: { 
    position: 'absolute', 
    bottom: 0, 
    right: 0, 
    backgroundColor: farmSurfaceColors.primary,
    width: 40, 
    height: 40, 
    borderRadius: 20, 
    justifyContent: 'center', 
    alignItems: 'center', 
    borderWidth: 3, 
    borderColor: farmSurfaceColors.card
  },
  profileImageHint: { 
    fontSize: Platform.OS === 'android' ? 13 : 14, 
    color: farmSurfaceColors.secondaryText,
    textAlign: 'center' 
  },
  uploadingText: { 
    fontSize: Platform.OS === 'android' ? 11 : 12, 
    color: farmSurfaceColors.secondaryText,
    marginTop: 4, 
    fontStyle: 'italic' 
  },
  card: { 
    ...farmPageStyles.card,
    padding: Platform.OS === 'android' ? 18 : 20, 
    marginBottom: Platform.OS === 'android' ? 18 : 20, 
  },
  cardHeader: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    marginBottom: Platform.OS === 'android' ? 18 : 20, 
    paddingBottom: Platform.OS === 'android' ? 14 : 16, 
    borderBottomWidth: 1, 
    borderBottomColor: farmSurfaceColors.border
  },
  cardTitle: { 
    fontSize: Platform.OS === 'android' ? 17 : 18, 
    fontWeight: 'bold', 
    color: farmSurfaceColors.text,
    marginLeft: Platform.OS === 'android' ? 9 : 10 
  },
  inputGroup: { marginBottom: Platform.OS === 'android' ? 18 : 20 },
  label: { 
    fontSize: Platform.OS === 'android' ? 13 : 14, 
    fontWeight: '600', 
    color: farmSurfaceColors.text,
    marginBottom: Platform.OS === 'android' ? 7 : 8 
  },
  input: { 
    backgroundColor: farmSurfaceColors.background,
    borderWidth: 1, 
    borderColor: farmSurfaceColors.border,
    borderRadius: Platform.OS === 'android' ? 10 : 12, 
    paddingHorizontal: Platform.OS === 'android' ? 14 : 16, 
    paddingVertical: Platform.OS === 'android' ? 12 : 14, 
    fontSize: Platform.OS === 'android' ? 15 : 16, 
    color: farmSurfaceColors.text
  },
  disabledInput: { 
    backgroundColor: farmSurfaceColors.inset,
    borderWidth: 1, 
    borderColor: farmSurfaceColors.border,
    borderRadius: Platform.OS === 'android' ? 10 : 12, 
    paddingHorizontal: Platform.OS === 'android' ? 14 : 16, 
    paddingVertical: Platform.OS === 'android' ? 12 : 14, 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between' 
  },
  disabledText: { 
    flex: 1,
    marginRight: 8,
    fontSize: Platform.OS === 'android' ? 15 : 16, 
    color: farmSurfaceColors.secondaryText
  },
  hint: { 
    fontSize: Platform.OS === 'android' ? 11 : 12, 
    color: farmSurfaceColors.mutedText,
    marginTop: Platform.OS === 'android' ? 5 : 6, 
    fontStyle: 'italic' 
  },
  infoRow: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
    paddingVertical: Platform.OS === 'android' ? 10 : 12, 
    borderBottomWidth: 1, 
    borderBottomColor: farmSurfaceColors.border
  },
  infoLabel: { 
    fontSize: Platform.OS === 'android' ? 13 : 14, 
    fontWeight: '600', 
    color: farmSurfaceColors.secondaryText
  },
  infoValue: { 
    fontSize: Platform.OS === 'android' ? 13 : 14, 
    color: farmSurfaceColors.text,
    fontWeight: '500' 
  },
  roleBadge: { 
    backgroundColor: farmSurfaceColors.inset,
    paddingHorizontal: Platform.OS === 'android' ? 10 : 12, 
    paddingVertical: Platform.OS === 'android' ? 5 : 6, 
    borderRadius: Platform.OS === 'android' ? 7 : 8 
  },
  roleText: { 
    fontSize: Platform.OS === 'android' ? 11 : 12, 
    color: farmSurfaceColors.text,
    fontWeight: '600' 
  },
  saveButton: { 
    ...farmPageStyles.primaryButton,
    paddingVertical: Platform.OS === 'android' ? 14 : 16, 
    flexDirection: 'row', 
    gap: Platform.OS === 'android' ? 7 : 8, 
    marginTop: Platform.OS === 'android' ? 9 : 10 
  },
  saveButtonDisabled: { opacity: 0.6 },
  saveButtonText: { 
    ...farmPageStyles.primaryButtonText,
    fontSize: Platform.OS === 'android' ? 15 : 16, 
    fontWeight: '600', 
    marginLeft: Platform.OS === 'android' ? 7 : 8 
  },
});
