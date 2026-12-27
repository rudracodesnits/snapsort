import { useFocusEffect } from '@react-navigation/native';
/**
 * SnapSort AI — Duplicates Screen
 * Groups of similar screenshots with perceptual similarity scores and cleanup actions
 */

import React, { useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, ScrollView, Image, StatusBar } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../../app/navigation/types';
import Animated, { FadeInDown, Layout } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@core/theme';
import { rows } from '@core/database/library';
import { mapRow } from '../../scanner/data/ScreenshotDAO';
import { Screenshot, DuplicateGroup } from '@core/types';
import { formatBytes, similarityToPercent } from '@core/utils';
import {
  SurfaceCard,
  HeadlineMedium,
  TitleSmall,
  BodyMedium,
  BodySmall,
  LabelSmall,
  Button,
  EmptyState,
  ProgressRing,
  Toast,
} from '@shared/components';
import { useDuplicateStore } from '../index';

interface DuplicatesScreenProps {}

export const DuplicatesScreen: React.FC<DuplicatesScreenProps> = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const {
    duplicateGroups,
    isScanning,
    isLoading,

    scanForDuplicates,
    loadDuplicateGroups,
  } = useDuplicateStore();

  const [groupScreenshots, setGroupScreenshots] = useState<Record<string, Screenshot[]>>({});
  const [loadingScreenshots, setLoadingScreenshots] = useState(false);

  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastVariant, setToastVariant] = useState<'success' | 'error' | 'warning' | 'info'>(
    'info',
  );

  const showToast = useCallback(
    (msg: string, variant: 'success' | 'error' | 'warning' | 'info' = 'info') => {
      setToastMessage(msg);
      setToastVariant(variant);
      setToastVisible(true);
    },
    [],
  );

  const fetchScreenshotsForGroups = useCallback(async () => {
    try {
      setLoadingScreenshots(true);
      const mapped: Record<string, Screenshot[]> = {};
      const screenshots = rows(
        'SELECT s.*,o.extracted_text AS ocr_text FROM library s LEFT JOIN ocr_results o ON s.id=o.screenshot_id WHERE is_duplicate=1',
      ).map(mapRow);
      for (const item of screenshots) {
        const gId = item.duplicateGroupId;
        if (gId) {
          if (!mapped[gId]) mapped[gId] = [];
          mapped[gId].push(item);
        }
      }
      setGroupScreenshots(mapped);
    } catch (err) {
      console.error('[DuplicatesScreen] Failed to fetch screenshots:', err);
    } finally {
      setLoadingScreenshots(false);
    }
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      loadDuplicateGroups();
    }, [loadDuplicateGroups]),
  );

  useEffect(() => {
    if (duplicateGroups.length > 0) {
      fetchScreenshotsForGroups();
    } else {
      setGroupScreenshots({});
    }
  }, [duplicateGroups, fetchScreenshotsForGroups]);

  const handleScan = async () => {
    if (!(await scanForDuplicates())) return;
    showToast('Scan completed. Duplicate groups updated.', 'success');
  };

  const renderGroupCard = (group: DuplicateGroup, index: number) => {
    const screenshots = groupScreenshots[group.id] || [];
    if (screenshots.length === 0) return null;

    const repScreenshot =
      screenshots.find((s) => s.id === group.representativeId) || screenshots[0];
    const totalSize = screenshots.reduce(
      (sum, s) => sum + (s.isFavorite && s.id !== repScreenshot.id ? 0 : s.sizeBytes),
      0,
    );
    const potentialSavings = totalSize - repScreenshot.sizeBytes;
    const similarityStr =
      group.similarityScore === 1
        ? '100%'
        : similarityToPercent(Math.min(0.99, group.similarityScore));

    return (
      <Animated.View
        key={group.id}
        entering={FadeInDown.delay(Math.min(index, 5) * 55).springify()}
        layout={Layout.springify()}
      >
        <SurfaceCard elevation={1} padding={14} style={styles.card}>
          {/* Card header */}
          <View style={styles.cardHeader}>
            <View style={styles.badges}>
              <View
                style={[
                  styles.badge,
                  {
                    backgroundColor: `${theme.colors.error}14`,
                    borderColor: `${theme.colors.error}30`,
                    borderWidth: 1,
                  },
                ]}
              >
                <LabelSmall color={theme.colors.error} style={{ fontWeight: '600' }}>
                  {screenshots.length} {group.similarityScore === 1 ? 'exact' : 'similar'}
                </LabelSmall>
              </View>
              <View style={[styles.badge, { backgroundColor: theme.colors.primaryMuted }]}>
                <LabelSmall color={theme.colors.primary} style={{ fontWeight: '600' }}>
                  {similarityStr} match
                </LabelSmall>
              </View>
            </View>
            <BodySmall color={theme.colors.success} style={{ fontWeight: '600' }}>
              Save {formatBytes(potentialSavings)}
            </BodySmall>
          </View>

          {/* Image preview row */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.imageRow}>
            {screenshots.map((item) => (
              <View key={item.id} style={styles.imageWrapper}>
                <Image source={{ uri: item.uri }} style={styles.previewImage} />
                {item.id === group.representativeId && (
                  <View style={[styles.bestBadge, { backgroundColor: theme.colors.primary }]}>
                    <LabelSmall color="#FFFFFF" style={{ fontWeight: '600', fontSize: 10 }}>
                      BEST
                    </LabelSmall>
                  </View>
                )}
              </View>
            ))}
          </ScrollView>

          {/* Actions */}
          <View style={styles.actions}>
            <Button
              onPress={() => navigation.navigate('DuplicateCompare', { group, screenshots })}
              variant="outlined"
              size="small"
              style={styles.actionBtn}
              title="Review"
            />
          </View>
        </SurfaceCard>
      </Animated.View>
    );
  };

  const showLoading = isLoading || loadingScreenshots || isScanning;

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
          <HeadlineMedium>Duplicates</HeadlineMedium>
          <BodySmall color={theme.colors.onSurfaceVariant}>
            Find and remove visually similar screenshots
          </BodySmall>
        </View>

        {/* Summary bar when groups found */}
        {duplicateGroups.length > 0 && !showLoading && (
          <Animated.View entering={FadeInDown.delay(80).springify()}>
            <SurfaceCard elevation={1} padding={14} style={styles.summaryCard}>
              <View
                style={[styles.summaryIconCircle, { backgroundColor: theme.colors.primaryMuted }]}
              >
                <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                  <Path
                    d="M8 16H6C4.9 16 4 15.1 4 14V6C4 4.9 4.9 4 6 4H14C15.1 4 16 4.9 16 6V8M10 20H18C19.1 20 20 19.1 20 18V10C20 8.9 19.1 8 18 8H10C8.9 8 8 8.9 8 10V18C8 19.1 8.9 20 10 20Z"
                    stroke={theme.colors.primary}
                    strokeWidth={2}
                    strokeLinecap="round"
                  />
                </Svg>
              </View>
              <View style={styles.summaryText}>
                <TitleSmall style={{ fontWeight: '600' }}>
                  {duplicateGroups.length} groups for review
                </TitleSmall>
                <BodySmall color={theme.colors.onSurfaceVariant}>
                  Review below and remove unnecessary copies
                </BodySmall>
              </View>
            </SurfaceCard>
          </Animated.View>
        )}

        {showLoading ? (
          <View style={styles.loadingContainer}>
            <ProgressRing progress={0.5} size={44} showPercentage={false} />
            <BodyMedium color={theme.colors.onSurfaceVariant} style={{ marginTop: 12 }}>
              {isScanning ? 'Computing perceptual hashes...' : 'Analyzing gallery...'}
            </BodyMedium>
          </View>
        ) : duplicateGroups.length === 0 ? (
          <EmptyState
            variant="no-duplicates"
            title="No Duplicates Found"
            description="Use the scan button to find similar screenshots using perceptual hash matching."
            actionLabel="Scan Gallery"
            onAction={handleScan}
          />
        ) : (
          <View style={styles.groupList}>
            <View style={styles.actionHeader}>
              <Button
                onPress={handleScan}
                variant="outlined"
                size="small"
                icon={
                  <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
                    <Path
                      d="M4 4V9H9M20 20V15H15M20 9A9 9 0 0 0 5.64 5.64L4 9M4 15A9 9 0 0 0 18.36 18.36L20 15"
                      stroke={theme.colors.primary}
                      strokeWidth={2}
                      strokeLinecap="round"
                    />
                  </Svg>
                }
                title="Rescan"
              />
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
  container: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 20,
    gap: 14,
  },
  header: {
    gap: 4,
  },
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  summaryIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryText: {
    flex: 1,
    gap: 2,
  },
  loadingContainer: {
    paddingVertical: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupList: {
    gap: 12,
  },
  actionHeader: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 4,
  },
  card: {
    gap: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  badges: {
    flexDirection: 'row',
    gap: 6,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
  },
  imageRow: {
    flexDirection: 'row',
  },
  imageWrapper: {
    marginRight: 8,
    position: 'relative',
  },
  previewImage: {
    width: 96,
    height: 152,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.05)',
  },
  bestBadge: {
    position: 'absolute',
    bottom: 7,
    left: 7,
    right: 7,
    paddingVertical: 3,
    borderRadius: 5,
    alignItems: 'center',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  actionBtn: {
    flex: 1,
  },
});
