/**
 * SnapSort AI — Root Stack Navigator
 * Combines bottom tabs and full-screen detail views
 */

import React, { useState } from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { useTheme } from '@core/theme';
import { RootStackParamList } from './types';
import { MainTabNavigator } from './MainTabNavigator';

// Feature Stores
import { useSettingsStore } from '../../features/settings/presentation/SettingsStore';

// Screens
import { SplashScreen } from '../../features/onboarding/presentation/SplashScreen';
import { OnboardingScreen } from '../../features/onboarding/presentation/OnboardingScreen';
import { SearchScreen } from '../../features/search/presentation/SearchScreen';
import { AnalyticsScreen } from '../../features/analytics/presentation/AnalyticsScreen';
import { CategoryDetailScreen } from '../../features/categorization/presentation/CategoryDetailScreen';
import { CollectionDetailScreen } from '../../features/collections/presentation/CollectionDetailScreen';
import { DuplicateCompareScreen } from '../../features/duplicates/presentation/DuplicateCompareScreen';
import { ScreenshotDetailScreen } from '../../features/scanner/presentation/ScreenshotDetailScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

export const RootNavigator: React.FC = () => {
  const theme = useTheme();
  const { settings } = useSettingsStore();
  const [isInitializing, setIsInitializing] = useState(true);

  if (isInitializing) {
    return <SplashScreen onFinish={() => setIsInitializing(false)} />;
  }

  if (!settings.onboardingComplete) {
    return <OnboardingScreen />;
  }

  return (
    <NavigationContainer
      theme={{
        ...DefaultTheme,
        dark: theme.isDark,
        colors: {
          ...DefaultTheme.colors,
          primary: theme.colors.primary,
          background: theme.colors.background,
          card: theme.colors.surface,
          text: theme.colors.onSurface,
          border: theme.colors.outlineVariant,
          notification: theme.colors.error,
        },
      }}
    >
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="MainTabs" component={MainTabNavigator} />
        
        <Stack.Screen name="Search" component={SearchScreen} />

        <Stack.Screen name="Analytics">
          {({ navigation }) => (
            <AnalyticsScreen
              onBackPress={() => navigation.goBack()}
            />
          )}
        </Stack.Screen>

        <Stack.Screen name="CategoryDetail">
          {({ route, navigation }) => (
            <CategoryDetailScreen
              category={route.params.category}
              onBackPress={() => navigation.goBack()}
              onScreenshotPress={(screenshot) =>
                navigation.navigate('ScreenshotDetail', { screenshot })
              }
            />
          )}
        </Stack.Screen>

        <Stack.Screen name="CollectionDetail">
          {({ route, navigation }) => (
            <CollectionDetailScreen
              collection={route.params.collection}
              onBackPress={() => navigation.goBack()}
              onScreenshotPress={(screenshot) =>
                navigation.navigate('ScreenshotDetail', { screenshot })
              }
            />
          )}
        </Stack.Screen>

        <Stack.Screen name="DuplicateCompare">
          {({ route, navigation }) => (
            <DuplicateCompareScreen
              group={route.params.group}
              screenshots={route.params.screenshots}
              onBackPress={() => navigation.goBack()}
            />
          )}
        </Stack.Screen>

        <Stack.Screen name="ScreenshotDetail">
          {({ route, navigation }) => (
            <ScreenshotDetailScreen
              screenshot={route.params.screenshot}
              onBackPress={() => navigation.goBack()}
            />
          )}
        </Stack.Screen>
      </Stack.Navigator>
    </NavigationContainer>
  );
};
