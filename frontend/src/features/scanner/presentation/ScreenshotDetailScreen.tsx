/**
 * SnapSort AI — Screenshot Detail Screen
 * Full resolution display, metadata, OCR text, and deletion/favoriting actions
 */

import React, { useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  Image,
  ScrollView,
  Pressable,
  StatusBar,
  Alert,
  Clipboard,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSharedValue } from 'react-native-reanimated';
import { useTheme } from '@core/theme';
import { Screenshot } from '@core/types';
import { formatBytes, formatDate } from '@core/utils';
import {
  SurfaceCard,
  AnimatedHeader,
  BodyMedium,
  LabelLarge,
  LabelMedium,
  Overline,
  Button,
  Toast,
} from '@shared/components';
import { useScannerStore } from './ScannerStore';

interface ScreenshotDetailScreenProps {
  screenshot: Screenshot;
  onBackPress: () => void;
}

export const ScreenshotDetailScreen: React.FC<ScreenshotDetailScreenProps> = ({
  screenshot: initialScreenshot,
  onBackPress,
}) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { toggleFavorite, toggleArchive, deleteSelected, toggleSelection } = useScannerStore();

  const [screenshot, setScreenshot] = useState<Screenshot>(initialScreenshot);
  const scrollY = useSharedValue(0);

  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastVariant, setToastVariant] = useState<'success' | 'error' | 'warning' | 'info'>('info');

  const showToast = useCallback((msg: string, variant: 'success' | 'error' | 'warning' | 'info' = 'info') => {
    setToastMessage(msg);
    setToastVariant(variant);
    setToastVisible(true);
  }, []);

  const handleToggleFavorite = async () => {
    await toggleFavorite(screenshot.id);
    const nextFavorite = !screenshot.isFavorite;
    setScreenshot((prev) => ({ ...prev, isFavorite: nextFavorite }));
    showToast(nextFavorite ? 'Added to Favorites' : 'Removed from Favorites', 'success');
  };

  const handleToggleArchive = async () => {
    await toggleArchive(screenshot.id);
    const nextArchived = !screenshot.isArchived;
    setScreenshot((prev) => ({ ...prev, isArchived: nextArchived }));
    showToast(nextArchived ? 'Screenshot Archived' : 'Screenshot Unarchived', 'success');
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Screenshot',
      'Are you sure you want to delete this screenshot from your library?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            toggleSelection(screenshot.id);
            await deleteSelected();
            onBackPress();
          },
        },
      ],
    );
  };

  const copyToClipboard = () => {
    if (screenshot.ocrText) {
      Clipboard.setString(screenshot.ocrText);
      showToast('Extracted text copied to clipboard', 'success');
    }
  };

  const headerLeftAction = (
    <Pressable onPress={onBackPress} hitSlop={8} style={styles.backButton} accessibilityRole="button" accessibilityLabel="Go back">
      <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
        <Path
          d="M15 19L8 12L15 5"
          stroke={theme.colors.onSurface}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </Pressable>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <StatusBar
        barStyle={theme.isDark ? 'light-content' : 'dark-content'}
        backgroundColor={theme.colors.background}
      />

      <AnimatedHeader
        scrollY={scrollY}
        title="Details"
        subtitle={screenshot.filename}
        leftAction={headerLeftAction}
        expandedHeight={90}
      />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: 90 + insets.top + 16,
            paddingBottom: insets.bottom + 40,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Full Image Preview */}
        <View style={[styles.imageCard, { backgroundColor: theme.colors.surfaceVariant }]}>
          <Image source={{ uri: screenshot.uri }} style={styles.mainImage} />
        </View>

        {/* Toolbar actions */}
        <View style={styles.toolbar}>
          <Pressable
            onPress={handleToggleFavorite}
            accessibilityRole="button"
            accessibilityLabel="Toggle favorite"
            style={[
              styles.toolBtn,
              { backgroundColor: theme.colors.surfaceContainer },
            ]}
          >
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
              <Path
                d="M12 21.35L10.55 20.03C5.4 15.36 2 12.28 2 8.5C2 5.42 4.42 3 7.5 3C9.24 3 10.91 3.81 12 5.09C13.09 3.81 14.76 3 16.5 3C19.58 3 22 5.42 22 8.5C22 12.28 18.6 15.36 13.45 20.04L12 21.35Z"
                stroke={screenshot.isFavorite ? theme.colors.primary : theme.colors.onSurfaceVariant}
                strokeWidth={2}
                fill={screenshot.isFavorite ? theme.colors.primary : 'none'}
              />
            </Svg>
            <LabelMedium color={screenshot.isFavorite ? theme.colors.primary : theme.colors.onSurfaceVariant} style={styles.toolLabel}>
              Favorite
            </LabelMedium>
          </Pressable>

          <Pressable
            onPress={handleToggleArchive}
            accessibilityRole="button"
            accessibilityLabel="Toggle archive"
            style={[
              styles.toolBtn,
              { backgroundColor: theme.colors.surfaceContainer },
            ]}
          >
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
              <Path
                d="M21 8V21H3V8M1 3H23V8H1V3ZM10 12H14V14H10V12Z"
                stroke={screenshot.isArchived ? theme.colors.primary : theme.colors.onSurfaceVariant}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill={screenshot.isArchived ? `${theme.colors.primary}15` : 'none'}
              />
            </Svg>
            <LabelMedium color={screenshot.isArchived ? theme.colors.primary : theme.colors.onSurfaceVariant} style={styles.toolLabel}>
              Archive
            </LabelMedium>
          </Pressable>

          <Pressable
            onPress={handleDelete}
            accessibilityRole="button"
            accessibilityLabel="Delete screenshot"
            style={[
              styles.toolBtn,
              { backgroundColor: `${theme.colors.error}08` },
            ]}
          >
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
              <Path
                d="M3 6H5H21M8 6V4C8 3.448 8.448 3 9 3H15C15.552 3 16 3.448 16 4V6M19 6V20C19 20.552 18.552 21 18 21H6C5.448 21 5 20.552 5 20V6"
                stroke={theme.colors.error}
                strokeWidth={2}
                strokeLinecap="round"
              />
            </Svg>
            <LabelMedium color={theme.colors.error} style={styles.toolLabel}>
              Delete
            </LabelMedium>
          </Pressable>
        </View>

        {/* OCR Text Card */}
        <SurfaceCard style={styles.textCard} elevation={1}>
          <View style={styles.cardHeader}>
            <Overline color={theme.colors.onSurfaceVariant}>Extracted Text</Overline>
            {screenshot.ocrText && (
              <Button onPress={copyToClipboard} variant="text" size="small" title="Copy" />
            )}
          </View>
          <BodyMedium style={[styles.ocrText, { color: theme.colors.onSurface }]}>
            {screenshot.ocrText || 'No text extracted from this screenshot yet.'}
          </BodyMedium>
        </SurfaceCard>

        {/* Metadata breakdown */}
        <SurfaceCard style={styles.metaCard} elevation={1}>
          <Overline color={theme.colors.onSurfaceVariant} style={styles.metaTitle}>File Metadata</Overline>
          
          <View style={styles.metaRow}>
            <BodyMedium color={theme.colors.onSurfaceVariant}>File Size</BodyMedium>
            <LabelLarge>{formatBytes(screenshot.sizeBytes)}</LabelLarge>
          </View>
          <View style={[styles.divider, { backgroundColor: theme.colors.divider }]} />
          
          <View style={styles.metaRow}>
            <BodyMedium color={theme.colors.onSurfaceVariant}>Resolution</BodyMedium>
            <LabelLarge>{screenshot.width} x {screenshot.height}</LabelLarge>
          </View>
          <View style={[styles.divider, { backgroundColor: theme.colors.divider }]} />
          
          <View style={styles.metaRow}>
            <BodyMedium color={theme.colors.onSurfaceVariant}>Created Date</BodyMedium>
            <LabelLarge>{formatDate(screenshot.createdAt)}</LabelLarge>
          </View>
        </SurfaceCard>
      </ScrollView>

      <Toast
        message={toastMessage}
        variant={toastVariant}
        visible={toastVisible}
        onDismiss={() => setToastVisible(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  backButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 20,
    gap: 16,
  },
  imageCard: {
    width: '100%',
    height: 380,
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  mainImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'contain',
  },
  toolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  toolBtn: {
    flex: 1,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 12,
    gap: 4,
    minHeight: 52,
  },
  toolLabel: {
    fontWeight: '600',
  },
  textCard: {
    gap: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    height: 32,
  },
  ocrText: {
    lineHeight: 22,
  },
  metaCard: {
    gap: 12,
  },
  metaTitle: {
    marginBottom: 4,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
});
