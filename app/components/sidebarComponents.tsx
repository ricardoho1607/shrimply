import FarmEdgeGradient, { farmEdgeStyles } from './FarmEdgeGradient';
import { AppAlert as Alert } from '../../components/alerts/appAlert';
import { ADAPTIVE_SOPS_ENABLED } from "../services/sopFeature";
import {sopCopy} from '../../shared/sop/copy';
// app/components/SidebarComponents.tsx
import Ionicons from '@expo/vector-icons/Ionicons';
import { usePathname, useRouter, type Href } from 'expo-router';
import React, { useRef } from 'react';
import { ActivityIndicator, Image, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { farmSurfaceColors } from '../../constants/Colors';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useSidebar } from '../../context/sidebarContext';
import { usePondAlerts } from '../hooks/usePondAlerts';
import { hasFarmPermission } from '../../shared/permissions';
import { getProfileDisplayName } from '../../shared/userProfile';
import { consultantText } from '../../shared/consultantCopy';
import { feedCalculatorCopy } from '../../shared/feedCalculatorI18n';
import DashboardIcon, { type DashboardIconName } from './icons/DashboardIcon';

const DASHBOARD_ICON_NAMES: Record<string, DashboardIconName> = {
  consultants: 'consultants', home: 'home', 'orson-ai': 'orson-ai',
  'harvest-projections': 'harvest-projections', notifications: 'notifications', finance: 'finance', reports: 'reports',
  'financial-reports': 'financial-reports', 'sampling-reports': 'sampling-reports', 'daily-operations': 'daily-operations',
  'cycle-reports': 'cycle-reports', inventory: 'inventory', 'feeds-additives': 'feeds-additives',
  'treatment-mixes': 'treatment-mixes', assets: 'assets', settings: 'settings', logout: 'logout',
};

const DRAWER_ICON_NAMES: Partial<Record<string, DashboardIconName>> = {
  'construct-outline': 'tools',
  'calculator-outline': 'calculator',
  'document-text-outline': 'document',
  'checkmark-circle-outline': 'completed-task',
  business: 'company-details',
};

interface MenuButtonProps {
  icon: string;
  text: string;
  onPress: () => void;
  color?: string;
  active?: boolean;
  disabled?: boolean;
  loading?: boolean;
  badge?: number;
  drawer?: boolean;
  expanded?: boolean;
}

export const MenuButton = ({ icon, text, onPress, color = '#0d2137', active = false, disabled = false, loading = false, badge, drawer = false, expanded }: MenuButtonProps) => {
  const dashboardIconName = (drawer ? DRAWER_ICON_NAMES[icon] : undefined) ?? DASHBOARD_ICON_NAMES[icon];
  const foreground = drawer && icon !== 'logout' ? (active ? '#0d2137' : '#425a6c') : color;
  const iconColor = disabled ? '#dbe7df' : foreground;
  const iconSize = drawer ? 19 : 22;

  return (
    <TouchableOpacity
      style={[
        drawer ? styles.drawerItem : styles.menuItem,
        active && (drawer ? styles.drawerActiveItem : styles.activeMenuItem),
        disabled && styles.disabledMenuItem,
      ]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={badge ? `${text} (${badge})` : text}
      aria-current={drawer && active ? 'page' : undefined}
      aria-expanded={expanded}
    >
      <View style={styles.menuIconContainer}>
        {dashboardIconName ? (
          <DashboardIcon name={dashboardIconName} size={iconSize} color={iconColor} strokeWidth={drawer ? 2.25 : undefined} />
        ) : (
          <Ionicons name={icon as any} size={iconSize} color={iconColor} />
        )}
        {badge !== undefined && badge > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{badge}</Text>
          </View>
        )}
      </View>
      <Text style={[drawer ? styles.drawerText : styles.menuText, { color: disabled ? '#dbe7df' : (active ? '#0d2137' : foreground) }, drawer && active && styles.drawerActiveText]}>
        {text}
      </Text>
      {loading && <ActivityIndicator size="small" color="#dce8f2" />}
      {expanded !== undefined && <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={15} color={foreground} />}
    </TouchableOpacity>
  );
};

