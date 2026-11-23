// context/SidebarContext.tsx
import React, { createContext, useCallback, useContext, useState, ReactNode } from 'react';
import { Animated, Platform } from 'react-native';

interface SidebarContextType {
  sidebarVisible: boolean;
  setSidebarVisible: (visible: boolean) => void;
  closeSidebarForNavigation: () => void;
  reportsExpanded: boolean;
  setReportsExpanded: (expanded: boolean) => void;
  inventoryExpanded: boolean;
  setInventoryExpanded: (expanded: boolean) => void;
  sidebarProgress: Animated.Value;
  toggleReports: () => void;
  toggleInventory: () => void;
  toggleSidebar: () => void;
}

const SidebarContext = createContext<SidebarContextType | undefined>(undefined);

export const SidebarProvider = ({ children }: { children: ReactNode }) => {
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [reportsExpanded, setReportsExpanded] = useState(false);
  const [inventoryExpanded, setInventoryExpanded] = useState(false);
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

  const toggleReports = () => {
    setReportsExpanded(prev => !prev);
  };

  const toggleInventory = () => {
    setInventoryExpanded(prev => !prev);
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
        reportsExpanded,
        setReportsExpanded,
        inventoryExpanded,
        setInventoryExpanded,
        sidebarProgress,
        toggleReports,
        toggleInventory,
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
