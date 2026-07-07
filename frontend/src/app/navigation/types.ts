/**
 * SnapSort AI — Navigation Parameter List Types
 */

import { Category, Collection, DuplicateGroup, Screenshot } from '@core/types';

export type RootStackParamList = {
  MainTabs: undefined;
  CategoryDetail: { category: Category };
  CollectionDetail: { collection: Collection };
  DuplicateCompare: { group: DuplicateGroup; screenshots: Screenshot[] };
  ScreenshotDetail: { screenshot: Screenshot };
  Search: undefined;
  Analytics: undefined;
};

import { NavigatorScreenParams } from '@react-navigation/native';

export type MainTabParamList = {
  HomeTab: undefined;
  GalleryTab: undefined;
  CollectionsTab: NavigatorScreenParams<CollectionsTabParamList> | undefined;
  CleanupTab: NavigatorScreenParams<CleanupTabParamList> | undefined;
  SettingsTab: undefined;
};

export type CollectionsTabParamList = {
  Folders: undefined;
  Categories: undefined;
};

export type CleanupTabParamList = {
  Overview: undefined;
  Duplicates: undefined;
};

