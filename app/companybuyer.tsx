import { FARM_HEADER_OVERLAP, farmEdgeStyles } from './components/FarmEdgeGradient';
// app/companybuyer.tsx - Buyer company details screen with edit support
import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, StatusBar, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { farmSurfaceColors } from '../constants/Colors';
import FarmPageHeader, { farmPageStyles } from './components/FarmPageHeader';
import ShrimpIcon from './components/icons/ShrimpIcon';

export default function CompanyBuyerScreen() {
  const router = useRouter();
  const { company, getCompanyLocationString, getCompanyLocationData } = useAuth();

  const locationData = getCompanyLocationData();
  const hasCoordinates = locationData && locationData.latitude !== 0 && locationData.longitude !== 0;

  const CompanyInfoCard = useMemo(() => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Ionicons name="business" size={24} color={farmSurfaceColors.secondaryText} />
        <Text style={styles.cardTitle}>Company Information</Text>
      </View>
      
      <View style={styles.infoGrid}>
        <InfoItem label="Company Name" value={company?.companyName || 'Not set'} />
        <InfoItem label="Location" value={getCompanyLocationString() || 'Not set'} />
        
        {/* Show Country if available */}
        {(company?.country || locationData?.country) && (
          <InfoItem 
            label="Country" 
            value={company?.country || locationData?.country || 'Not set'}
            icon="flag-outline"
          />
        )}
        
        <InfoItem label="Business Type" value={(company as any)?.businessType || 'Shrimp Buyer'} />
        <InfoItem 
          label="Company Size" 
          value={company?.businessSize ? 
            company.businessSize.charAt(0).toUpperCase() + company.businessSize.slice(1) + ' Operation' : 
            'Not set'
          } 
        />
        
        {/* Contact Info */}
        {(company as any)?.contactPhone && (
          <InfoItem 
            label="Contact Phone" 
            value={(company as any).contactPhone}
            icon="call-outline"
          />
        )}
      </View>

      {/* Location Status */}
      {hasCoordinates ? (
        <View style={styles.locationStatus}>
          <Ionicons name="checkmark-circle" size={16} color="#176747" />
          <Text style={styles.locationStatusText}>
            Location coordinates verified ({locationData?.latitude.toFixed(4)}, {locationData?.longitude.toFixed(4)})
          </Text>
        </View>
      ) : (
        <View style={[styles.locationStatus, styles.locationStatusWarning]}>
          <Ionicons name="warning-outline" size={16} color="#87560e" />
          <Text style={[styles.locationStatusText, { color: '#87560e' }]}>
            Location coordinates not set. Marketplace filtering may be limited.
          </Text>
        </View>
      )}
      
      {company?.description && (
        <View style={styles.descriptionContainer}>
          <Text style={styles.infoLabel}>Description</Text>
          <Text style={styles.description}>{company.description}</Text>
        </View>
      )}
    </View>
  ), [company, getCompanyLocationString, locationData, hasCoordinates]);

  return (
    <View style={styles.outerContainer}>
      <StatusBar barStyle="dark-content" />
      
      <SafeAreaView style={styles.topSafeArea} edges={['top', 'left', 'right']}>
        <FarmPageHeader title="Company Details" onBack={() => router.back()} backLabel="Go back" />
      </SafeAreaView>

      <View style={styles.container}>
        <ScrollView 
          style={[styles.scrollView, farmEdgeStyles.underHeaderScroll]}
          contentContainerStyle={styles.scrollContent} 
          showsVerticalScrollIndicator={false}
        >
        {CompanyInfoCard}
        
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="information-circle" size={24} color={farmSurfaceColors.secondaryText} />
            <Text style={styles.cardTitle}>Buyer Information</Text>
          </View>
          
          <View style={styles.infoBox}>
            <Ionicons name="cart" size={32} color={farmSurfaceColors.secondaryText} style={styles.infoBoxIcon} />
            <Text style={styles.infoBoxText}>
              As a buyer, you have access to monitor your suppliers and track their aquaculture operations in real-time.
            </Text>
          </View>

          <View style={styles.featuresList}>
            <FeatureItem icon="eye-outline" text="Monitor supplier operations" />
            <FeatureItem icon="stats-chart" text="Track harvest data" />
            <FeatureItem icon="water" text="View water quality metrics" />
            <FeatureItem icon="shrimp" text="Monitor feeding schedules" />
            <FeatureItem icon="location" text="Location-based marketplace filtering" />
          </View>
        </View>

        {/* Marketplace Quick Access */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="storefront" size={24} color={farmSurfaceColors.secondaryText} />
            <Text style={styles.cardTitle}>Marketplace</Text>
          </View>
          
          <Text style={styles.marketplaceDescription}>
            {company?.country 
              ? `Browse listings from suppliers in ${company.country}`
              : 'Set your country to see relevant marketplace listings'}
          </Text>

          <TouchableOpacity 
            style={styles.marketplaceButton} accessibilityRole="button"
            onPress={() => router.push('/marketplace')}
          >
            <Ionicons name="search" size={20} color={farmSurfaceColors.onPrimary} />
            <Text style={styles.marketplaceButtonText}>Browse Marketplace</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
      </View>
    </View>
  );
}

const InfoItem = React.memo(({ label, value, icon }: { label: string; value: string; icon?: string }) => (
  <View style={styles.infoItem}>
    <View style={styles.infoLabelRow}>
      {icon && <Ionicons name={icon as any} size={14} color={farmSurfaceColors.secondaryText} style={{ marginRight: 4 }} />}
      <Text style={styles.infoLabel}>{label}</Text>
    </View>
    <Text style={styles.infoValue}>{value}</Text>
  </View>
));
InfoItem.displayName = 'InfoItem';

