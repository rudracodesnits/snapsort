/**
 * SnapSort AI — Settings Screen
 * Preferences, automation toggles, and data management with cleaner visual language
 */

import React from 'react';
import { View, StyleSheet, Switch, Pressable, ScrollView, StatusBar, Alert } from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@core/theme';
import { run } from '@core/database/library';
import { withTransaction } from '@core/database';
import FastImage from 'react-native-fast-image';
import { useSearchStore } from '../../search';
import { MMKVStorage } from '@core/storage';
import { cancelScan, useScannerStore } from '../../scanner/presentation/ScannerStore';
import { processOCR, pauseOCR } from '../../ocr';
import { access } from '../../scanner/data/access';
import {
  SurfaceCard,
  HeadlineMedium,
  TitleSmall,
  BodySmall,
  LabelMedium,
  Overline,
  Button,
} from '@shared/components';
import { useSettingsStore } from './SettingsStore';
import { TextInput } from 'react-native';

export const SettingsScreen: React.FC = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { settings, updateSettings, resetSettings } = useSettingsStore();

  const handleResetApp = () => {
    Alert.alert(
      'Reset Application',
      'This will erase all indexed screenshots, category mappings, collections, and OCR text on this device. Gallery photos will stay untouched. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset Everything',
          style: 'destructive',
          onPress: async () => {
            try {
              cancelScan();
              withTransaction(() => {
                for (const table of [
                  'screenshots',
                  'duplicate_groups',
                  'tags',
                  'cleanup_history',
                  'scan_state',
                  'classification_rules',
                ])
                  run('DELETE FROM ' + table);
                run("DELETE FROM collections WHERE type='user'");
                run('DELETE FROM categories WHERE is_system=0');
              });
              MMKVStorage.clearAll();
              useSearchStore.getState().clearSearch();
              useSearchStore.getState().loadRecentSearches();
              await FastImage.clearMemoryCache();
              await FastImage.clearDiskCache();
              useScannerStore.getState().clearSelection();
              await useScannerStore.getState().loadScreenshots();
              resetSettings();
              Alert.alert('Done', 'Application data has been reset.');
            } catch (err) {
              Alert.alert('Error', 'Failed to reset application data.');
            }
          },
        },
      ],
    );
  };

  const renderToggleRow = (
    title: string,
    description: string,
    value: boolean,
    onValueChange: (val: boolean) => void,
  ) => (
    <View style={styles.toggleRow}>
      <View style={styles.toggleText}>
        <TitleSmall style={{ fontWeight: '500' }}>{title}</TitleSmall>
        <BodySmall color={theme.colors.onSurfaceVariant}>{description}</BodySmall>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: theme.colors.outlineVariant, true: `${theme.colors.primary}60` }}
        thumbColor={value ? theme.colors.primary : theme.colors.onSurfaceDisabled}
        accessibilityRole="switch"
        accessibilityState={{ checked: value }}
      />
    </View>
  );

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
            paddingTop: insets.top + 20,
            paddingBottom: insets.bottom + 88,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <HeadlineMedium>Settings</HeadlineMedium>
          <BodySmall color={theme.colors.onSurfaceVariant}>
            Manage preferences, scanning, and data
          </BodySmall>
        </View>

        <View style={styles.sections}>
          {/* ── Automation ── */}
          <View style={styles.section}>
            <Overline color={theme.colors.onSurfaceVariant} style={styles.sectionLabel}>
              Automation
            </Overline>
            <SurfaceCard elevation={1} padding={0} style={styles.card}>
              <View style={styles.cardInner}>
                {renderToggleRow(
                  'Auto Scan Gallery',
                  'Detect and scan new screenshots on launch',
                  settings.autoScan,
                  (val) => updateSettings({ autoScan: val }),
                )}
                <View style={[styles.divider, { backgroundColor: theme.colors.divider }]} />
                {renderToggleRow(
                  'Auto OCR Processing',
                  'Read new images while SnapSort is open',
                  settings.autoOCR,
                  (val) => {
                    updateSettings({ autoOCR: val });
                    if (val) void processOCR(true);
                    else pauseOCR();
                  },
                )}
              </View>
            </SurfaceCard>
          </View>

          {/* ── Preferences ── */}
          <View style={styles.section}>
            <Overline color={theme.colors.onSurfaceVariant} style={styles.sectionLabel}>
              Preferences
            </Overline>
            <SurfaceCard elevation={1} padding={0} style={styles.card}>
              <View style={styles.cardInner}>
                {renderToggleRow(
                  'Devanagari OCR',
                  'For new images. Turn off for Latin.',
                  !!settings.devanagari,
                  (val) => updateSettings({ devanagari: val }),
                )}
                {renderToggleRow(
                  'Background indexing',
                  'Periodic checks with full photo access',
                  !!settings.background,
                  (val) => updateSettings({ background: val }),
                )}
                {settings.background && (
                  <>
                    {renderToggleRow(
                      'Charging only',
                      'Wait until plugged in',
                      settings.chargingOnly ?? true,
                      (val) => updateSettings({ chargingOnly: val }),
                    )}
                    {renderToggleRow(
                      'Battery saver',
                      'Check less frequently',
                      settings.batterySaver ?? true,
                      (val) => updateSettings({ batterySaver: val }),
                    )}
                    {renderToggleRow(
                      'Compare duplicates',
                      'Compute fingerprints during checks',
                      !!settings.backgroundDuplicates,
                      (val) => updateSettings({ backgroundDuplicates: val }),
                    )}
                  </>
                )}
                <Button
                  title="Select photo access"
                  onPress={async () => {
                    await access(true);
                    run('DELETE FROM scan_state');
                    await useScannerStore.getState().startScan(true);
                  }}
                />
                {(['includeFolders', 'excludeFolders'] as const).map((key) => (
                  <View key={key}>
                    <TitleSmall>
                      {key === 'includeFolders' ? 'Include albums' : 'Exclude albums'} · new imports
                    </TitleSmall>
                    <TextInput
                      style={{ color: theme.colors.onSurface }}
                      placeholderTextColor={theme.colors.onSurfaceVariant}
                      placeholder="Album names, comma separated"
                      defaultValue={settings[key]}
                      onChangeText={(value) => {
                        run('DELETE FROM scan_state');
                        updateSettings({ [key]: value });
                      }}
                    />
                  </View>
                ))}
                <TitleSmall>Review after this many days</TitleSmall>
                <TextInput
                  style={{ color: theme.colors.onSurface }}
                  keyboardType="number-pad"
                  defaultValue={String(settings.oldDays ?? 90)}
                  onEndEditing={(event) =>
                    updateSettings({ oldDays: Math.max(1, Number(event.nativeEvent.text) || 90) })
                  }
                />
                {/* Theme toggle */}
                <View style={styles.toggleRow}>
                  <View style={styles.toggleText}>
                    <TitleSmall style={{ fontWeight: '500' }}>Appearance</TitleSmall>
                    <BodySmall color={theme.colors.onSurfaceVariant}>
                      {settings.theme.charAt(0).toUpperCase() + settings.theme.slice(1)} mode
                    </BodySmall>
                  </View>
                  <View
                    style={[
                      styles.segmented,
                      {
                        backgroundColor: theme.colors.surfaceVariant,
                        borderColor: theme.colors.outlineVariant,
                      },
                    ]}
                  >
                    {(['light', 'dark', 'system'] as const).map((t) => {
                      const isSelected = settings.theme === t;
                      return (
                        <Pressable
                          key={t}
                          onPress={() => updateSettings({ theme: t })}
                          accessibilityRole="radio"
                          accessibilityState={{ selected: isSelected }}
                          style={[
                            styles.segmentBtn,
                            isSelected && {
                              backgroundColor: theme.colors.surface,
                              shadowColor: '#000',
                              shadowOffset: { width: 0, height: 1 },
                              shadowOpacity: theme.isDark ? 0.4 : 0.12,
                              shadowRadius: 2,
                              elevation: 2,
                            },
                          ]}
                        >
                          <LabelMedium
                            color={
                              isSelected ? theme.colors.primary : theme.colors.onSurfaceVariant
                            }
                            style={isSelected && { fontWeight: '600' }}
                          >
                            {t === 'system' ? 'Auto' : t.charAt(0).toUpperCase() + t.slice(1)}
                          </LabelMedium>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              </View>
            </SurfaceCard>
          </View>

          {/* ── Data & Reset ── */}
          <View style={styles.section}>
            <Overline color={theme.colors.onSurfaceVariant} style={styles.sectionLabel}>
              Data
            </Overline>
            <SurfaceCard elevation={1} padding={16} style={styles.card}>
              <View style={styles.resetRow}>
                <View style={styles.toggleText}>
                  <TitleSmall style={{ fontWeight: '500' }}>Reset Database</TitleSmall>
                  <BodySmall color={theme.colors.onSurfaceVariant}>
                    Clear all indices and categorization data
                  </BodySmall>
                </View>
                <Button onPress={handleResetApp} variant="destructive" size="small" title="Reset" />
              </View>
            </SurfaceCard>
          </View>

          {/* App info */}
          <View style={styles.info}>
            <BodySmall color={theme.colors.onSurfaceVariant}>SnapSort AI</BodySmall>
            <BodySmall color={theme.colors.onSurfaceDisabled}>Version 1.0.0</BodySmall>
          </View>
        </View>
      </ScrollView>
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
    marginBottom: 24,
  },
  sections: {
    gap: 20,
  },
  section: {
    gap: 8,
  },
  sectionLabel: {
    marginLeft: 2,
  },
  card: {
    overflow: 'hidden',
  },
  cardInner: {
    paddingVertical: 4,
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  toggleText: {
    flex: 1,
    gap: 2,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 16,
  },
  segmented: {
    flexDirection: 'row',
    borderRadius: 9,
    padding: 3,
    borderWidth: 1,
  },
  segmentBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 7,
    minWidth: 48,
    alignItems: 'center',
  },
  resetRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 16,
  },
  info: {
    alignItems: 'center',
    gap: 2,
    marginTop: 8,
  },
});
