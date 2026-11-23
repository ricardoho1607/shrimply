import { AppAlert as Alert } from '../components/alerts/appAlert';
// app/company-setup.tsx - Fixed to save location with coordinates
// app/company-setup.tsx - Fixed to save location with coordinates
import { useState, useCallback } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, SafeAreaView, ScrollView, ActivityIndicator, Switch, Platform } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useAuth } from '../context/AuthContext';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import * as Location from 'expo-location';
import { syncPublicCompanyProfile } from './utils/publicCompanyProfile';
import { googlePlacesService } from './services/googlePlacesService';
import { LocationAutocompleteInput } from './components/LocationAutocompleteInput';
import { getSystemTimeZone, resolveFarmTimeZone } from '../shared/farmDate';
import { farmSurfaceColors } from '../constants/Colors';
import { farmPageStyles } from './components/FarmPageHeader';

interface CompanyData {
  companyName: string;
  primaryLocation: string;
  farmType: string;
  businessSize: 'small' | 'medium' | 'large' | 'enterprise' | '';
  description: string;
  contactPhone: string;
  isPublicProfile: boolean;
}

interface LocationCoordinates {
  address: string;
  latitude: number;
  longitude: number;
  city: string;
  state: string;
  country: string;
  placeId?: string;
}

export default function CompanySetupScreen() {
  const { company, completeCompanySetup, loading, signOut } = useAuth();
  const params = useLocalSearchParams();
  const router = useRouter();
  const isEditMode = params.edit === 'true';

  const [formData, setFormData] = useState<CompanyData>({
    companyName: '',
    primaryLocation: '',
    farmType: '',
    businessSize: 'medium',
    description: '',
    contactPhone: '',
    isPublicProfile: false,
  });

  const [locationCoordinates, setLocationCoordinates] = useState<LocationCoordinates | null>(null);
  const [gettingLocation, setGettingLocation] = useState(false);

  // Prefill form in edit mode
  const [draftInputs1, setDraftInputs1] = useState<readonly unknown[] | null>(null);
  const nextDraftInputs1 = [isEditMode, company];
  if (!draftInputs1 || nextDraftInputs1.some((value, index) => !Object.is(value, draftInputs1[index]))) {
    setDraftInputs1(nextDraftInputs1);
    (() => {
    if (isEditMode && company) {
      setFormData({
        companyName: company.companyName,
        primaryLocation: typeof company.primaryLocation === 'string' ? company.primaryLocation : company.primaryLocation?.address || '',
        farmType: company.farmType,
        businessSize: company.businessSize,
        description: company.description,
        contactPhone: company.contactPhone,
        isPublicProfile: company.isPublicProfile,
      });

      // If editing and location is already an object, preserve coordinates
      if (company.primaryLocation && typeof company.primaryLocation !== 'string') {
        setLocationCoordinates({
          address: company.primaryLocation.address,
          latitude: company.primaryLocation.latitude,
          longitude: company.primaryLocation.longitude,
          city: company.primaryLocation.city || '',
          state: company.primaryLocation.state || '',
          country: company.primaryLocation.country || '',
          placeId: company.primaryLocation.placeId,
        });
      }
    }

    })();
  }

  const updateForm = useCallback(
    (key: keyof CompanyData, value: any) => setFormData(prev => ({ ...prev, [key]: value })),
    []
  );

  const handleSignOut = useCallback(async () => {
    try {
      await signOut();
      router.replace('/auth');
    } catch {
      Alert.alert('Error', 'Failed to logout');
    }
  }, [router, signOut]);

  // Get current location coordinates
  const getCurrentLocation = async () => {
    try {
      setGettingLocation(true);
      
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Please allow location access to use this feature.');
        setGettingLocation(false);
        return;
      }

      const location = await Location.getCurrentPositionAsync({});
      
      // Get address from coordinates (reverse geocoding)
      const addresses = await Location.reverseGeocodeAsync({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });

      if (addresses && addresses.length > 0) {
        const address = addresses[0];
        const addressString = [
          address.street,
          address.city,
          address.region,
          address.country
        ].filter(Boolean).join(', ');

        setFormData(prev => ({ ...prev, primaryLocation: addressString }));
        setLocationCoordinates({
          address: addressString,
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          city: address.city || '',
          state: address.region || '',
          country: address.country || '',
        });

        Alert.alert('Success', 'Location detected successfully!');
      }
    } catch (error) {
      console.error('Error getting location:', error);
      Alert.alert('Error', 'Failed to get your current location. Please enter it manually.');
    } finally {
      setGettingLocation(false);
    }
  };

  const validateForm = useCallback(() => {
    if (!formData.companyName.trim()) return Alert.alert('Error', 'Company name is required'), false;
    if (!formData.primaryLocation.trim()) return Alert.alert('Error', 'Primary location is required'), false;
    if (!locationCoordinates) return Alert.alert('Error', 'Select a location from the suggestions or use your current location.'), false;
    return true;
  }, [formData, locationCoordinates]);

  async function saveCompanyData(locationData: LocationCoordinates | string) {
    try {
      const timeZone = typeof locationData === 'object'
        ? await googlePlacesService.getTimeZone(locationData.latitude, locationData.longitude)
          .catch(() => resolveFarmTimeZone(company?.timeZone, getSystemTimeZone()))
        : resolveFarmTimeZone(company?.timeZone, getSystemTimeZone());
      // Clean location data to remove undefined fields
      let cleanedLocationData: LocationCoordinates | string;
      let country = '';  // ADD THIS LINE
      
      if (typeof locationData === 'object' && locationData !== null) {
        cleanedLocationData = {
          address: locationData.address,
          latitude: locationData.latitude,
          longitude: locationData.longitude,
          city: locationData.city,
          state: locationData.state,
          country: locationData.country,
          ...(locationData.placeId ? { placeId: locationData.placeId } : {}),
        };
        country = locationData.country;  // ADD THIS LINE
      } else {
        cleanedLocationData = locationData;
      }

      if (isEditMode && company) {
        // Update existing company
        const companyUpdate = {
          companyName: formData.companyName,
          primaryLocation: cleanedLocationData,
          country: country || company.country || '',  
          farmType: formData.farmType,
          businessSize: formData.businessSize,
          description: formData.description,
          contactPhone: formData.contactPhone,
          isPublicProfile: formData.isPublicProfile,
          timeZone,
        };
        await updateDoc(doc(db, 'companies', company.id), companyUpdate);
        await syncPublicCompanyProfile(company.id, companyUpdate);
        Alert.alert('Success!', 'Company information updated successfully!');
        router.back();
        return;
      }

      // Normal setup flow
      await completeCompanySetup({
        companyName: formData.companyName,
        primaryLocation: cleanedLocationData,
        country: country, 
        farmType: formData.farmType,
        businessSize: formData.businessSize as 'small' | 'medium' | 'large' | 'enterprise',
        description: formData.description,
        contactPhone: formData.contactPhone,
        isPublicProfile: formData.isPublicProfile,
        timeZone,
      });

      Alert.alert(
        'Success!',
        'Your company has been set up successfully. You can now start managing your ponds!',
        [{ text: 'Get Started', onPress: () => router.push('/companydetails') }]
      );
    } catch (error: any) {
      throw error;
    }
  }

  const handleSetupComplete = useCallback(async () => {
    if (!validateForm()) return;

    try {
      if (!locationCoordinates) return;
      await saveCompanyData({
        address: formData.primaryLocation,
        latitude: locationCoordinates.latitude,
        longitude: locationCoordinates.longitude,
        city: locationCoordinates.city,
        state: locationCoordinates.state,
        country: locationCoordinates.country,
        placeId: locationCoordinates.placeId,
      });
    } catch (error: any) {
      console.error('Company setup failed:', error);
      Alert.alert('Error', 'Failed to set up your company. Please try again.');
    }
  }, [completeCompanySetup, formData, validateForm, isEditMode, company, router, locationCoordinates]);

  ;

  const renderInput = useCallback(
    (
      label: string,
      key: keyof CompanyData,
      placeholder: string,
      multiline = false,
      keyboardType: 'default' | 'phone-pad' = 'default'
    ) => (
      <View style={styles.inputContainer}>
        <View style={styles.inputLabelRow}>
          <Text style={styles.inputLabel}>{label}</Text>
          {key === 'primaryLocation' && (
            <TouchableOpacity 
              style={styles.locationButton} accessibilityRole="button"
              onPress={getCurrentLocation}
              disabled={gettingLocation}
            >
              {gettingLocation ? (
                <ActivityIndicator size="small" color={farmSurfaceColors.text} />
              ) : (
                <>
                  <Ionicons name="location" size={16} color={farmSurfaceColors.text} />
                  <Text style={styles.locationButtonText}>Use Current</Text>
                </>
              )}
            </TouchableOpacity>
          )}
        </View>
        <TextInput
          style={[styles.input, multiline && styles.multilineInput]}
          placeholder={placeholder}
          accessibilityLabel={label}
          value={formData[key] as string}
          onChangeText={value => {
            updateForm(key, value);
            // Clear coordinates if manually editing location
            if (key === 'primaryLocation') {
              setLocationCoordinates(null);
            }
          }}
          placeholderTextColor={farmSurfaceColors.mutedText}
          multiline={multiline}
          numberOfLines={multiline ? 3 : 1}
          keyboardType={keyboardType}
        />
        {key === 'primaryLocation' && locationCoordinates && (
          <View style={styles.coordinatesInfo}>
            <Ionicons name="checkmark-circle" size={14} color="#176747" />
            <Text style={styles.coordinatesText}>
              Coordinates: {locationCoordinates.latitude.toFixed(6)}, {locationCoordinates.longitude.toFixed(6)}
            </Text>
          </View>
        )}
      </View>
    ),
    [formData, updateForm, gettingLocation, locationCoordinates]
  );

  if (isEditMode && !company) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: farmSurfaceColors.background }}>
        <ActivityIndicator size="large" color={farmSurfaceColors.text} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <View style={styles.headerIcon}>
            <Ionicons name="business-outline" size={32} color={farmSurfaceColors.text} />
          </View>
          <Text style={styles.title}>{isEditMode ? 'Edit Company Information' : 'Set Up Your Company'}</Text>
          <Text style={styles.subtitle}>
            {isEditMode ? 'Update your aquaculture business profile' : "Let's get your aquaculture business profile ready"}
          </Text>
          {!isEditMode && (
            <TouchableOpacity style={styles.logoutButton} accessibilityRole="button" onPress={handleSignOut}>
              <Ionicons name="log-out-outline" size={18} color={farmSurfaceColors.danger} />
              <Text style={styles.logoutButtonText}>Logout</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.form}>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Company Information</Text>
            {renderInput('Company/Farm Name *', 'companyName', 'e.g., Blue Ocean Shrimp Farm')}
            <LocationAutocompleteInput
              label="Primary Location *"
              placeholder="Type a city or country"
              value={formData.primaryLocation}
              selectedLocation={locationCoordinates}
              onChangeText={value => {
                updateForm('primaryLocation', value);
                setLocationCoordinates(null);
              }}
              onSelectLocation={location => {
                updateForm('primaryLocation', location.address);
                setLocationCoordinates({
                  ...location,
                  city: location.city || '',
                  state: location.state || '',
                  country: location.country || '',
                });
              }}
              onUseCurrentLocation={getCurrentLocation}
              gettingCurrentLocation={gettingLocation}
              useCurrentLabel="Use Current"
              coordinatesLabel="Coordinates"
              searchFailedMessage="Could not search locations. Please try again."
              noResultsMessage="No matching cities found."
            />
            {renderInput('Farm Specialization', 'farmType', 'e.g., Vannamei Shrimp, Intensive Culture')}
            {renderInput('Description', 'description', 'Brief description of your operation (optional)', true)}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Contact & Visibility</Text>
            {renderInput('Contact Phone', 'contactPhone', 'Your business contact number', false, 'phone-pad')}
            <View style={styles.switchContainer}>
              <View style={styles.switchInfo}>
                <Text style={styles.switchLabel}>Public Profile</Text>
                <Text style={styles.switchDescription}>
                  Allow shrimp buyers to discover and contact your farm
                </Text>
              </View>
              <Switch
                value={formData.isPublicProfile}
                onValueChange={value => updateForm('isPublicProfile', value)}
                trackColor={{ false: farmSurfaceColors.border, true: farmSurfaceColors.secondaryText }}
                thumbColor={formData.isPublicProfile ? farmSurfaceColors.primary : farmSurfaceColors.card}
              />
            </View>
          </View>

          <TouchableOpacity
            style={[styles.setupButton, (loading || gettingLocation) && styles.setupButtonDisabled]}
            onPress={handleSetupComplete}
            accessibilityRole="button"
            disabled={loading || gettingLocation}
          >
            {(loading || gettingLocation) ? (
              <ActivityIndicator color={farmSurfaceColors.onPrimary} size="small" />
            ) : (
              <>
                <Ionicons name="rocket-outline" size={20} color={farmSurfaceColors.onPrimary} />
                <Text style={styles.setupButtonText}>
                  {isEditMode ? 'Save Changes' : 'Complete Setup'}
                </Text>
              </>
            )}
          </TouchableOpacity>

          <Text style={styles.disclaimer}>
            You can modify these settings anytime from your profile
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: farmSurfaceColors.background,
  },
  scrollContent: {
    padding: Platform.OS === 'android' ? 18 : 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: Platform.OS === 'android' ? 28 : 32,
  },
  headerIcon: {
    width: Platform.OS === 'android' ? 76 : 80,
    height: Platform.OS === 'android' ? 76 : 80,
    borderRadius: Platform.OS === 'android' ? 38 : 40,
    backgroundColor: farmSurfaceColors.inset,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Platform.OS === 'android' ? 14 : 16,
  },
  title: {
    fontSize: Platform.OS === 'android' ? 26 : 28,
    fontWeight: 'bold',
    color: farmSurfaceColors.text,
    marginBottom: Platform.OS === 'android' ? 7 : 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: Platform.OS === 'android' ? 15 : 16,
    color: farmSurfaceColors.secondaryText,
    textAlign: 'center',
    paddingHorizontal: Platform.OS === 'android' ? 18 : 20,
    lineHeight: Platform.OS === 'android' ? 20 : 22,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: Platform.OS === 'android' ? 12 : 14,
    paddingVertical: Platform.OS === 'android' ? 8 : 9,
    paddingHorizontal: Platform.OS === 'android' ? 12 : 14,
    borderRadius: Platform.OS === 'android' ? 10 : 12,
    borderWidth: 1,
    borderColor: '#FECDCA',
    backgroundColor: '#FEF3F2',
  },
  logoutButtonText: {
    color: farmSurfaceColors.danger,
    fontSize: Platform.OS === 'android' ? 13 : 14,
    fontWeight: '700',
  },
  form: {
    gap: Platform.OS === 'android' ? 22 : 24,
  },
  section: {
    ...farmPageStyles.card,
    padding: 16,
    gap: Platform.OS === 'android' ? 14 : 16,
  },
  sectionTitle: {
    fontSize: Platform.OS === 'android' ? 18 : 20,
    fontWeight: '600',
    color: farmSurfaceColors.text,
    marginBottom: 4,
  },
  sectionDescription: {
    fontSize: Platform.OS === 'android' ? 13 : 14,
    color: farmSurfaceColors.mutedText,
    marginBottom: Platform.OS === 'android' ? 7 : 8,
    lineHeight: Platform.OS === 'android' ? 18 : 20,
  },
  inputContainer: {
    gap: Platform.OS === 'android' ? 7 : 8,
  },
  inputLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  inputLabel: {
    fontSize: Platform.OS === 'android' ? 14 : 15,
    fontWeight: '500',
    color: farmSurfaceColors.secondaryText,
  },
  locationButton: {
    ...farmPageStyles.secondaryButton,
    flexDirection: 'row',
    gap: 4,
    paddingHorizontal: Platform.OS === 'android' ? 10 : 12,
    paddingVertical: Platform.OS === 'android' ? 5 : 6,
    backgroundColor: farmSurfaceColors.inset,
  },
  locationButtonText: {
    fontSize: Platform.OS === 'android' ? 11 : 12,
    fontWeight: '600',
    color: farmSurfaceColors.text,
  },
  input: {
    backgroundColor: farmSurfaceColors.card,
    borderWidth: 1,
    borderColor: farmSurfaceColors.border,
    borderRadius: Platform.OS === 'android' ? 10 : 12,
    padding: Platform.OS === 'android' ? 14 : 16,
    fontSize: Platform.OS === 'android' ? 15 : 16,
    color: farmSurfaceColors.text,
  },
  multilineInput: {
    height: Platform.OS === 'android' ? 90 : 100,
    textAlignVertical: 'top',
  },
  coordinatesInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Platform.OS === 'android' ? 5 : 6,
    paddingHorizontal: Platform.OS === 'android' ? 10 : 12,
    paddingVertical: Platform.OS === 'android' ? 7 : 8,
    backgroundColor: '#f0fdf4',
    borderRadius: Platform.OS === 'android' ? 7 : 8,
  },
  coordinatesText: {
    fontSize: Platform.OS === 'android' ? 11 : 12,
    color: '#15803d',
    fontWeight: '500',
  },
  sizeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Platform.OS === 'android' ? 14 : 16,
    backgroundColor: farmSurfaceColors.card,
    borderWidth: 2,
    borderColor: farmSurfaceColors.border,
    borderRadius: Platform.OS === 'android' ? 10 : 12,
    marginBottom: Platform.OS === 'android' ? 10 : 12,
  },
  sizeOptionSelected: {
    borderColor: farmSurfaceColors.primary,
    backgroundColor: farmSurfaceColors.selected,
  },
  sizeOptionContent: {
    flex: 1,
  },
  sizeOptionTitle: {
    fontSize: Platform.OS === 'android' ? 15 : 16,
    fontWeight: '600',
    color: farmSurfaceColors.text,
    marginBottom: 4,
  },
  sizeOptionTitleSelected: {
    color: farmSurfaceColors.text,
  },
  sizeOptionDescription: {
    fontSize: Platform.OS === 'android' ? 13 : 14,
    color: farmSurfaceColors.mutedText,
  },
  sizeOptionDescriptionSelected: {
    color: farmSurfaceColors.secondaryText,
  },
  radioButton: {
    width: Platform.OS === 'android' ? 22 : 24,
    height: Platform.OS === 'android' ? 22 : 24,
    borderRadius: Platform.OS === 'android' ? 11 : 12,
    borderWidth: 2,
    borderColor: farmSurfaceColors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioButtonSelected: {
    backgroundColor: farmSurfaceColors.primary,
    borderColor: farmSurfaceColors.primary,
  },
  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Platform.OS === 'android' ? 14 : 16,
    backgroundColor: farmSurfaceColors.card,
    borderRadius: Platform.OS === 'android' ? 10 : 12,
    borderWidth: 1,
    borderColor: farmSurfaceColors.border,
  },
  switchInfo: {
    flex: 1,
    marginRight: Platform.OS === 'android' ? 14 : 16,
  },
  switchLabel: {
    fontSize: Platform.OS === 'android' ? 15 : 16,
    fontWeight: '500',
    color: farmSurfaceColors.text,
    marginBottom: 4,
  },
  switchDescription: {
    fontSize: Platform.OS === 'android' ? 13 : 14,
    color: farmSurfaceColors.mutedText,
    lineHeight: Platform.OS === 'android' ? 18 : 20,
  },
  setupButton: {
    ...farmPageStyles.primaryButton,
    flexDirection: 'row',
    gap: Platform.OS === 'android' ? 7 : 8,
    padding: Platform.OS === 'android' ? 16 : 18,
    marginTop: Platform.OS === 'android' ? 7 : 8,
  },
  setupButtonDisabled: {
    opacity: 0.6,
  },
  setupButtonText: {
    ...farmPageStyles.primaryButtonText,
    fontSize: Platform.OS === 'android' ? 17 : 18,
    fontWeight: '600',
  },
  disclaimer: {
    fontSize: Platform.OS === 'android' ? 12 : 13,
    color: farmSurfaceColors.mutedText,
    textAlign: 'center',
    fontStyle: 'italic',
  },
});
