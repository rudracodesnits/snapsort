import { AppState, DeviceEventEmitter } from 'react-native';
import { initializeDatabase } from '@core/database';
import { run } from '@core/database/library';
import { SettingsStorage } from '@core/storage';
import { access } from '../features/scanner/data/access';
import { useScannerStore, cancelScan } from '../features/scanner/presentation/ScannerStore';
import { processOCR } from '../features/ocr';
import { scan } from '../features/duplicates';

export async function runIndexJob() {
  const prefs = SettingsStorage.get();
  if (
    !prefs.background ||
    !prefs.onboardingComplete ||
    AppState.currentState === 'active' ||
    useScannerStore.getState().scanProgress.isScanning
  )
    return;
  let stopped = false;
  function stop() {
    stopped = true;
    cancelScan();
  }
  const listener = DeviceEventEmitter.addListener('StopSnapIndex', stop);
  const timeout = setTimeout(stop, 95000);
  const allowed = () =>
    !stopped && !!SettingsStorage.get().background && AppState.currentState !== 'active';
  try {
    if ((await access()) !== 'full' || !allowed()) return;
    await initializeDatabase();
    if (prefs.autoScan && allowed()) await useScannerStore.getState().startScan(true, allowed);
    if (allowed()) await processOCR(false, allowed);
    if (allowed() && prefs.backgroundDuplicates) await scan(allowed);
    if (allowed()) run('PRAGMA optimize');
  } catch {
    // Committed pages, completed recognition and fingerprints survive interruption.
  } finally {
    clearTimeout(timeout);
    listener.remove();
  }
}
