import { useFocusEffect } from '@react-navigation/native';
/**
 * SnapSort AI — Collections Screen
 * Smart and user-created folders with improved card design
 */

import React, { useRef } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  ScrollView,
  StatusBar,
  ImageBackground,
  Alert,
  Dimensions,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../../app/navigation/types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
import Animated, { FadeInDown } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@core/theme';
import { Collection } from '@core/types';
import { BottomSheetRef } from '@shared/components/BottomSheet';
import {
  SurfaceCard,
  HeadlineMedium,
  TitleSmall,
  BodySmall,
  LabelSmall,
  FloatingActionButton,
  EmptyState,
} from '@shared/components';
import { useCollectionStore } from '../index';
import { CreateCollectionSheet } from './CreateCollectionSheet';

const CARD_WIDTH = (SCREEN_WIDTH - 20 * 2 - 10) / 2;
const CARD_HEIGHT = 160;

interface CollectionsScreenProps {}

export const CollectionsScreen: React.FC<CollectionsScreenProps> = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { collections, isLoading, loadCollections, createCollection, deleteCollection } =
    useCollectionStore();

  const createSheetRef = useRef<BottomSheetRef>(null);

  useFocusEffect(
    React.useCallback(() => {
      loadCollections();
    }, [loadCollections]),
  );

  const handleCreate = async (name: string, icon: string) => {
    await createCollection(name, icon);
  };

  const handleLongPress = (collection: Collection) => {
    if (collection.type === 'favorites' || collection.type === 'archived') return;

    Alert.alert(
      'Delete Collection',
      `Delete "${collection.name}"? The screenshots inside won't be deleted.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteCollection(collection.id),
        },
      ],
    );
  };

  const getIconPath = (iconName: string | null): string => {
    const icons: Record<string, string> = {
      heart:
        'M12 21.35L10.55 20.03C5.4 15.36 2 12.28 2 8.5C2 5.42 4.42 3 7.5 3C9.24 3 10.91 3.81 12 5.09C13.09 3.81 14.76 3 16.5 3C19.58 3 22 5.42 22 8.5C22 12.28 18.6 15.36 13.45 20.04L12 21.35Z',
      star: 'M12 17.27L18.18 21L16.54 13.97L22 9.24L14.81 8.62L12 2L9.19 8.63L2 9.24L7.45 13.97L5.82 21L12 17.27Z',
      archive: 'M21 8V21H3V8M1 3H23V8H1V3ZM10 12H14V14H10V12Z',
      bookmark: 'M17 3H7C5.9 3 5 3.9 5 5V21L12 18L19 21V5C19 3.9 18.1 3 17 3Z',
      tag: 'M21.41 11.58L12.42 2.59C12.05 2.22 11.55 2 11 2H4C2.9 2 2 2.9 2 4V11C2 11.55 2.22 12.05 2.59 12.42L11.58 21.41C12.36 22.19 13.63 22.19 14.41 21.41L21.41 14.41C22.19 13.63 22.19 12.36 21.41 11.58ZM5.5 7C4.67 7 4 6.33 4 5.5C4 4.67 4.67 4 5.5 4C6.33 4 7 4.67 7 5.5C7 6.33 6.33 7 5.5 7Z',
      folder:
        'M3 7V19C3 20.105 3.895 21 5 21H19C20.105 21 21 20.105 21 19V7M3 7V5C3 3.895 3.895 3 5 3H9.5L12 6H19C20.105 6 21 6.895 21 8V7M3 7H21',
    };
    return icons[iconName || 'folder'] || icons.folder;
  };

  // Derive an accent color per collection type for visual differentiation
  const getCollectionAccent = (collection: Collection) => {
    const accents: Record<string, string> = {
      favorites: theme.colors.tertiary,
      archived: theme.colors.onSurfaceVariant,
      user: theme.colors.secondary,
      auto: theme.colors.primary,
    };
    return accents[collection.type] || theme.colors.primary;
  };

  const renderCollectionCard = (collection: Collection, index: number) => {
    const hasCover = !!collection.coverImageUri;
    const accent = getCollectionAccent(collection);

    return (
      <Animated.View
        key={collection.id}
        entering={FadeInDown.delay(index * 55).springify()}
        style={{ width: CARD_WIDTH }}
      >
        <Pressable
          onPress={() => navigation.navigate('CollectionDetail', { collection })}
          onLongPress={() => handleLongPress(collection)}
          accessibilityRole="button"
          accessibilityLabel={`${collection.name}, ${collection.screenshotCount} screenshots`}
        >
          {hasCover ? (
            <ImageBackground
              source={{ uri: collection.coverImageUri! }}
              style={[styles.coverCard, { width: CARD_WIDTH }]}
              imageStyle={styles.coverImage}
            >
              <View style={styles.coverScrim} />
              <View style={styles.coverContent}>
                <View style={[styles.iconPill, { backgroundColor: 'rgba(0,0,0,0.35)' }]}>
                  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
                    <Path
                      d={getIconPath(collection.icon)}
                      stroke="#FFFFFF"
                      strokeWidth={2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </Svg>
                </View>
                <View style={styles.coverTextBlock}>
                  <TitleSmall color="#FFFFFF" numberOfLines={1} style={{ fontWeight: '600' }}>
                    {collection.name}
                  </TitleSmall>
                  <LabelSmall color="rgba(255,255,255,0.7)">
                    {collection.screenshotCount} items
                  </LabelSmall>
                </View>
              </View>
            </ImageBackground>
          ) : (
            <SurfaceCard
              elevation={1}
              padding={14}
              style={[styles.plainCard, { width: CARD_WIDTH }]}
            >
              {/* Accent bar top */}
              <View style={[styles.accentBar, { backgroundColor: `${accent}30` }]}>
                <View style={[styles.iconCircle, { backgroundColor: `${accent}20` }]}>
                  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
                    <Path
                      d={getIconPath(collection.icon)}
                      stroke={accent}
                      strokeWidth={2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </Svg>
                </View>
              </View>
              <View style={styles.plainTextBlock}>
                <TitleSmall numberOfLines={1} style={{ fontWeight: '600' }}>
                  {collection.name}
                </TitleSmall>
                <BodySmall color={theme.colors.onSurfaceVariant}>
                  {collection.screenshotCount} items
                </BodySmall>
              </View>
            </SurfaceCard>
          )}
        </Pressable>
      </Animated.View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <StatusBar
        barStyle={theme.isDark ? 'light-content' : 'dark-content'}
        backgroundColor={theme.colors.background}
      />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + 16,
            paddingBottom: insets.bottom + 88,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <HeadlineMedium>Collections</HeadlineMedium>
          <BodySmall color={theme.colors.onSurfaceVariant}>
            Smart folders to organize your screenshots
          </BodySmall>
        </View>

        {collections.length === 0 && !isLoading ? (
          <EmptyState
            variant="no-collections"
            actionLabel="Create Collection"
            onAction={() => createSheetRef.current?.open()}
          />
        ) : (
          <View style={styles.collectionsGrid}>
            {collections.map((collection, index) => renderCollectionCard(collection, index))}
          </View>
        )}
      </ScrollView>

      <FloatingActionButton
        onPress={() => createSheetRef.current?.open()}
        icon={
          <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
            <Path
              d="M12 5V19M5 12H19"
              stroke="#FFFFFF"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
        }
      />

      <CreateCollectionSheet ref={createSheetRef} onCreate={handleCreate} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 20,
  },
  header: {
    gap: 4,
    marginBottom: 20,
  },
  collectionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  // Cover image card
  coverCard: {
    height: CARD_HEIGHT,
    borderRadius: 16,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  coverImage: {
    borderRadius: 16,
  },
  coverScrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.38)',
    borderRadius: 16,
  },
  coverContent: {
    padding: 12,
    gap: 8,
  },
  iconPill: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverTextBlock: {
    gap: 2,
  },
  // Plain card (no cover)
  plainCard: {
    height: CARD_HEIGHT,
    gap: 10,
  },
  accentBar: {
    borderRadius: 10,
    padding: 10,
    alignSelf: 'flex-start',
  },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plainTextBlock: {
    flex: 1,
    justifyContent: 'flex-end',
    gap: 3,
  },
});