const drawerSections = {
  en: { management: 'Management', services: 'App services', business: 'Business' },
  id: { management: 'Manajemen', services: 'Layanan aplikasi', business: 'Bisnis' },
  th: { management: 'การจัดการ', services: 'บริการในแอป', business: 'ธุรกิจ' },
  vi: { management: 'Quản lý', services: 'Dịch vụ ứng dụng', business: 'Kinh doanh' },
  zh: { management: '管理', services: '应用服务', business: '业务' },
};

function DrawerHeader({ closeLabel, onClose }: { closeLabel: string; onClose: () => void }) {
  return (
    <View style={styles.drawerHeading}>
      <Image
        source={require('../../assets/images/shrimply-drawer-logo.png')}
        style={styles.drawerLogo}
        resizeMode="contain"
        accessible
        accessibilityLabel="Shrimply"
      />
      <TouchableOpacity accessibilityRole="button" accessibilityLabel={closeLabel} style={styles.drawerClose} onPress={onClose}>
        <Ionicons name="close-outline" size={21} color="#425a6c" />
      </TouchableOpacity>
    </View>
  );
}

function DrawerMenuItem(props: MenuButtonProps) {
  return <MenuButton {...props} drawer />;
}

function ToolsMenu({ drawer, onOpenCalculator }: { drawer?: boolean; onOpenCalculator: () => void }) {
  const { currentLanguage } = useLanguage();
  const copy = feedCalculatorCopy[currentLanguage];
  const calculatorActive = usePathname() === '/feed-calculator';
  const { expandedSubmenu, toggleSubmenu } = useSidebar();
  const expanded = expandedSubmenu === 'tools';

  return (
    <>
      <MenuButton icon="construct-outline" text={copy.tools} drawer={drawer} expanded={expanded} onPress={() => toggleSubmenu('tools')} />
      {expanded && (
        <View style={drawer ? styles.drawerSubmenu : styles.submenuContainer}>
          <MenuButton icon="calculator-outline" text={copy.title} drawer={drawer} active={calculatorActive} onPress={onOpenCalculator} />
        </View>
      )}
    </>
  );
}

function useDrawerNavigation() {
  const router = useRouter();
  const { closeSidebarForNavigation } = useSidebar();
  return (route: Href) => {
    closeSidebarForNavigation();
    router.navigate(route);
  };
}

function DrawerFooter({ bottomInset, name, image, companyName }: {
  bottomInset: number;
  name: string;
  image?: string;
  companyName?: string;
}) {
  const navigateAndClose = useDrawerNavigation();
  const { t } = useLanguage();

  return (
    <View style={[styles.drawerFooter, { paddingBottom: Math.max(bottomInset, 10) }]}>
      <FarmEdgeGradient direction="up" color={farmSurfaceColors.card} style={farmEdgeStyles.aboveFooter} />
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={companyName ? `${name}, ${companyName}` : name}
        accessibilityHint={t.nav.settings}
        onPress={() => navigateAndClose('/settings')}
        style={styles.drawerProfile}
      >
        {image ? <Image source={{ uri: image }} style={styles.drawerAvatar} /> : (
          <View style={styles.drawerAvatar}>
            <Text style={styles.drawerInitial}>{Array.from(name.trim())[0]?.toUpperCase()}</Text>
          </View>
        )}
        <View style={styles.drawerFooterCopy}>
          <Text style={styles.drawerProfileName} numberOfLines={1}>{name}</Text>
          {companyName ? <Text style={styles.drawerProfileMeta} numberOfLines={1}>{companyName}</Text> : null}
        </View>
        <Ionicons name="chevron-up" size={14} color="#425a6c" />
      </TouchableOpacity>
    </View>
  );
}

