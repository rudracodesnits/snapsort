/**
 * SnapSort AI — Duplicate Compare Screen
 * Side-by-side review of similar screenshots with metadata breakdown and keeper selection
 */

import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  StyleSheet,
  Image,
  ScrollView,
  Pressable,
  StatusBar,
} from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@core/theme';
import { Screenshot, DuplicateGroup } from '@core/types';
import { formatBytes, formatDate } from '@core/utils';
import {
  AnimatedHeader,
  BodyMedium,
  BodySmall,
  LabelLarge,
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

  const [keepId, setKeepId] = useState<string>(group.representativeId || screenshots[0]?.id);
  const [activeTab, setActiveTab] = useState<'image' | 'text'>('image');

  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastVariant, setToastVariant] = useState<'success' | 'error' | 'warning' | 'info'>('info');

  const showToast = useCallback((msg: string, variant: 'success' | 'error' | 'warning' | 'info' = 'info') => {
    setToastMessage(msg);
    setToastVariant(variant);
    setToastVisible(true);
  }, []);

  const resolvedScreenshots = useMemo(() => {
    return screenshots.map((s) => {
      // Find recommendation: suggest keeping the one with largest size/dimensions
      const isBest = s.id === [...screenshots].sort((a, b) => b.sizeBytes - a.sizeBytes)[0].id;
      return { ...s, isRecommended: isBest };
    });
  }, [screenshots]);

  const handleResolve = async () => {
    await resolveGroup(group.id, keepId);
    showToast('Duplicates resolved successfully!', 'success');
    setTimeout(() => {
      onBackPress();
    }, 1200);
  };

  const headerLeftAction = (
    <Pressable onPress={onBackPress} hitSlop={8} style={styles.backButton}>
      <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
        <Path
          d="M15 19L8 12L15 5"
          stroke={theme.colors.onBackground}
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
        scrollY={useMemo(() => ({ value: 0 }), []) as never}
        title="Compare Duplicates"
        subtitle="Select the best version to keep"
        leftAction={headerLeftAction}
      />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: 80 + insets.top,
            paddingBottom: insets.bottom + 120,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Toggle tabs */}
        <View style={[styles.tabBar, { backgroundColor: theme.colors.surfaceVariant }]}>
          <Pressable
            onPress={() => setActiveTab('image')}
            style={[
              styles.tab,
              activeTab === 'image' && { backgroundColor: theme.colors.surface },
            ]}
          >
            <LabelLarge color={activeTab === 'image' ? theme.colors.primary : theme.colors.onSurfaceVariant}>
              Compare Images
            </LabelLarge>
          </Pressable>
          <Pressable
            onPress={() => setActiveTab('text')}
            style={[
              styles.tab,
              activeTab === 'text' && { backgroundColor: theme.colors.surface },
            ]}
          >
            <LabelLarge color={activeTab === 'text' ? theme.colors.primary : theme.colors.onSurfaceVariant}>
              Extracted Text
            </LabelLarge>
          </Pressable>
        </View>

        <View style={styles.compareGrid}>
          {resolvedScreenshots.map((item) => {
            const isSelected = keepId === item.id;

            return (
              <Animated.View
                entering={FadeIn.duration(300)}
                key={item.id}
                style={[
                  styles.compareCard,
                  {
                    borderColor: isSelected ? theme.colors.primary : theme.colors.outlineVariant,
                    backgroundColor: isSelected ? `${theme.colors.primary}05` : theme.colors.surface,
                  },
                ]}
              >
                {/* Image / Text View */}
                {activeTab === 'image' ? (
                  <View style={styles.imageContainer}>
                    <Image source={{ uri: item.uri }} style={styles.screenshotImage} />
                    {item.isRecommended && (
                      <View style={[styles.recommendedBadge, { backgroundColor: theme.colors.tertiary }]}>
                        <BodySmall color="#FFFFFF">Recommended</BodySmall>
                      </View>
                    )}
                  </View>
                ) : (
                  <ScrollView style={styles.textContainer}>
                    <BodyMedium style={styles.ocrText}>
                      {item.ocrText || 'No text extracted from this screenshot.'}
                    </BodyMedium>
                  </ScrollView>
                )}

                {/* Metadata List */}
                <View style={styles.metaContainer}>
                  <View style={styles.metaRow}>
                    <BodySmall color={theme.colors.onSurfaceVariant}>Size</BodySmall>
                    <LabelLarge>{formatBytes(item.sizeBytes)}</LabelLarge>
                  </View>
                  <View style={styles.metaRow}>
                    <BodySmall color={theme.colors.onSurfaceVariant}>Resolution</BodySmall>
                    <LabelLarge>{item.width} x {item.height}</LabelLarge>
                  </View>
                  <View style={styles.metaRow}>
                    <BodySmall color={theme.colors.onSurfaceVariant}>Date</BodySmall>
                    <LabelLarge>{formatDate(item.createdAt)}</LabelLarge>
                  </View>
                </View>

                {/* Keep Checkbox Button */}
                <Pressable
                  onPress={() => setKeepId(item.id)}
                  style={[
                    styles.keepButton,
                    {
                      backgroundColor: isSelected ? theme.colors.primary : theme.colors.surfaceVariant,
                    },
                  ]}
                >
                  <LabelLarge color={isSelected ? '#FFFFFF' : theme.colors.onSurfaceVariant}>
                    {isSelected ? '✓ Keeping This' : 'Keep This'}
                  </LabelLarge>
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
            {screenshots.length - 1} screenshots will be deleted
          </BodySmall>
          <LabelLarge color={theme.colors.primary}>
            Save {formatBytes(
              screenshots
                .filter((s) => s.id !== keepId)
                .reduce((sum, s) => sum + s.sizeBytes, 0),
            )}
          </LabelLarge>
        </View>
        <Button onPress={handleResolve} variant="filled" style={styles.resolveBtn} title="Confirm & Resolve Duplicates" />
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
  container: {
    flex: 1,
  },
  backButton: {
    padding: 4,
    marginRight: 8,
  },
  scrollContent: {
    paddingHorizontal: 16,
  },
  tabBar: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 4,
    marginBottom: 20,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 10,
  },
  compareGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  compareCard: {
    flex: 1,
    borderRadius: 20,
    borderWidth: 2,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  imageContainer: {
    width: '100%',
    height: 300,
    position: 'relative',
    backgroundColor: '#000000',
  },
  screenshotImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'contain',
  },
  recommendedBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  textContainer: {
    width: '100%',
    height: 300,
    padding: 12,
    backgroundColor: 'rgba(0,0,0,0.02)',
  },
  ocrText: {
    lineHeight: 20,
  },
  metaContainer: {
    padding: 14,
    gap: 8,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  keepButton: {
    margin: 14,
    marginTop: 0,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  actionFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
    gap: 12,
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
