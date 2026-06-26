/**
 * SnapSort AI — Settings Screen
 * Preferences management, automation toggles, and storage controls
 */

import React from 'react';
import {
  View,
  StyleSheet,
  Switch,
  Pressable,
  ScrollView,
  StatusBar,
  Alert,
} from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@core/theme';
import { getDatabase } from '@core/database';
import {
  GlassCard,
  HeadlineMedium,
  TitleMedium,
  BodySmall,
  LabelLarge,
  Button,
} from '@shared/components';
import { useSettingsStore } from './SettingsStore';

export const SettingsScreen: React.FC = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { settings, updateSettings, resetSettings } = useSettingsStore();

  const handleResetApp = () => {
    Alert.alert(
      'Reset Application',
      'This will erase all indexed screenshots, category mappings, collections, and OCR text. Your actual photos in the device gallery will NOT be affected. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset Everything',
          style: 'destructive',
          onPress: async () => {
            try {
              const db = getDatabase();
              db.execute('DELETE FROM screenshots;');
              db.execute('DELETE FROM ocr_results;');
              db.execute('DELETE FROM collection_items;');
              db.execute('DELETE FROM image_hashes;');
              db.execute('DELETE FROM duplicate_groups;');
              resetSettings();
              Alert.alert('Success', 'Application data has been reset.');
            } catch (err) {
              Alert.alert('Error', 'Failed to reset application data.');
            }
          },
        },
      ],
    );
  };

  const renderSettingRow = (
    title: string,
    description: string,
    value: boolean,
    onValueChange: (val: boolean) => void,
  ) => (
    <View style={styles.settingRow}>
      <View style={styles.settingText}>
        <TitleMedium>{title}</TitleMedium>
        <BodySmall color={theme.colors.onSurfaceVariant}>{description}</BodySmall>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: theme.colors.surfaceVariant, true: theme.colors.primary }}
        thumbColor={value ? '#FFFFFF' : theme.colors.outline}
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
            paddingTop: insets.top + 16,
            paddingBottom: insets.bottom + 80,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <HeadlineMedium>Settings</HeadlineMedium>
          <BodySmall color={theme.colors.onSurfaceVariant}>
            Manage preferences, scanning behaviors, and data settings
          </BodySmall>
        </View>

        <View style={styles.sectionsContainer}>
          {/* Section 1: Automation */}
          <View style={styles.section}>
            <LabelLarge style={styles.sectionTitle} color={theme.colors.primary}>
              Automation
            </LabelLarge>
            <GlassCard style={styles.card}>
              {renderSettingRow(
                'Auto Scan Gallery',
                'Detect and scan new screenshots on launch',
                settings.autoScan,
                (val) => updateSettings({ autoScan: val }),
              )}
              <View style={[styles.divider, { backgroundColor: theme.colors.outlineVariant }]} />
              {renderSettingRow(
                'Auto OCR Processing',
                'Extract text in background automatically',
                settings.autoOCR,
                (val) => updateSettings({ autoOCR: val }),
              )}
            </GlassCard>
          </View>

          {/* Section 2: Preferences */}
          <View style={styles.section}>
            <LabelLarge style={styles.sectionTitle} color={theme.colors.primary}>
              Preferences
            </LabelLarge>
            <GlassCard style={styles.card}>
              {renderSettingRow(
                'Haptic Feedback',
                'Subtle vibrations on interaction',
                settings.hapticFeedback,
                (val) => updateSettings({ hapticFeedback: val }),
              )}
              <View style={[styles.divider, { backgroundColor: theme.colors.outlineVariant }]} />
              {renderSettingRow(
                'Push Notifications',
                'Alerts when background indexing completes',
                settings.notifications,
                (val) => updateSettings({ notifications: val }),
              )}
              <View style={[styles.divider, { backgroundColor: theme.colors.outlineVariant }]} />
              
              {/* Theme choice row */}
              <View style={styles.settingRow}>
                <View style={styles.settingText}>
                  <TitleMedium>Dark Mode</TitleMedium>
                  <BodySmall color={theme.colors.onSurfaceVariant}>
                    Current: {settings.theme.toUpperCase()}
                  </BodySmall>
                </View>
                <View style={styles.themeToggleGroup}>
                  {(['light', 'dark', 'system'] as const).map((t) => {
                    const isSelected = settings.theme === t;
                    return (
                      <Pressable
                        key={t}
                        onPress={() => updateSettings({ theme: t })}
                        style={[
                          styles.themeToggleBtn,
                          {
                            backgroundColor: isSelected
                              ? theme.colors.primaryContainer
                              : theme.colors.surfaceVariant,
                          },
                        ]}
                      >
                        <LabelLarge color={isSelected ? theme.colors.onPrimaryContainer : theme.colors.onSurfaceVariant}>
                          {t[0].toUpperCase() + t.substring(1)}
                        </LabelLarge>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </GlassCard>
          </View>

          {/* Section 3: Data & Danger Zone */}
          <View style={styles.section}>
            <LabelLarge style={styles.sectionTitle} color={theme.colors.error}>
              Storage & Data
            </LabelLarge>
            <GlassCard style={styles.card}>
              <View style={styles.dangerRow}>
                <View style={styles.settingText}>
                  <TitleMedium>Reset Database</TitleMedium>
                  <BodySmall color={theme.colors.onSurfaceVariant}>
                    Clear all extracted indices and categorization
                  </BodySmall>
                </View>
                <Button onPress={handleResetApp} variant="tonal" style={{ alignSelf: 'center' }} title="Reset App" />
              </View>
            </GlassCard>
          </View>

          {/* Section 4: App Info */}
          <View style={styles.infoContainer}>
            <BodySmall color={theme.colors.onSurfaceVariant}>SnapSort AI</BodySmall>
            <BodySmall color={theme.colors.onSurfaceVariant}>Version 1.0.0 (Build 1)</BodySmall>
          </View>
        </View>
      </ScrollView>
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
  sectionsContainer: {
    gap: 20,
  },
  section: {
    gap: 8,
  },
  sectionTitle: {
    marginLeft: 4,
  },
  card: {
    padding: 16,
    gap: 16,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 16,
  },
  settingText: {
    flex: 1,
    gap: 2,
  },
  divider: {
    height: 1,
    width: '100%',
  },
  themeToggleGroup: {
    flexDirection: 'row',
    borderRadius: 8,
    overflow: 'hidden',
  },
  themeToggleBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  dangerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignContent: 'center',
  },
  infoContainer: {
    alignItems: 'center',
    marginTop: 20,
    gap: 2,
  },
});
