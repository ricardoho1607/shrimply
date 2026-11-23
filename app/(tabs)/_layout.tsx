// app/(tabs)/_layout.tsx
import Ionicons from '@expo/vector-icons/Ionicons';
import { BottomTabBar, BottomTabBarHeightCallbackContext, type BottomTabBarProps } from 'expo-router/js-tabs';
import { Tabs } from 'expo-router';
import { useContext } from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { farmSurfaceColors } from '../../constants/Colors';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import FarmEdgeGradient, { farmEdgeStyles } from '../components/FarmEdgeGradient';
import FarmTopBar from '../components/FarmTopBar';
import DashboardIcon from '../components/icons/DashboardIcon';

const TAB_BAR_GUTTER = 12;

export default function TabsLayout() {
  const { isBuyer } = useAuth();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isLargeScreen = Platform.OS === 'web' && width > 1024;

  const tabScreenOptions = {
    tabBarActiveTintColor: farmSurfaceColors.text,
    headerShadowVisible: false,
    headerTintColor: farmSurfaceColors.text,
    tabBarStyle: {
      backgroundColor: farmSurfaceColors.card,
      borderTopColor: farmSurfaceColors.border,
      borderTopWidth: 1,
      height: Platform.OS === 'android'
        ? 60 + Math.max(insets.bottom, 0)
        : 60 + insets.bottom,
      paddingBottom: Platform.OS === 'android'
        ? Math.max(insets.bottom, 8)
        : insets.bottom,
      paddingTop: Platform.OS === 'android' ? 8 : 6,
      display: (isLargeScreen ? 'none' : 'flex') as 'none' | 'flex',
    },
    tabBarInactiveTintColor: farmSurfaceColors.secondaryText,
    tabBarLabelStyle: {
      fontSize: Platform.OS === 'android' ? 11 : 12,
      fontWeight: '600' as '600',
      marginTop: Platform.OS === 'android' ? -4 : -2,
      marginBottom: Platform.OS === 'android' ? 4 : 0,
    },
    tabBarIconStyle: {
      marginTop: Platform.OS === 'android' ? 4 : 0,
    },
    headerStyle: { backgroundColor: farmSurfaceColors.background },
    headerTitleStyle: {
      fontSize: Platform.OS === 'android' ? 18 : 20,
      fontWeight: '700' as '700',
    },
  };

  if (isBuyer) {
    return (
      <Tabs
        tabBar={(props) => isLargeScreen ? null : (
          <View style={styles.buyerTabBar}>
            <FarmEdgeGradient direction="up" color={farmSurfaceColors.card} style={farmEdgeStyles.aboveFooter} />
            <BottomTabBar {...props} />
          </View>
        )}
        screenOptions={{
          ...tabScreenOptions,
          header: ({ options, route }) => (
            <SafeAreaView style={styles.farmHeader} edges={['top', 'left', 'right']}>
              <FarmTopBar
                title={typeof options.headerTitle === 'string' ? options.headerTitle : options.title ?? route.name}
                showSync={false}
              />
            </SafeAreaView>
          ),
        }}
      >
        <Tabs.Screen
          name="indexbuyer"
          options={{
            headerTitle: "Shrimply Buyer",
            tabBarLabel: "Suppliers",
            tabBarIcon: ({ focused, color }) => (
              <Ionicons
                name={focused ? "business" : "business-outline"}
                style={{ color }}
                size={Platform.OS === 'android' ? 26 : 30}
              />
            )
          }}
        />
        <Tabs.Screen name="index" options={{ href: null }} />
        <Tabs.Screen name="water-quality" options={{ href: null }} />
        <Tabs.Screen name="feed" options={{ href: null }} />
        <Tabs.Screen name="harvest" options={{ href: null }} />
      </Tabs>
    );
  }

  return (
    <Tabs
      screenOptions={{
        ...tabScreenOptions,
        header: ({ options, route }) => (
          <SafeAreaView style={styles.farmHeader} edges={['top', 'left', 'right']}>
            <FarmTopBar title={options.title ?? route.name} />
          </SafeAreaView>
        ),
      }}
      tabBar={(props) => (isLargeScreen ? null : <FarmBottomTabBar {...props} />)}
    >
      <Tabs.Screen
        name="index"
        options={{
          headerShown: false,
          tabBarLabel: t.nav.ponds,
          tabBarIcon: ({ color, size }) => <DashboardIcon name="ponds" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="water-quality"
        options={{
          title: t.nav.waterQuality,
          tabBarIcon: ({ color, size }) => <DashboardIcon name="water-quality" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="feed"
        options={{
          title: t.nav.feed,
          tabBarIcon: ({ color, size }) => <DashboardIcon name="feed" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="harvest"
        options={{
          title: t.nav.harvest,
          tabBarLabel: t.nav.harvest,
          tabBarIcon: ({ color, size }) => <DashboardIcon name="harvest" color={color} size={size} />,
        }}
      />
      <Tabs.Screen name="indexbuyer" options={{ href: null }} />
    </Tabs>
  );
}

function FarmBottomTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
}: BottomTabBarProps) {
  const focusedRoute = state.routes[state.index];
  const reportHeight = useContext(BottomTabBarHeightCallbackContext);

  const pressTab = (routeKey: string) => {
    const event = emitter.emit({ type: 'tabPress', target: routeKey, canPreventDefault: true });

    if (routeKey !== focusedRoute.key && !event.defaultPrevented) {
      navigateToTab(routeKey);
    }
  };

  return (
    <View
      pointerEvents="box-none"
      onLayout={(event) => reportHeight?.(event.nativeEvent.layout.height)}
      style={[
        styles.farmTabBarWrap,
        {
          paddingLeft: Math.max(insets.left, TAB_BAR_GUTTER),
          paddingRight: Math.max(insets.right, TAB_BAR_GUTTER),
          paddingBottom: Math.max(insets.bottom, 8),
        },
      ]}
    >
      <FarmEdgeGradient direction="up" style={styles.farmTabGradient} />
      <View role="tablist" style={styles.farmTabBar}>
        {state.routes.map((route) => {
          const { options } = descriptors[route.key];
          const focused = route.key === focusedRoute.key;
          const label = typeof options.tabBarLabel === 'string'
            ? options.tabBarLabel
            : options.title ?? route.name;
          const color = focused ? farmSurfaceColors.text : farmSurfaceColors.secondaryText;

          return (
            <TouchableOpacity
              key={route.key}
              accessibilityRole="tab"
              aria-selected={focused}
              accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
              testID={options.tabBarButtonTestID}
              onPress={() => pressTab(route.key)}
              onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
              style={[styles.farmTabItem, focused && styles.selectedFarmTabItem]}
              activeOpacity={0.82}
            >
              {options.tabBarIcon?.({ focused, color, size: 24 })}
              <Text style={[styles.farmTabLabel, { color }]} numberOfLines={2}>
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  farmHeader: {
    paddingBottom: 10,
  },
  buyerTabBar: { zIndex: 1 },
  farmTabBarWrap: {
    alignItems: 'center',
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1,
  },
  farmTabGradient: { top: -12, bottom: 0 },
  farmTabBar: {
    width: '100%',
    maxWidth: 520,
    flexDirection: 'row',
    padding: 4,
    gap: 2,
    borderRadius: 34,
    borderWidth: 1,
    borderColor: farmSurfaceColors.border,
    backgroundColor: farmSurfaceColors.control,
  },
  farmTabItem: {
    flex: 1,
    minWidth: 0,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
    paddingVertical: 4,
    gap: 2,
    borderRadius: 30,
  },
  selectedFarmTabItem: {
    backgroundColor: farmSurfaceColors.selected,
  },
  farmTabLabel: {
    maxWidth: '100%',
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '700',
    textAlign: 'center',
    includeFontPadding: false,
  },
});
