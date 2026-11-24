// context/SidebarContext.tsx
import React, { createContext, useCallback, useContext, useState, ReactNode } from 'react';
import { usePathname } from 'expo-router';
import { Animated, Platform } from 'react-native';

type SidebarSubmenu = 'tools' | 'reports' | 'inventory';

interface SidebarContextType {
  sidebarVisible: boolean;
  setSidebarVisible: (visible: boolean) => void;
  closeSidebarForNavigation: () => void;
  expandedSubmenu: SidebarSubmenu | null;
  toggleSubmenu: (submenu: SidebarSubmenu) => void;
  sidebarProgress: Animated.Value;
  toggleSidebar: () => void;
}

const SidebarContext = createContext<SidebarContextType | undefined>(undefined);

export const SidebarProvider = ({ children }: { children: ReactNode }) => {
  const pathname = usePathname();
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [expandedSubmenu, setExpandedSubmenu] = useState<SidebarSubmenu | null>(() => pathname === '/feed-calculator' ? 'tools' : null);
  const [sidebarProgress] = useState(() => new Animated.Value(0));

  React.useEffect(() => {
    const animation = Animated.timing(sidebarProgress, {
      toValue: sidebarVisible ? 1 : 0,
      duration: 300,
      useNativeDriver: Platform.OS !== 'web',
    });
    animation.start();
    return () => animation.stop();
  }, [sidebarVisible, sidebarProgress]);

  const closeSidebarForNavigation = useCallback(() => {
    sidebarProgress.setValue(0);
    setSidebarVisible(false);
  }, [sidebarProgress]);

  const toggleSubmenu = (submenu: SidebarSubmenu) => {
    setExpandedSubmenu(current => current === submenu ? null : submenu);
  };

  const toggleSidebar = () => {
    setSidebarVisible(prev => !prev);
  };

  return (
    <SidebarContext.Provider
      value={{
        sidebarVisible,
        setSidebarVisible,
        closeSidebarForNavigation,
        expandedSubmenu,
        toggleSubmenu,
        sidebarProgress,
        toggleSidebar,
      }}
    >
      {children}
    </SidebarContext.Provider>
  );
};

export const useSidebar = () => {
  const context = useContext(SidebarContext);
  if (context === undefined) {
    throw new Error('useSidebar must be used within a SidebarProvider');
  }
  return context;
};
