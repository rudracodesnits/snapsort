/**
 * SnapSort AI — Collections Screen
 * Lists system-defined and user-created folders/collections
 */

import React, { useEffect, useRef } from 'react';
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

const { width: SCREEN_WIDTH } = Dimensions.get('window');
import Animated, { FadeInDown } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@core/theme';
import { Collection } from '@core/types';
import { BottomSheetRef } from '@shared/components/BottomSheet';
import {
  GlassCard,
  HeadlineMedium,
  TitleMedium,
  BodySmall,
  FloatingActionButton,
  EmptyState,
} from '@shared/components';
import { useCollectionStore } from '../index';
import { CreateCollectionSheet } from './CreateCollectionSheet';

interface CollectionsScreenProps {
  onCollectionPress: (collection: Collection) => void;
}

export const CollectionsScreen: React.FC<CollectionsScreenProps> = ({
  onCollectionPress,
}) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const {
    collections,
    isLoading,
    loadCollections,
    createCollection,
    deleteCollection,
  } = useCollectionStore();

  const createSheetRef = useRef<BottomSheetRef>(null);

  useEffect(() => {
    loadCollections();
  }, [loadCollections]);

  const handleCreate = async (name: string, icon: string) => {
    await createCollection(name, icon);
  };

  const handleLongPress = (collection: Collection) => {
    if (collection.type === 'favorites' || collection.type === 'archived') return;

    Alert.alert(
      'Delete Collection',
      `Are you sure you want to delete "${collection.name}"? The screenshots inside will not be deleted.`,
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

  const renderIcon = (iconName: string | null) => {
    let d = 'M3 7V19C3 20.105 3.895 21 5 21H19C20.105 21 21 20.105 21 19V7M3 7V5C3 3.895 3.895 3 5 3H9.5L12 6H19C20.105 6 21 6.895 21 8V7M3 7H21';
    if (iconName === 'heart') {
      d = 'M12 21.35L10.55 20.03C5.4 15.36 2 12.28 2 8.5C2 5.42 4.42 3 7.5 3C9.24 3 10.91 3.81 12 5.09C13.09 3.81 14.76 3 16.5 3C19.58 3 22 5.42 22 8.5C22 12.28 18.6 15.36 13.45 20.04L12 21.35Z';
    } else if (iconName === 'star') {
      d = 'M12 17.27L18.18 21L16.54 13.97L22 9.24L14.81 8.62L12 2L9.19 8.63L2 9.24L7.45 13.97L5.82 21L12 17.27Z';
    } else if (iconName === 'archive') {
      d = 'M21 8V21H3V8M1 3H23V8H1V3ZM10 12H14V14H10V12Z';
    } else if (iconName === 'bookmark') {
      d = 'M17 3H7C5.9 3 5 3.9 5 5V21L12 18L19 21V5C19 3.9 18.1 3 17 3Z';
    } else if (iconName === 'tag') {
      d = 'M21.41 11.58L12.42 2.59C12.05 2.22 11.55 2 11 2H4C2.9 2 2 2.9 2 4V11C2 11.55 2.22 12.05 2.59 12.42L11.58 21.41C12.36 22.19 13.63 22.19 14.41 21.41L21.41 14.41C22.19 13.63 22.19 12.36 21.41 11.58ZM5.5 7C4.67 7 4 6.33 4 5.5C4 4.67 4.67 4 5.5 4C6.33 4 7 4.67 7 5.5C7 6.33 6.33 7 5.5 7Z';
    } else if (iconName === 'image') {
      d = 'M19 3H5C3.9 3 3 3.9 3 5V19C3 20.1 3.9 21 5 21H19C20.1 21 21 20.1 21 19V5C21 3.9 20.1 3 19 3ZM19 19H5V5H19V19ZM14.14 11.86L11.14 15.86L9 13.14L6 17H18L14.14 11.86Z';
    }

    return (
      <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
        <Path
          d={d}
          stroke={theme.colors.primary}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill={iconName === 'star' || iconName === 'heart' ? 'none' : undefined}
        />
      </Svg>
    );
  };

  const renderCollectionCard = (collection: Collection, index: number) => {
    const hasCover = !!collection.coverImageUri;

    const cardContent = (
      <View style={[styles.cardContent, hasCover && styles.cardContentWithCover]}>
        <View style={[styles.iconCircle, { backgroundColor: `${theme.colors.primary}12` }]}>
          {renderIcon(collection.icon)}
        </View>
        <View style={styles.cardText}>
          <TitleMedium color={hasCover ? '#FFFFFF' : theme.colors.onSurface}>
            {collection.name}
          </TitleMedium>
          <BodySmall color={hasCover ? 'rgba(255,255,255,0.7)' : theme.colors.onSurfaceVariant}>
            {collection.screenshotCount} screenshots
          </BodySmall>
        </View>
      </View>
    );

    return (
      <Animated.View
        key={collection.id}
        entering={FadeInDown.delay(index * 60).springify()}
        style={styles.cardWrapper}
      >
        <Pressable
          onPress={() => onCollectionPress(collection)}
          onLongPress={() => handleLongPress(collection)}
          style={({ pressed }) => [
            styles.cardPressable,
            pressed && { opacity: 0.9 },
          ]}
        >
          {hasCover ? (
            <ImageBackground
              source={{ uri: collection.coverImageUri! }}
              style={styles.coverBackground}
              imageStyle={{ borderRadius: 20 }}
            >
              <View style={styles.coverOverlay} />
              {cardContent}
            </ImageBackground>
          ) : (
            <GlassCard style={styles.collectionCard}>{cardContent}</GlassCard>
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
            paddingBottom: insets.bottom + 80,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <HeadlineMedium>Smart Collections</HeadlineMedium>
          <BodySmall color={theme.colors.onSurfaceVariant}>
            Organize screenshots in custom folders or smart lists
          </BodySmall>
        </View>

        {collections.length === 0 && !isLoading ? (
          <EmptyState
            variant="no-results"
            title="No Collections"
            description="Create a custom collection folder to organize screenshots manually."
          />
        ) : (
          <View style={styles.collectionsGrid}>
            {collections.map((collection, index) =>
              renderCollectionCard(collection, index),
            )}
          </View>
        )}
      </ScrollView>

      {/* Floating Action Button */}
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
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
  },
  header: {
    gap: 4,
    marginBottom: 24,
  },
  collectionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  cardWrapper: {
    width: (SCREEN_WIDTH - 32 - 12) / 2,
  },
  cardPressable: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  collectionCard: {
    padding: 16,
    height: 140,
    justifyContent: 'flex-end',
  },
  coverBackground: {
    height: 140,
    justifyContent: 'flex-end',
    width: '100%',
  },
  coverOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  cardContent: {
    gap: 12,
  },
  cardContentWithCover: {
    padding: 16,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardText: {
    gap: 2,
  },
});
