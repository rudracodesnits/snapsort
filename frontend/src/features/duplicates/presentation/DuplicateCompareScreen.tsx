/**
 * SnapSort AI — Duplicate Compare Screen
 * Side-by-side review of similar screenshots with metadata breakdown and keeper selection
 */

import React, { useState, useMemo, useCallback } from 'react';
import { View, StyleSheet, Image, ScrollView, Pressable, StatusBar } from 'react-native';
import Animated, { FadeIn, useSharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@core/theme';
import { Screenshot, DuplicateGroup } from '@core/types';
import { formatBytes, formatDate } from '@core/utils';
import {
  AnimatedHeader,
  BodySmall,
  LabelLarge,
  LabelMedium,
  LabelSmall,
  Overline,
  Button,
  Toast,
} from '@shared/components';
import { useDuplicateStore } from '../index';

interface DuplicateCompareScreenProps {
  group: DuplicateGroup;
  screenshots: Screenshot[];
  onBackPress: () => void;
}

export const DuplicateCompareScreen: React.FC<DuplicateCompareScreenProps> = ({
  group,
  screenshots,
  onBackPress,
}) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { resolveGroup } = useDuplicateStore();
  const scrollY = useSharedValue(0);

  const [keepId, setKeepId] = useState<string>(group.representativeId || screenshots[0]?.id);
  const [activeTab, setActiveTab] = useState<'image' | 'text'>('image');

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

  const resolvedScreenshots = useMemo(() => {
    return screenshots.map((s) => {
      const isBest = s.id === group.representativeId;
      return { ...s, isRecommended: isBest };
    });
  }, [screenshots, group.representativeId]);

  const handleResolve = async () => {
    if (!(await resolveGroup(group.id, keepId))) return;
    showToast('Selected photos moved to trash', 'success');
    setTimeout(() => {
      onBackPress();
    }, 1200);
  };

  const headerLeftAction = (
    <Pressable
      onPress={onBackPress}
      hitSlop={8}
      style={styles.backButton}
      accessibilityRole="button"
      accessibilityLabel="Go back"
    >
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
        title="Compare"
        subtitle="Keep the best version"
        leftAction={headerLeftAction}
        expandedHeight={90}
      />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: 90 + insets.top + 16,
            paddingBottom: insets.bottom + 140,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Toggle tabs (segmented control) */}
        <View
          style={[
            styles.tabBar,
            {
              backgroundColor: theme.colors.surfaceVariant,
              borderColor: theme.colors.outlineVariant,
            },
          ]}
        >
          <Pressable
            onPress={() => setActiveTab('image')}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === 'image' }}
            style={[
              styles.tab,
              activeTab === 'image' && {
                backgroundColor: theme.colors.surface,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: theme.isDark ? 0.4 : 0.08,
                shadowRadius: 1.5,
                elevation: 2,
              },
            ]}
          >
            <LabelMedium
              color={activeTab === 'image' ? theme.colors.primary : theme.colors.onSurfaceVariant}
              style={activeTab === 'image' && { fontWeight: '600' }}
            >
              Compare Images
            </LabelMedium>
          </Pressable>
          <Pressable
            onPress={() => setActiveTab('text')}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === 'text' }}
            style={[
              styles.tab,
              activeTab === 'text' && {
                backgroundColor: theme.colors.surface,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: theme.isDark ? 0.4 : 0.08,
                shadowRadius: 1.5,
                elevation: 2,
              },
            ]}
          >
            <LabelMedium
              color={activeTab === 'text' ? theme.colors.primary : theme.colors.onSurfaceVariant}
              style={activeTab === 'text' && { fontWeight: '600' }}
            >
              Extracted Text
            </LabelMedium>
          </Pressable>
        </View>

        <View style={styles.compareGrid}>
          {resolvedScreenshots.map((item) => {
            const isSelected = keepId === item.id;

            return (
              <Animated.View
                entering={FadeIn.duration(260)}
                key={item.id}
                style={[
                  styles.compareCard,
                  {
                    borderColor: isSelected ? theme.colors.primary : theme.colors.outlineVariant,
                    backgroundColor: theme.colors.surface,
                  },
                ]}
              >
                {/* Image / Text View */}
                {activeTab === 'image' ? (
                  <View
                    style={[
                      styles.imageContainer,
                      { backgroundColor: theme.colors.surfaceVariant },
                    ]}
                  >
                    <Image source={{ uri: item.uri }} style={styles.screenshotImage} />
                    {item.isRecommended && (
                      <View
                        style={[
                          styles.recommendedBadge,
                          { backgroundColor: theme.colors.tertiary },
                        ]}
                      >
                        <LabelSmall color="#FFFFFF" style={{ fontWeight: '700' }}>
                          RECOMMENDED
                        </LabelSmall>
                      </View>
                    )}
                  </View>
                ) : (
                  <ScrollView
                    style={[styles.textContainer, { backgroundColor: theme.colors.surfaceVariant }]}
                  >
                    <BodySmall style={[styles.ocrText, { color: theme.colors.onSurface }]}>
                      {item.ocrText || 'No text extracted.'}
                    </BodySmall>
                  </ScrollView>
                )}

                {/* Metadata List */}
                <View style={styles.metaContainer}>
                  <View style={styles.metaRow}>
                    <Overline color={theme.colors.onSurfaceVariant}>Size</Overline>
                    <LabelMedium color={theme.colors.onSurface}>
                      {formatBytes(item.sizeBytes)}
                    </LabelMedium>
                  </View>
                  <View style={styles.metaRow}>
                    <Overline color={theme.colors.onSurfaceVariant}>Res</Overline>
                    <LabelMedium color={theme.colors.onSurface}>
                      {item.width}×{item.height}
                    </LabelMedium>
                  </View>
                  <View style={styles.metaRow}>
                    <Overline color={theme.colors.onSurfaceVariant}>Date</Overline>
                    <LabelMedium color={theme.colors.onSurface}>
                      {formatDate(item.createdAt)}
                    </LabelMedium>
                  </View>
                </View>

                {/* Keep Checkbox Button */}
                <Pressable
                  onPress={() => setKeepId(item.id)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: isSelected }}
                  style={[
                    styles.keepButton,
                    {
                      backgroundColor: isSelected
                        ? theme.colors.primary
                        : theme.colors.surfaceVariant,
                    },
                  ]}
                >
                  <LabelMedium
                    color={isSelected ? theme.colors.onPrimary : theme.colors.onSurfaceVariant}
                    style={{ fontWeight: '600' }}
                  >
                    {isSelected ? '✓ Keeping' : 'Keep This'}
                  </LabelMedium>
                </Pressable>
              </Animated.View>
            );
          })}
        </View>
      </ScrollView>

      {/* Floating Action Bar */}
      <View
        style={[
          styles.actionFooter,
          {
            backgroundColor: theme.colors.surface,
            borderTopColor: theme.colors.outlineVariant,
            paddingBottom: insets.bottom + 16,
          },
        ]}
      >
        <View style={styles.footerInfo}>
          <BodySmall color={theme.colors.onSurfaceVariant}>
            {screenshots.filter((s) => s.id !== keepId && !s.isFavorite).length} for trash review
          </BodySmall>
          <LabelLarge color={theme.colors.primary} style={{ fontWeight: '600' }}>
            Review{' '}
            {formatBytes(
              screenshots
                .filter((s) => s.id !== keepId && !s.isFavorite)
                .reduce((sum, s) => sum + s.sizeBytes, 0),
            )}
          </LabelLarge>
        </View>
        <Button
          onPress={handleResolve}
          variant="filled"
          style={styles.resolveBtn}
          title="Trash others except favorites"
        />
      </View>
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
  backButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 20,
  },
  tabBar: {
    flexDirection: 'row',
    borderRadius: 10,
    padding: 3,
    borderWidth: 1,
    marginBottom: 16,
  },
  tab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 7,
  },
  compareGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  compareCard: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1.5,
    overflow: 'hidden',
  },
  imageContainer: {
    width: '100%',
    height: 280,
    position: 'relative',
  },
  screenshotImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'contain',
  },
  recommendedBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 5,
  },
  textContainer: {
    width: '100%',
    height: 280,
    padding: 10,
  },
  ocrText: {
    lineHeight: 18,
  },
  metaContainer: {
    padding: 12,
    gap: 6,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  keepButton: {
    margin: 12,
    marginTop: 2,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  actionFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 20,
    paddingTop: 14,
    gap: 10,
  },
  footerInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  resolveBtn: {
    width: '100%',
  },
});