export const RegularSidebar: React.FC = () => {
  const scrollViewRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const scrollPositionRef = useRef(0);
  const insets = useSafeAreaInsets();

  const navigateAndClose = useDrawerNavigation();
  const { user, company } = useAuth();
  const { t, currentLanguage } = useLanguage();
  const { sidebarVisible, setSidebarVisible, expandedSubmenu, toggleSubmenu } = useSidebar();
  const { unreadCount } = usePondAlerts(sidebarVisible);
  const reportsExpanded = expandedSubmenu === 'reports';
  const inventoryExpanded = expandedSubmenu === 'inventory';

  const hasFinanceAccess = hasFarmPermission(user, 'viewFinance', company?.ownerId);
  const canViewReports = hasFarmPermission(user, 'viewReports', company?.ownerId);
  const canUseOrson = hasFarmPermission(user, 'useOrson', company?.ownerId);

  const sections = drawerSections[currentLanguage];

  return (
    <View style={[styles.sidebar, { paddingTop: insets.top }]}>
      <ScrollView
        ref={scrollViewRef}
        style={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.drawerContent}
        onScroll={(event) => {
          scrollPositionRef.current = event.nativeEvent.contentOffset.y;
        }}
        scrollEventThrottle={16}
        onContentSizeChange={() => {
          if (scrollViewRef.current && scrollPositionRef.current > 0) {
            scrollViewRef.current.scrollTo({ y: scrollPositionRef.current, animated: false });
          }
        }}
      >
        <DrawerHeader closeLabel={t.actions.cancel} onClose={() => setSidebarVisible(false)} />
        <Text style={[styles.drawerSection, styles.drawerFirstSection]}>{sections.services}</Text>
        {ADAPTIVE_SOPS_ENABLED && <DrawerMenuItem icon="document-text-outline" text={sopCopy(currentLanguage).sops} onPress={() => navigateAndClose('/sops')} />}
        {ADAPTIVE_SOPS_ENABLED && <DrawerMenuItem icon="checkmark-circle-outline" text={sopCopy(currentLanguage).todo} onPress={() => navigateAndClose('/todo')} />}
        {canUseOrson && <DrawerMenuItem icon="orson-ai" text={t.sidebar.aiAssistant} onPress={() => navigateAndClose('/AIChat')} />}
        {canUseOrson && hasFinanceAccess && <DrawerMenuItem icon="harvest-projections" text={t.financialReports?.harvestProjection || 'Harvest Projections'} onPress={() => navigateAndClose('/harvest-projection')} />}
        <DrawerMenuItem icon="notifications" badge={unreadCount} text={t.sidebar.notifications} onPress={() => navigateAndClose('/notifications')} />
        <DrawerMenuItem icon="consultants" text={consultantText('Consultant workspace', currentLanguage)} onPress={() => navigateAndClose('/consultants')} />
        <ToolsMenu drawer onOpenCalculator={() => navigateAndClose('/feed-calculator')} />

        <Text style={styles.drawerSection}>{sections.business}</Text>
        {hasFinanceAccess && <DrawerMenuItem icon="finance" text={t.sidebar.finance} onPress={() => navigateAndClose('/finance')} />}
        {canViewReports && (
          <>
            <DrawerMenuItem icon="reports" text={t.sidebar.reports} onPress={() => toggleSubmenu('reports')} expanded={reportsExpanded} />
            {reportsExpanded && (
              <View style={styles.drawerSubmenu}>
                {hasFinanceAccess && <DrawerMenuItem icon="financial-reports" text={t.sidebar.financialReports} onPress={() => navigateAndClose('/financial-reports')} />}
                <DrawerMenuItem icon="sampling-reports" text={t.sidebar.shrimpReports} onPress={() => navigateAndClose('/shrimp-reports')} />
                <DrawerMenuItem icon="daily-operations" text={t.dailyOperationsReports.menuLabel} onPress={() => navigateAndClose('/daily-operations-report')} />
                {hasFinanceAccess && <DrawerMenuItem icon="cycle-reports" text={t.sidebar.cycleReports} onPress={() => navigateAndClose('/cycle-report')} />}
              </View>
            )}
          </>
        )}
        <DrawerMenuItem icon="inventory" text={t.sidebar.inventory} onPress={() => toggleSubmenu('inventory')} expanded={inventoryExpanded} />
        {inventoryExpanded && (
          <View style={styles.drawerSubmenu}>
            {user?.role !== 'mechanic' && <DrawerMenuItem icon="feeds-additives" text={t.sidebar.feedsAdditives} onPress={() => navigateAndClose('/inventory/feedAdditives')} />}
            <DrawerMenuItem icon="assets" text={t.sidebar.assets} onPress={() => navigateAndClose('/inventory/assetInventory')} />
          </View>
        )}
      </ScrollView>

      <DrawerFooter
        bottomInset={insets.bottom}
        name={getProfileDisplayName(user) || t.nav.profile}
        image={user?.profileImage}
        companyName={company?.companyName}
      />
    </View>
  );
};

