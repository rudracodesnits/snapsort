/**
 * SnapSort AI — Main Tab Navigator
 * Defines bottom tab layout and nesting top tab layouts
 */

import React from 'react';

import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@core/theme';
import { MainTabParamList, CollectionsTabParamList, CleanupTabParamList } from './types';

// Screens
import { HomeScreen } from '../../features/home/presentation/HomeScreen';
import { ScannerScreen } from '../../features/scanner/presentation/ScannerScreen';
import { CollectionsScreen } from '../../features/collections/presentation/CollectionsScreen';
import { CategoryScreen } from '../../features/categorization/presentation/CategoryScreen';
import { CleanupScreen } from '../../features/cleanup/presentation/CleanupScreen';
import { DuplicatesScreen } from '../../features/duplicates/presentation/DuplicatesScreen';
import { SettingsScreen } from '../../features/settings/presentation/SettingsScreen';

const Tab = createBottomTabNavigator<MainTabParamList>();
const CollectionsTopTab = createMaterialTopTabNavigator<CollectionsTabParamList>();
const CleanupTopTab = createMaterialTopTabNavigator<CleanupTabParamList>();

// Collections Top Tab Navigator
import { CompositeNavigationProp } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from './types';

type CollectionsNavigationProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'CollectionsTab'>,
  NativeStackNavigationProp<RootStackParamList>
>;

const CollectionsTopTabNavigator: React.FC<{ navigation: CollectionsNavigationProp }> = ({ navigation }) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <CollectionsTopTab.Navigator
      screenOptions={{
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.onSurfaceVariant,
        tabBarIndicatorStyle: { backgroundColor: theme.colors.primary, height: 3 },
        tabBarStyle: {
          backgroundColor: theme.colors.background,
          paddingTop: insets.top,
          elevation: 0,
          shadowOpacity: 0,
          borderBottomWidth: 1,
          borderBottomColor: theme.colors.outlineVariant,
        },
        tabBarLabelStyle: { fontWeight: '600', fontSize: 14 },
      }}
    >
      <CollectionsTopTab.Screen name="Folders">
        {() => (
          <CollectionsScreen
            onCollectionPress={(collection) =>
              navigation.navigate('CollectionDetail', { collection })
            }
          />
        )}
      </CollectionsTopTab.Screen>
      <CollectionsTopTab.Screen name="Categories">
        {() => (
          <CategoryScreen
            onCategoryPress={(category) =>
              navigation.navigate('CategoryDetail', { category })
            }
          />
        )}
      </CollectionsTopTab.Screen>
    </CollectionsTopTab.Navigator>
  );
};

// Cleanup Top Tab Navigator
type CleanupNavigationProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'CleanupTab'>,
  NativeStackNavigationProp<RootStackParamList>
>;

const CleanupTopTabNavigator: React.FC<{ navigation: CleanupNavigationProp }> = ({ navigation }) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <CleanupTopTab.Navigator
      screenOptions={{
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.onSurfaceVariant,
        tabBarIndicatorStyle: { backgroundColor: theme.colors.primary, height: 3 },
        tabBarStyle: {
          backgroundColor: theme.colors.background,
          paddingTop: insets.top,
          elevation: 0,
          shadowOpacity: 0,
          borderBottomWidth: 1,
          borderBottomColor: theme.colors.outlineVariant,
        },
        tabBarLabelStyle: { fontWeight: '600', fontSize: 14 },
      }}
    >
      <CleanupTopTab.Screen name="Overview">
        {() => (
          <CleanupScreen />
        )}
      </CleanupTopTab.Screen>
      <CleanupTopTab.Screen name="Duplicates">
        {() => (
          <DuplicatesScreen
            onReviewGroup={(group, screenshots) =>
              navigation.navigate('DuplicateCompare', { group, screenshots })
            }
          />
        )}
      </CleanupTopTab.Screen>
    </CleanupTopTab.Navigator>
  );
};

