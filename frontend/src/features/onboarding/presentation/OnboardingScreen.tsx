/**
 * SnapSort AI — Onboarding Screen
 * Visual step-by-step introduction to the app, permissions flow, and setup completion
 */

import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  Platform,
  Alert,
} from 'react-native';
import { request, PERMISSIONS, RESULTS } from 'react-native-permissions';
import Animated, {
  FadeInRight,
  FadeOutLeft,
  Layout,
} from 'react-native-reanimated';
import Svg, { Path, Rect, Circle } from 'react-native-svg';
import { useTheme } from '@core/theme';
import {
  GlassCard,
  HeadlineMedium,
  BodyMedium,
  BodySmall,
  Button,
} from '@shared/components';
import { useSettingsStore } from '../../settings/presentation/SettingsStore';

interface StepData {
  title: string;
  description: string;
  illustration: React.ReactNode;
}

export const OnboardingScreen: React.FC = () => {
  const theme = useTheme();
  const { updateSettings } = useSettingsStore();
  const [activeStep, setActiveStep] = useState(0);
  const [storagePermissionGranted, setStoragePermissionGranted] = useState(false);
  const [notifPermissionGranted, setNotifPermissionGranted] = useState(false);

  const requestStoragePermission = async () => {
    try {
      let permissionToken;
      if (Platform.OS === 'android') {
        const sdkVersion = Platform.Version as number;
        if (sdkVersion >= 33) {
          permissionToken = PERMISSIONS.ANDROID.READ_MEDIA_IMAGES;
        } else {
          permissionToken = PERMISSIONS.ANDROID.READ_EXTERNAL_STORAGE;
        }
      }

      if (!permissionToken) {
        setStoragePermissionGranted(true);
        return;
      }

      const result = await request(permissionToken);
      if (result === RESULTS.GRANTED || result === RESULTS.LIMITED) {
        setStoragePermissionGranted(true);
        Alert.alert('Permission Granted', 'Storage access has been authorized successfully.');
      } else {
        Alert.alert('Permission Denied', 'SnapSort needs storage access to scan and organize your screenshots.');
      }
    } catch (error) {
      console.error('[Onboarding] Storage permission request failed:', error);
    }
  };

  const requestNotificationPermission = async () => {
    try {
      if (Platform.OS === 'android' && (Platform.Version as number) >= 33) {
        const result = await request(PERMISSIONS.ANDROID.POST_NOTIFICATIONS);
        if (result === RESULTS.GRANTED) {
          setNotifPermissionGranted(true);
          Alert.alert('Permission Granted', 'Notifications enabled for scanner updates.');
        } else {
          Alert.alert('Permission Denied', 'Notifications disabled.');
        }
      } else {
        setNotifPermissionGranted(true);
      }
    } catch (error) {
      console.error('[Onboarding] Notification permission request failed:', error);
    }
  };

  const steps: StepData[] = [
    {
      title: 'AI Auto-Categorization',
      description: 'SnapSort automatically scans your phone, detects screenshots, and files them into smart folders (Receipts, Notes, Code snippets, Memes, etc.) using offline AI models.',
      illustration: (
        <Svg width={100} height={100} viewBox="0 0 24 24" fill="none">
          <Rect x={3} y={3} width={18} height={18} rx={5} stroke={theme.colors.primary} strokeWidth={2} />
          <Path d="M7 8H17M7 12H15M7 16H11" stroke={theme.colors.primary} strokeWidth={2} strokeLinecap="round" />
          <Circle cx={16} cy={15} r={3} stroke={theme.colors.secondary} strokeWidth={2} />
        </Svg>
      ),
    },
    {
      title: 'Deep OCR Content Search',
      description: 'Find any screenshot in milliseconds. We perform offline Optical Character Recognition (OCR) to extract text, enabling you to search your screenshots by actual words inside them.',
      illustration: (
        <Svg width={100} height={100} viewBox="0 0 24 24" fill="none">
          <Circle cx={11} cy={11} r={8} stroke={theme.colors.primary} strokeWidth={2} />
          <Path d="M21 21L16.65 16.65" stroke={theme.colors.primary} strokeWidth={2} strokeLinecap="round" />
          <Path d="M8 11H14M11 8V14" stroke={theme.colors.secondary} strokeWidth={2} strokeLinecap="round" />
        </Svg>
      ),
    },
    {
      title: 'Smart Cleanup & Space Saving',
      description: 'Free up gigabytes of local storage. The app identifies duplicates, extra large images, and old, useless screenshots, suggesting quick deletions in one tap.',
      illustration: (
        <Svg width={100} height={100} viewBox="0 0 24 24" fill="none">
          <Path d="M19 7L5 7M10 11V17M14 11V17M4 7L20 7M6 7L6 20C6 20.552 6.448 21 7 21L17 21C17.552 21 18 20.552 18 20L18 7" stroke={theme.colors.error} strokeWidth={2} strokeLinecap="round" />
          <Path d="M9 7V4C9 3.448 9.448 3 10 3H14C14.552 3 15 3.448 15 4V7" stroke={theme.colors.error} strokeWidth={2} />
        </Svg>
      ),
    },
    {
      title: 'Permissions Setup',
      description: 'To begin organizing, SnapSort needs permission to read images from your gallery. We recommend enabling notifications so we can alert you when automated scanning finishes.',
      illustration: (
        <Svg width={100} height={100} viewBox="0 0 24 24" fill="none">
          <Path d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z" stroke={theme.colors.primary} strokeWidth={2} />
          <Path d="M8 12L11 15L16 9" stroke={theme.colors.primary} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      ),
    },
  ];

  const handleNext = () => {
    if (activeStep < steps.length - 1) {
      setActiveStep((prev) => prev + 1);
    } else {
      if (!storagePermissionGranted && Platform.OS === 'android') {
        Alert.alert(
          'Permission Required',
          'Please grant storage access permission to start organizing your screenshots.',
          [{ text: 'Grant Access', onPress: requestStoragePermission }, { text: 'Cancel', style: 'cancel' }]
        );
        return;
      }
      // Onboarding complete settings persist
      updateSettings({ onboardingComplete: true });
    }
  };

  const handleBack = () => {
    if (activeStep > 0) {
      setActiveStep((prev) => prev - 1);
    }
  };

  const currentStep = steps[activeStep];

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.content}>
        {/* Step Indicator */}
        <View style={styles.indicatorContainer}>
          {steps.map((_, index) => {
            const isSelected = activeStep === index;
            return (
              <View
                key={index}
                style={[
                  styles.dot,
                  {
                    backgroundColor: isSelected
                      ? theme.colors.primary
                      : theme.colors.outlineVariant,
                    width: isSelected ? 24 : 8,
                  },
                ]}
              />
            );
          })}
        </View>

        {/* Step Illustration + Text */}
        <Animated.View
          key={activeStep}
          entering={FadeInRight.duration(300)}
          exiting={FadeOutLeft.duration(300)}
          layout={Layout.springify()}
          style={styles.stepContainer}
        >
          <View style={[styles.illustrationWrapper, { backgroundColor: `${theme.colors.primary}08` }]}>
            {currentStep.illustration}
          </View>

          <GlassCard style={styles.textCard}>
            <HeadlineMedium style={styles.title} align="center">
              {currentStep.title}
            </HeadlineMedium>
            <BodyMedium color={theme.colors.onSurfaceVariant} align="center" style={styles.description}>
              {currentStep.description}
            </BodyMedium>

            {activeStep === 3 && (
              <View style={styles.permissionsGrid}>
                <Pressable
                  onPress={requestStoragePermission}
                  style={[
                    styles.permissionButton,
                    {
                      backgroundColor: storagePermissionGranted
                        ? `${theme.colors.success}15`
                        : theme.colors.surfaceVariant,
                      borderColor: storagePermissionGranted
                        ? theme.colors.success
                        : theme.colors.outline,
                    },
                  ]}
                >
                  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                    <Path
                      d="M4 16L8.586 11.414C9.367 10.633 10.633 10.633 11.414 11.414L16 16M14 14L15.586 12.414C16.367 11.633 17.633 11.633 18.414 12.414L20 14M14 8H14.01M6 20H18C19.105 20 20 19.105 20 18V6C20 4.895 19.105 4 18 4H6C4.895 4 4 4.895 4 6V18C4 19.105 4.895 20 6 20Z"
                      stroke={storagePermissionGranted ? theme.colors.success : theme.colors.onSurfaceVariant}
                      strokeWidth={2}
                    />
                  </Svg>
                  <BodySmall style={{ fontWeight: '600' }} color={storagePermissionGranted ? theme.colors.success : theme.colors.onSurface}>
                    {storagePermissionGranted ? 'Storage Authorized' : 'Grant Storage Access'}
                  </BodySmall>
                </Pressable>

                <Pressable
                  onPress={requestNotificationPermission}
                  style={[
                    styles.permissionButton,
                    {
                      backgroundColor: notifPermissionGranted
                        ? `${theme.colors.success}15`
                        : theme.colors.surfaceVariant,
                      borderColor: notifPermissionGranted
                        ? theme.colors.success
                        : theme.colors.outline,
                    },
                  ]}
                >
                  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                    <Path
                      d="M18 8A6 6 0 0 0 6 8C6 15 3 17 3 17H21C21 17 18 15 18 8M13.73 21A2 2 0 0 1 10.27 21"
                      stroke={notifPermissionGranted ? theme.colors.success : theme.colors.onSurfaceVariant}
                      strokeWidth={2}
                      strokeLinecap="round"
                    />
                  </Svg>
                  <BodySmall style={{ fontWeight: '600' }} color={notifPermissionGranted ? theme.colors.success : theme.colors.onSurface}>
                    {notifPermissionGranted ? 'Notifications Allowed' : 'Allow Notifications'}
                  </BodySmall>
                </Pressable>
              </View>
            )}
          </GlassCard>
        </Animated.View>

        {/* Navigation buttons */}
        <View style={styles.buttonRow}>
          {activeStep > 0 ? (
            <Button
              onPress={handleBack}
              variant="outlined"
              style={StyleSheet.flatten([styles.navBtn, { borderColor: theme.colors.outline }])}
              title="Back"
            />
          ) : (
            <View style={styles.navBtn} />
          )}

          <Button
            onPress={handleNext}
            style={styles.navBtn}
            title={activeStep === steps.length - 1 ? 'Get Started' : 'Next'}
          />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  content: {
    width: '100%',
    alignItems: 'center',
    gap: 24,
  },
  indicatorContainer: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    height: 16,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  stepContainer: {
    width: '100%',
    alignItems: 'center',
    gap: 24,
  },
  illustrationWrapper: {
    width: 160,
    height: 160,
    borderRadius: 80,
    justifyContent: 'center',
    alignItems: 'center',
  },
  textCard: {
    width: '100%',
    padding: 24,
    gap: 16,
  },
  title: {
    fontWeight: '800',
  },
  description: {
    lineHeight: 22,
  },
  permissionsGrid: {
    gap: 12,
    marginTop: 16,
    width: '100%',
  },
  permissionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    gap: 12,
  },
  buttonRow: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-between',
    gap: 16,
    marginTop: 12,
  },
  navBtn: {
    flex: 1,
    height: 48,
  },
});
