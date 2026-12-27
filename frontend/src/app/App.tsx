/**
 * SnapSort AI — App Entry Component
 * Sets up providers (Theme, TanStack Query, Gesture Handler) and database initialization
 */

import React, { useEffect, useState } from 'react';
import { useSearchStore } from '../features/search';
import { useHomeStore } from '../features/home/presentation/HomeStore';
import { useScannerStore } from '../features/scanner/presentation/ScannerStore';
import { useSettingsStore } from '../features/settings/presentation/SettingsStore';
import { access, reconcile, media } from '../features/scanner/data/access';
import { processOCR, pauseOCR } from '../features/ocr';
import { View, AppState, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '@core/theme';
import { initializeDatabase } from '@core/database';
import { RootNavigator } from './navigation/RootNavigator';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      refetchOnWindowFocus: false,
    },
  },
});

export const App: React.FC = () => {
  const [failed, setFailed] = useState(false);
  const ready = useSettingsStore((s) => s.settings.onboardingComplete);
  const { background, chargingOnly, batterySaver } = useSettingsStore((s) => s.settings);
  useEffect(() => {
    media
      .schedule(!!background && ready, chargingOnly ?? true, batterySaver ?? true)
      .catch(() => undefined);
  }, [ready, background, chargingOnly, batterySaver]);
  const [libraryVersion, refreshLibrary] = useState(0);
  const [dbInitialized, setDbInitialized] = useState(false);

  useEffect(() => {
    if (!ready || !dbInitialized) return;
    const resume = async () => {
      const { autoScan } = useSettingsStore.getState().settings;
      const grant = await access();
      if (grant !== 'full') {
        const changed = await reconcile();
        useSearchStore.getState().clearSearch();
        useScannerStore.getState().clearSelection();
        await useScannerStore.getState().loadScreenshots();
        await useHomeStore.getState().loadHomeData();
        if (changed) refreshLibrary((v) => v + 1);
        if (grant === 'none') return;
      }
      if (autoScan) await useScannerStore.getState().startScan(true);
      else {
        await reconcile();
        await useScannerStore.getState().loadScreenshots();
        void processOCR();
      }
    };
    const refresh = () => resume().catch(() => setFailed(true));
    void refresh();
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh();
      else pauseOCR();
    });
    return () => listener.remove();
  }, [ready, dbInitialized]);
  useEffect(() => {
    const initDb = async () => {
      try {
        await initializeDatabase();
        setDbInitialized(true);
      } catch (error) {
        setFailed(true);
      }
    };

    initDb();
  }, []);

  return (
    <GestureHandlerRootView style={styles.root}>
      {failed ? (
        <Text style={{ padding: 48, backgroundColor: 'white', color: 'black' }}>
          Could not open your library. Check permissions and storage, then restart SnapSort. Your
          gallery is unchanged.
        </Text>
      ) : !dbInitialized ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#6366F1" />
        </View>
      ) : (
        <QueryClientProvider client={queryClient}>
          <ThemeProvider>
            <RootNavigator key={libraryVersion} />
          </ThemeProvider>
        </QueryClientProvider>
      )}
    </GestureHandlerRootView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0F172A', // Sleek dark placeholder
  },
});
