/**
 * SnapSort AI — Duplicates Screen
 * Displays groups of similar screenshots with similarity scores and review actions
 */

import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Image,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import Animated, { FadeInDown, Layout } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@core/theme';
import { getDatabase } from '@core/database';
import { Screenshot, DuplicateGroup } from '@core/types';
import { formatBytes, similarityToPercent } from '@core/utils';
import {
  GlassCard,
  HeadlineMedium,
  TitleMedium,
  BodyMedium,
  BodySmall,
  LabelMedium,
  Button,
  EmptyState,
  Toast,
} from '@shared/components';
import { useDuplicateStore } from '../index';


interface DuplicatesScreenProps {
  onReviewGroup: (group: DuplicateGroup, screenshots: Screenshot[]) => void;
}

export const DuplicatesScreen: React.FC<DuplicatesScreenProps> = ({
  onReviewGroup,
}) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const {
    duplicateGroups,
    isScanning,
    isLoading,
    totalDuplicates,
    scanForDuplicates,
    loadDuplicateGroups,
    resolveGroup,
  } = useDuplicateStore();

  const [groupScreenshots, setGroupScreenshots] = useState<Record<string, Screenshot[]>>({});
  const [loadingScreenshots, setLoadingScreenshots] = useState(false);

  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastVariant, setToastVariant] = useState<'success' | 'error' | 'warning' | 'info'>('info');

  const showToast = useCallback((msg: string, variant: 'success' | 'error' | 'warning' | 'info' = 'info') => {
    setToastMessage(msg);
    setToastVariant(variant);
    setToastVisible(true);
  }, []);

  const fetchScreenshotsForGroups = useCallback(() => {
    try {
      setLoadingScreenshots(true);
      const db = getDatabase();
      const result = db.execute(`
        SELECT s.*, o.extracted_text as ocr_text
        FROM screenshots s
        LEFT JOIN ocr_results o ON s.id = o.screenshot_id
        WHERE s.duplicate_group_id IS NOT NULL
      `);

      const mapped: Record<string, Screenshot[]> = {};
      if (result.rows) {
        for (let i = 0; i < result.rows.length; i++) {
          const row = result.rows.item(i);
          const gId = row.duplicate_group_id as string;
          if (!mapped[gId]) {
            mapped[gId] = [];
          }
          mapped[gId].push({
            id: row.id,
            uri: row.uri,
            filename: row.filename,
            width: row.width,
            height: row.height,
            sizeBytes: row.size_bytes,
            createdAt: row.created_at,
            modifiedAt: row.modified_at,
            hash: row.hash,
            categoryId: row.category_id,
            isFavorite: Boolean(row.is_favorite),
            isArchived: Boolean(row.is_archived),
            isDuplicate: Boolean(row.is_duplicate),
            duplicateGroupId: gId,
            ocrText: row.ocr_text,
            thumbnailUri: row.thumbnail_uri,
          });
        }
      }
      setGroupScreenshots(mapped);
    } catch (err) {
      console.error('[DuplicatesScreen] Failed to fetch screenshots:', err);
    } finally {
      setLoadingScreenshots(false);
    }
  }, []);

  useEffect(() => {
    loadDuplicateGroups();
  }, [loadDuplicateGroups]);

  useEffect(() => {
    if (duplicateGroups.length > 0) {
      fetchScreenshotsForGroups();
    } else {
      setGroupScreenshots({});
    }
  }, [duplicateGroups, fetchScreenshotsForGroups]);

  const handleScan = async () => {
    await scanForDuplicates();
    showToast('Scan completed. Duplicate groups updated.', 'success');
  };

  const handleAutoClean = async (groupId: string, screenshots: Screenshot[]) => {
    // Keep the largest file size screenshot
    const best = [...screenshots].sort((a, b) => b.sizeBytes - a.sizeBytes)[0];
    await resolveGroup(groupId, best.id);
    const saved = screenshots.reduce((sum, s) => sum + s.sizeBytes, 0) - best.sizeBytes;
    showToast(`Kept best image. Saved ${formatBytes(saved)}!`, 'success');
  };

  const renderGroupCard = (group: DuplicateGroup, index: number) => {
    const screenshots = groupScreenshots[group.id] || [];
    if (screenshots.length === 0) return null;

    const repScreenshot = screenshots.find((s) => s.id === group.representativeId) || screenshots[0];
    const totalSize = screenshots.reduce((sum, s) => sum + s.sizeBytes, 0);
    const potentialSavings = totalSize - repScreenshot.sizeBytes;

    return (
      <Animated.View
        key={group.id}
        entering={FadeInDown.delay(index * 50).springify()}
        layout={Layout.springify()}
      >
        <GlassCard style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.badgeContainer}>
              <View style={[styles.badge, { backgroundColor: theme.colors.error }]}>
                <LabelMedium color={theme.colors.onError}>
                  {screenshots.length} duplicates
                </LabelMedium>
              </View>
              <View style={[styles.badge, { backgroundColor: theme.colors.primaryContainer }]}>
                <LabelMedium color={theme.colors.onPrimaryContainer}>
                  {similarityToPercent(group.similarityScore)} Match
                </LabelMedium>
              </View>
            </View>
            <BodySmall color={theme.colors.onSurfaceVariant}>
              Save {formatBytes(potentialSavings)}
            </BodySmall>
          </View>

          {/* Horizontal image preview list */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.imageScroll}>
            {screenshots.map((item) => (
              <View key={item.id} style={styles.imageWrapper}>
                <Image source={{ uri: item.uri }} style={styles.previewImage} />
                {item.id === group.representativeId && (
                  <View style={[styles.bestBadge, { backgroundColor: theme.colors.primary }]}>
                    <LabelMedium color="#FFFFFF">Best Match</LabelMedium>
                  </View>
                )}
              </View>
            ))}
          </ScrollView>

          <View style={styles.actions}>
            <Button
              onPress={() => onReviewGroup(group, screenshots)}
              variant="tonal"
              style={styles.actionBtn}
              title="Review Compare"
            />
            <Button
              onPress={() => handleAutoClean(group.id, screenshots)}
              variant="filled"
              style={styles.actionBtn}
              title="Keep Best"
            />
          </View>
        </GlassCard>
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
          <HeadlineMedium>Duplicate Detector</HeadlineMedium>
          <BodySmall color={theme.colors.onSurfaceVariant}>
            Find and remove visually similar or identical screenshots
          </BodySmall>
        </View>

        {/* Storage stats card */}
        {duplicateGroups.length > 0 && (
          <GlassCard style={styles.statsCard}>
            <View style={styles.statIconContainer}>
              <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M19 11H5M19 11C20.105 11 21 11.895 21 13V19C21 20.105 20.105 21 19 21H5C3.895 21 3 20.105 3 19V13C3 11.895 3.895 11 5 11M19 11V5C19 3.895 18.105 3 17 3H7C5.895 3 5 3.895 5 5V11"
                  stroke={theme.colors.primary}
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            </View>
            <View style={styles.statTextContainer}>
              <TitleMedium>{totalDuplicates} duplicates found</TitleMedium>
              <BodySmall color={theme.colors.onSurfaceVariant}>
                Ready to reclaim storage from similar images
              </BodySmall>
            </View>
          </GlassCard>
        )}

        {(isLoading || loadingScreenshots || isScanning) ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <BodyMedium style={{ marginTop: 12 }}>
              {isScanning ? 'Computing perceptual hashes...' : 'Analyzing gallery...'}
            </BodyMedium>
          </View>
        ) : duplicateGroups.length === 0 ? (
          <EmptyState
            variant="scan-required"
            title="Scan for Duplicates"
            description="Find duplicate screenshots using advanced perceptual hash matching."
            actionLabel="Scan Gallery"
            onAction={handleScan}
          />
        ) : (
          <View style={styles.groupList}>
            <View style={styles.actionHeader}>
              <Button onPress={handleScan} variant="outlined" icon={
                <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
                  <Path
                    d="M4 4V9H9M20 20V15H15M20 9A9 9 0 0 0 5.64 5.64L4 9M4 15A9 9 0 0 0 18.36 18.36L20 15"
                    stroke={theme.colors.primary}
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </Svg>
              } title="Rescan Gallery" />
            </View>
            {duplicateGroups.map((group, index) => renderGroupCard(group, index))}
          </View>
        )}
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
  scrollContent: {
    paddingHorizontal: 16,
  },
  header: {
    gap: 4,
    marginBottom: 20,
  },
  statsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 16,
    padding: 16,
  },
  statIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statTextContainer: {
    flex: 1,
    gap: 2,
  },
  loadingContainer: {
    paddingVertical: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupList: {
    gap: 16,
  },
  actionHeader: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 8,
  },
  card: {
    gap: 14,
    padding: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  badgeContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  imageScroll: {
    flexDirection: 'row',
  },
  imageWrapper: {
    marginRight: 10,
    position: 'relative',
  },
  previewImage: {
    width: 100,
    height: 160,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.05)',
  },
  bestBadge: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    right: 8,
    paddingVertical: 2,
    borderRadius: 6,
    alignItems: 'center',
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
  actionBtn: {
    flex: 1,
  },
});