const FeatureItem = React.memo(({ icon, text }: { icon: string; text: string }) => (
  <View style={styles.featureItem}>
    {icon === 'shrimp' ? (
      <ShrimpIcon size={20} color={farmSurfaceColors.secondaryText} />
    ) : (
      <Ionicons name={icon as any} size={20} color={farmSurfaceColors.secondaryText} />
    )}
    <Text style={styles.featureText}>{text}</Text>
  </View>
));
FeatureItem.displayName = 'FeatureItem';

const styles = StyleSheet.create({
  outerContainer: { flex: 1, backgroundColor: farmSurfaceColors.background },
  topSafeArea: { zIndex: 1 },
  container: { flex: 1, backgroundColor: farmSurfaceColors.background },
  scrollView: { flex: 1 },
  scrollContent: { padding: Platform.OS === 'android' ? 18 : 20, paddingTop: FARM_HEADER_OVERLAP + (Platform.OS === 'android' ? 18 : 20), paddingBottom: Platform.OS === 'android' ? 36 : 40 },

  // Cards
  card: { 
    ...farmPageStyles.card,
    padding: Platform.OS === 'android' ? 18 : 20, 
    marginBottom: Platform.OS === 'android' ? 18 : 20, 
  },
  cardHeader: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    marginBottom: Platform.OS === 'android' ? 18 : 20 
  },
  cardTitle: { 
    fontSize: Platform.OS === 'android' ? 17 : 18, 
    fontWeight: 'bold', 
    color: farmSurfaceColors.text,
    marginLeft: Platform.OS === 'android' ? 9 : 10, 
    flex: 1 
  },

  // Company Info
  infoGrid: { marginBottom: Platform.OS === 'android' ? 14 : 16 },
  infoItem: { marginBottom: Platform.OS === 'android' ? 14 : 16 },
  infoLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  infoLabel: { 
    fontSize: Platform.OS === 'android' ? 11 : 12, 
    fontWeight: '600', 
    color: farmSurfaceColors.secondaryText,
    textTransform: 'uppercase' 
  },
  infoValue: { 
    fontSize: Platform.OS === 'android' ? 15 : 16, 
    color: farmSurfaceColors.text,
    fontWeight: '500' 
  },
  
  // Location Status
  locationStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Platform.OS === 'android' ? 10 : 12,
    backgroundColor: farmSurfaceColors.inset,
    borderRadius: Platform.OS === 'android' ? 7 : 8,
    marginBottom: Platform.OS === 'android' ? 10 : 12,
    borderWidth: 1,
    borderColor: farmSurfaceColors.border,
  },
  locationStatusWarning: {
    backgroundColor: '#FFF9E6',
    borderColor: '#FFE4A3',
  },
  locationStatusText: {
    fontSize: Platform.OS === 'android' ? 11 : 12,
    color: '#176747',
    marginLeft: Platform.OS === 'android' ? 7 : 8,
    flex: 1,
  },

  descriptionContainer: { 
    marginTop: Platform.OS === 'android' ? 7 : 8, 
    paddingTop: Platform.OS === 'android' ? 14 : 16, 
    borderTopWidth: 1, 
    borderTopColor: farmSurfaceColors.border
  },
  description: { 
    fontSize: Platform.OS === 'android' ? 13 : 14, 
    color: farmSurfaceColors.text,
    lineHeight: Platform.OS === 'android' ? 18 : 20 
  },

  // Info Box
  infoBox: {
    backgroundColor: farmSurfaceColors.inset,
    borderRadius: Platform.OS === 'android' ? 10 : 12,
    padding: Platform.OS === 'android' ? 14 : 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Platform.OS === 'android' ? 14 : 16,
    borderWidth: 1,
    borderColor: farmSurfaceColors.border,
  },
  infoBoxIcon: {
    marginRight: Platform.OS === 'android' ? 10 : 12,
  },
  infoBoxText: {
    flex: 1,
    fontSize: Platform.OS === 'android' ? 13 : 14,
    color: farmSurfaceColors.secondaryText,
    lineHeight: Platform.OS === 'android' ? 18 : 20,
  },

  // Features List
  featuresList: {
    marginTop: Platform.OS === 'android' ? 7 : 8,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Platform.OS === 'android' ? 10 : 12,
    paddingHorizontal: Platform.OS === 'android' ? 14 : 16,
    backgroundColor: farmSurfaceColors.background,
    borderRadius: Platform.OS === 'android' ? 7 : 8,
    marginBottom: Platform.OS === 'android' ? 7 : 8,
  },
  featureText: {
    fontSize: Platform.OS === 'android' ? 13 : 14,
    color: farmSurfaceColors.text,
    marginLeft: Platform.OS === 'android' ? 10 : 12,
    fontWeight: '500',
  },

  // Marketplace Section
  marketplaceDescription: {
    fontSize: Platform.OS === 'android' ? 13 : 14,
    color: farmSurfaceColors.secondaryText,
    marginBottom: Platform.OS === 'android' ? 14 : 16,
    lineHeight: Platform.OS === 'android' ? 18 : 20,
  },
  marketplaceButton: {
    ...farmPageStyles.primaryButton,
    flexDirection: 'row',
    paddingVertical: Platform.OS === 'android' ? 12 : 14,
    paddingHorizontal: Platform.OS === 'android' ? 18 : 20,
  },
  marketplaceButtonText: {
    ...farmPageStyles.primaryButtonText,
    fontSize: Platform.OS === 'android' ? 15 : 16,
    fontWeight: '600',
    marginLeft: Platform.OS === 'android' ? 7 : 8,
  },
});