export const BuyerSidebar: React.FC = () => {
  const navigateAndClose = useDrawerNavigation();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { user, company } = useAuth();
  const { t, currentLanguage } = useLanguage();
  const { setSidebarVisible } = useSidebar();

  return (
    <View style={[styles.sidebar, { paddingTop: insets.top }]}>
      <ScrollView style={styles.scrollContent} contentContainerStyle={styles.drawerContent} showsVerticalScrollIndicator={false}>
        <DrawerHeader closeLabel={t.actions.cancel} onClose={() => setSidebarVisible(false)} />
        <Text style={[styles.drawerSection, styles.drawerFirstSection]}>{drawerSections[currentLanguage].management}</Text>
        <DrawerMenuItem icon="business" text="Suppliers" onPress={() => navigateAndClose('/indexbuyer')} active={pathname === '/indexbuyer'} />
        <Text style={styles.drawerSection}>{drawerSections[currentLanguage].services}</Text>
        <DrawerMenuItem icon="document-text-outline" text="My Listings" onPress={() => navigateAndClose('/marketplace/buyerlisting')} />
        <DrawerMenuItem icon="notifications" text={t.sidebar.notifications} onPress={() => navigateAndClose('/notifications')} />
        <DrawerMenuItem icon="consultants" text={consultantText('Consultant workspace', currentLanguage)} onPress={() => navigateAndClose('/consultants')} />
      </ScrollView>
      <DrawerFooter
        bottomInset={insets.bottom}
        name={getProfileDisplayName(user) || t.nav.profile}
        image={user?.profileImage}
        companyName={company?.companyName}
      />
    </View>
  );
};

