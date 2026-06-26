/**
 * SnapSort AI — Settings Zustand Store
 * Manages user preferences and settings persistence
 */

import { create } from 'zustand';
import { AppSettings } from '@core/types';
import { SettingsStorage } from '@core/storage';

interface SettingsState {
  settings: AppSettings;
  updateSettings: (updates: Partial<AppSettings>) => void;
  resetSettings: () => void;
}

export const useSettingsStore = create<SettingsState>((set) => ({
  settings: SettingsStorage.get(),

  updateSettings: (updates) => {
    const updated = SettingsStorage.update(updates);
    set({ settings: updated });
  },

  resetSettings: () => {
    SettingsStorage.reset();
    set({ settings: SettingsStorage.get() });
  },
}));