// Main Bottom Tab Navigator
export const MainTabNavigator: React.FC = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.onSurfaceVariant,
        tabBarStyle: {
          backgroundColor: theme.colors.surfaceElevated,
          height: 64 + insets.bottom,
          borderTopWidth: 1,
          borderTopColor: theme.colors.outlineVariant,
          paddingBottom: insets.bottom + 8,
          paddingTop: 8,
        },
      }}
    >
      <Tab.Screen
        name="HomeTab"
        component={HomeScreen}
        options={{
          tabBarLabel: 'Home',
          tabBarIcon: ({ color }) => (
            <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
              <Path
                d="M3 9L12 2L21 9V20C21 20.5304 20.7893 21.0391 20.4142 21.4142C20.0391 21.7893 19.5304 22 19 22H5C4.46957 22 3.96086 21.7893 3.58579 21.4142C3.21071 21.0391 3 20.5304 3 20V9Z"
                stroke={color}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <Path
                d="M9 22V12H15V22"
                stroke={color}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          ),
        }}
      />
      <Tab.Screen
        name="GalleryTab"
        component={ScannerScreen}
        options={{
          tabBarLabel: 'Gallery',
          tabBarIcon: ({ color }) => (
            <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
              <Path
                d="M4 16L8.586 11.414C9.367 10.633 10.633 10.633 11.414 11.414L16 16M14 14L15.586 12.414C16.367 11.633 17.633 11.633 18.414 12.414L20 14M14 8H14.01M6 20H18C19.105 20 20 19.105 20 18V6C20 4.895 19.105 4 18 4H6C4.895 4 4 4.895 4 6V18C4 19.105 4.895 20 6 20Z"
                stroke={color}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          ),
        }}
      />
      <Tab.Screen
        name="CollectionsTab"
        component={CollectionsTopTabNavigator}
        options={{
          tabBarLabel: 'Collections',
          tabBarIcon: ({ color }) => (
            <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
              <Path
                d="M19 11H5M19 11C20.105 11 21 11.895 21 13V19C21 20.105 20.105 21 19 21H5C3.895 21 3 20.105 3 19V13C3 11.895 3.895 11 5 11M19 11V5C19 3.895 18.105 3 17 3H7C5.895 3 5 3.895 5 5V11"
                stroke={color}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          ),
        }}
      />
      <Tab.Screen
        name="CleanupTab"
        component={CleanupTopTabNavigator}
        options={{
          tabBarLabel: 'Cleanup',
          tabBarIcon: ({ color }) => (
            <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
              <Path
                d="M19 7L5 7M10 11V17M14 11V17M4 7L20 7M6 7L6 20C6 20.552 6.448 21 7 21L17 21C17.552 21 18 20.552 18 20L18 7"
                stroke={color}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          ),
        }}
      />
      <Tab.Screen
        name="SettingsTab"
        component={SettingsScreen}
        options={{
          tabBarLabel: 'Settings',
          tabBarIcon: ({ color }) => (
            <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
              <Path
                d="M10.325 4.317C10.551 2.378 12.11 1 14 1h0c1.89 0 3.449 1.378 3.675 3.317.151 1.298 1.155 2.302 2.453 2.453C22.062 6.996 23 8.555 23 10.455v0c0 1.89-1.378 3.449-3.317 3.675-1.298.151-2.302 1.155-2.453 2.453C16.996 18.514 15.437 20 13.537 20h0c-1.89 0-3.449-1.378-3.675-3.317-.151-1.298-1.155-2.302-2.453-2.453C5.062 13.996 4 12.437 4 10.537v0c0-1.89 1.378-3.449 3.317-3.675 1.298-.151 2.302-1.155 2.453-2.453zM12 14a2 2 0 100-4 2 2 0 000 4z"
                stroke={color}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          ),
        }}
      />
    </Tab.Navigator>
  );
};