export const StaticSidebar: React.FC = () => {
  const { user, company, signOut } = useAuth();
  const { t, currentLanguage } = useLanguage();
  const router = useRouter();
  const { expandedSubmenu, toggleSubmenu } = useSidebar();
  const reportsExpanded = expandedSubmenu === 'reports';
  const hasFinanceAccess = hasFarmPermission(user, 'viewFinance', company?.ownerId);
  const canViewReports = hasFarmPermission(user, 'viewReports', company?.ownerId);
  const canUseOrson = hasFarmPermission(user, 'useOrson', company?.ownerId);

  const navigateTo = (route: string) => router.push(route as any);
  const handleSignOut = () => {
    Alert.alert(t.sidebar.signOut, t.sidebar.signOutWarning, [
      { text: t.actions.cancel, style: 'cancel' },
      {
        text: t.sidebar.signOut,
        style: 'destructive',
        onPress: async () => {
          try {
            await signOut();
          } catch (error: any) {
            console.error('Sign out failed:', error);
            Alert.alert(t.messages.error, t.sidebar.signOutFailed);
          }
        }
      }
    ]);
  };
  const renderStaticReportsMenuButton = () => (
    <TouchableOpacity
      style={[styles.menuItem, reportsExpanded && styles.activeMenuItem]}
      onPress={() => toggleSubmenu('reports')}
      accessibilityRole="button"
      aria-expanded={reportsExpanded}
      activeOpacity={0.7}
    >
      <View style={styles.menuIconContainer}>
        <DashboardIcon name="reports" size={22} color="#9B59B6" />
      </View>
      <Text style={[styles.menuText, { color: '#9B59B6' }]}>{t.sidebar.reports}</Text>
      <Ionicons
        name={reportsExpanded ? "chevron-up" : "chevron-down"}
        size={20}
        color="#9B59B6"
        style={styles.chevron}
      />
    </TouchableOpacity>
  );

  return (
    <View style={styles.staticSidebar}>
      <View style={styles.profileSection}>
        <TouchableOpacity style={styles.profileAvatar} onPress={() => navigateTo('/userprofile')}>
          {user?.profileImage ? <Image source={{ uri: user.profileImage }} style={styles.profileImage} /> : <Ionicons name="person" size={32} color="#FFFFFF" />}
        </TouchableOpacity>
        <Text style={styles.userName}>{getProfileDisplayName(user)}</Text>
        <Text style={styles.userRole}>{user?.role || 'User'}</Text>
      </View>
      <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.menuContainer}>
          <MenuButton icon="home" text={t.nav.home} onPress={() => navigateTo('/')} active />
          {ADAPTIVE_SOPS_ENABLED && (<MenuButton icon="document-text-outline" text={sopCopy(currentLanguage).sops} onPress={() => navigateTo('/sops')} />)}
          {ADAPTIVE_SOPS_ENABLED && (<MenuButton icon="checkmark-circle-outline" text={sopCopy(currentLanguage).todo} onPress={() => navigateTo('/todo')} />)}
          {canUseOrson && <MenuButton icon="orson-ai" text="Orson AI" onPress={() => navigateTo('/AIChat')} />}
          {canUseOrson && hasFinanceAccess && <MenuButton icon="harvest-projections" text={t.financialReports?.harvestProjection || 'Harvest Projections'} onPress={() => navigateTo('/harvest-projection')} />}
          <ToolsMenu onOpenCalculator={() => router.navigate('/feed-calculator')} />
          {hasFinanceAccess && (
            <>
              <View style={styles.separator} />
              <MenuButton icon="finance" text={t.sidebar.finance} onPress={() => navigateTo('/finance')} color="#27AE60" />
            </>
          )}
          {canViewReports && (
            <>
              {renderStaticReportsMenuButton()}
              {reportsExpanded && (
                <View style={styles.submenuContainer}>
                  {hasFinanceAccess && <MenuButton icon="financial-reports" text={t.sidebar.financialReports} onPress={() => navigateTo('/financial-reports')} color="#9B59B6" />}
                  <MenuButton icon="sampling-reports" text={t.sidebar.shrimpReports} onPress={() => navigateTo('/shrimp-reports')} color="#9B59B6" />
                  <MenuButton icon="daily-operations" text={t.dailyOperationsReports.menuLabel} onPress={() => navigateTo('/daily-operations-report')} color="#9B59B6" />
                  {hasFinanceAccess && <MenuButton icon="cycle-reports" text={t.sidebar.cycleReports} onPress={() => navigateTo('/cycle-report')} color="#9B59B6" />}
                </View>
              )}
            </>
          )}
          <View style={styles.separator} />
          <MenuButton icon="consultants" text={consultantText('Consultant workspace', currentLanguage)} onPress={() => navigateTo('/consultants')} />
          <MenuButton icon="settings" text={t.nav.settings} onPress={() => navigateTo('/settings')} color="#0d2137" />
          <MenuButton icon="logout" text={t.sidebar.signOut} onPress={handleSignOut} color="#ff3b30" />
        </View>
      </ScrollView>
    </View>
  );
};

