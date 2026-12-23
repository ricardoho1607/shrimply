// context/SidebarContext.tsx
import React, { createContext, useCallback, useContext, useMemo, useState, ReactNode } from 'react';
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
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [expandedSubmenu, setExpandedSubmenu] = useState<SidebarSubmenu | null>(null);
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

  const toggleSubmenu = useCallback((submenu: SidebarSubmenu) => {
    setExpandedSubmenu(current => current === submenu ? null : submenu);
  }, []);

  const toggleSidebar = useCallback(() => {
    setSidebarVisible(prev => !prev);
  }, []);

  const value = useMemo<SidebarContextType>(() => ({
    sidebarVisible,
    setSidebarVisible,
    closeSidebarForNavigation,
    expandedSubmenu,
    toggleSubmenu,
    sidebarProgress,
    toggleSidebar,
  }), [
    sidebarVisible,
    closeSidebarForNavigation,
    expandedSubmenu,
    toggleSubmenu,
    sidebarProgress,
    toggleSidebar,
  ]);

  return (
    <SidebarContext.Provider value={value}>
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