export const StaticBuyerSidebar: React.FC = () => {
  const { user, signOut } = useAuth();
  const { t, currentLanguage } = useLanguage();
  const router = useRouter();
  const navigateTo = (route: string) => router.push(route as any);
  const handleSignOut = () => {
    Alert.alert(t.sidebar.signOut, t.sidebar.signOutWarning, [
      { text: t.actions.cancel, style: 'cancel' },
      {
        text: t.sidebar.signOut,
        style: 'destructive',
        onPress: async () => {
          try {
            await signOut();
          } catch (error: any) {
            console.error('Sign out failed:', error);
            Alert.alert(t.messages.error, t.sidebar.signOutFailed);
          }
        }
      }
    ]);
  };

  return (
    <View style={styles.staticSidebar}>
      <View style={[styles.profileSection, { borderBottomColor: '#27AE60' }]}>
        <TouchableOpacity style={[styles.profileAvatar, { backgroundColor: '#27AE60' }]} onPress={() => navigateTo('/userprofile')}>
          {user?.profileImage ? <Image source={{ uri: user.profileImage }} style={styles.profileImage} /> : <Ionicons name="person" size={32} color="#FFFFFF" />}
        </TouchableOpacity>
        <Text style={styles.userName}>{getProfileDisplayName(user)}</Text>
        <Text style={[styles.userRole, { color: '#27AE60' }]}>Shrimp Buyer</Text>
      </View>
      <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.menuContainer}>
          <MenuButton icon="business" text="Suppliers" onPress={() => navigateTo('/indexbuyer')} active color="#27AE60" />
          <View style={styles.separator} />
          <MenuButton icon="consultants" text={consultantText('Consultant workspace', currentLanguage)} onPress={() => navigateTo('/consultants')} />
          <MenuButton icon="settings" text={t.nav.settings} onPress={() => navigateTo('/settings')} color="#0d2137" />
          <MenuButton icon="logout" text={t.sidebar.signOut} onPress={handleSignOut} color="#ff3b30" />
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  companySection: {
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === 'android' ? 10 : 8,
    borderBottomWidth: 1,
    borderBottomColor: '#dce8f2'
  },
  companyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: Platform.OS === 'android' ? 14 : 16,
    borderWidth: 1,
    borderColor: '#dce8f2',
    shadowColor: '#0d2137',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3
  },
  searchCard: {
    borderStyle: 'dashed',
    borderColor: '#315f57',
    backgroundColor: '#f4f8fc'
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Platform.OS === 'android' ? 6 : 8
  },
  cardInfo: {
    flex: 1,
    marginLeft: 12
  },
  cardTitle: {
    fontSize: Platform.OS === 'android' ? 15 : 16,
    fontWeight: 'bold',
    color: '#0d2137',
    marginBottom: 2,
    includeFontPadding: false,
  },
  cardSubtitle: {
    fontSize: Platform.OS === 'android' ? 11 : 12,
    color: '#315f57',
    includeFontPadding: false,
  },
  stats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: Platform.OS === 'android' ? 6 : 8,
    borderTopWidth: 1,
    borderTopColor: '#dce8f2'
  },
  stat: {
    alignItems: 'center'
  },
  statNumber: {
    fontSize: Platform.OS === 'android' ? 16 : 18,
    fontWeight: 'bold',
    color: '#0d2137',
    includeFontPadding: false,
  },
  pendingNumber: {
    color: '#f39c12'
  },
  statLabel: {
    fontSize: Platform.OS === 'android' ? 10 : 11,
    color: '#315f57',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    includeFontPadding: false,
  },
  menuIconContainer: {
    position: 'relative'
  },
  badge: {
    position: 'absolute',
    top: -6,
    right: -6,
    backgroundColor: '#e74c3c',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: Platform.OS === 'android' ? 10 : 11,
    fontWeight: 'bold',
    includeFontPadding: false,
  },
  sidebar: { flex: 1, backgroundColor: farmSurfaceColors.card },
  drawerContent: { paddingHorizontal: 10, paddingBottom: 8 },
  drawerHeading: { minHeight: 44, marginTop: 6, paddingLeft: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  drawerLogo: { width: 100, height: 56 },
  drawerClose: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  drawerSection: { color: '#526777', fontSize: 10, fontWeight: '800', letterSpacing: 0.8, textTransform: 'uppercase', marginLeft: 8, marginTop: 13, marginBottom: 4 },
  drawerFirstSection: { marginTop: 8 },
  drawerItem: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 6,
    gap: 9,
    borderRadius: 9,
  },
  drawerActiveItem: { backgroundColor: farmSurfaceColors.selected },
  drawerText: { flex: 1, fontSize: 16, fontWeight: '600' },
  drawerActiveText: { fontWeight: '800' },
  drawerSubmenu: { marginLeft: 12, paddingLeft: 4 },
  drawerFooter: { zIndex: 1, paddingHorizontal: 12, paddingTop: 6, borderTopWidth: 1, borderTopColor: farmSurfaceColors.border },
  drawerFooterCopy: { flex: 1, minWidth: 0 },
  drawerProfile: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    borderRadius: 13,
    backgroundColor: farmSurfaceColors.inset,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  drawerAvatar: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: farmSurfaceColors.selected },
  drawerInitial: { color: '#0d2137', fontSize: 13, fontWeight: '800' },
  drawerProfileName: { color: '#0d2137', fontSize: 13, fontWeight: '800' },
  drawerProfileMeta: { color: '#526777', fontSize: 11 },

  staticSidebar: {
    width: 280,
    backgroundColor: '#F7FAFC',
    borderRightWidth: 1,
    borderRightColor: '#d5e2ec',
    height: '100%',
  },
  profileSection: {
    alignItems: 'center',
    paddingVertical: Platform.OS === 'android' ? 24 : 32,
    paddingHorizontal: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#dce8f2'
  },
  profileAvatar: {
    width: Platform.OS === 'android' ? 60 : 64,
    height: Platform.OS === 'android' ? 60 : 64,
    borderRadius: Platform.OS === 'android' ? 30 : 32,
    backgroundColor: '#0d2137',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 2,
    borderColor: '#315f57',
    position: 'relative',
    overflow: 'hidden'
  },
  profileImage: {
    width: Platform.OS === 'android' ? 60 : 64,
    height: Platform.OS === 'android' ? 60 : 64,
    borderRadius: Platform.OS === 'android' ? 30 : 32
  },
  userName: {
    color: '#0d2137',
    fontSize: Platform.OS === 'android' ? 17 : 18,
    fontWeight: 'bold',
    marginBottom: 4,
    textAlign: 'center',
    includeFontPadding: false,
  },
  userRole: {
    color: '#315f57',
    fontSize: Platform.OS === 'android' ? 13 : 14,
    fontWeight: '500',
    marginBottom: 4,
    includeFontPadding: false,
  },
  companyNameSmall: {
    color: '#0d2137',
    fontSize: Platform.OS === 'android' ? 11 : 12,
    fontWeight: '500',
    marginBottom: 4,
    includeFontPadding: false,
  },
  scrollContent: {
    flex: 1
  },
  menuContainer: {
    paddingTop: 8
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: Platform.OS === 'android' ? 14 : 16,
    marginHorizontal: 12,
    marginVertical: 2,
    borderRadius: 12,
    minHeight: Platform.OS === 'android' ? 48 : 52,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  activeMenuItem: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#cbdbe7'
  },
  disabledMenuItem: {
    opacity: 0.6
  },
  menuText: {
    fontSize: Platform.OS === 'android' ? 15 : 16,
    marginLeft: 16,
    fontWeight: '500',
    flex: 1,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  chevron: {
    marginLeft: 8
  },
  separator: {
    height: 1,
    backgroundColor: '#dce8f2',
    marginVertical: Platform.OS === 'android' ? 10 : 12,
    marginHorizontal: 24
  },
  submenuContainer: {
    backgroundColor: '#FFFFFF',
    marginVertical: 4,
    paddingVertical: Platform.OS === 'android' ? 4 : 0,
  },
});
