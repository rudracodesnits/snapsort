import { Alert, Linking, NativeModules } from 'react-native';
import { rows, run } from '@core/database/library';
import { withTransaction } from '@core/database';

export const media = NativeModules.LocalLibrary;
type PhotoAccess = 'full' | 'partial' | 'none';
let pending: Promise<PhotoAccess> | undefined;

export function access(prompt = false): Promise<PhotoAccess> {
  if (!prompt) return media.galleryAccess(false);
  if (!pending) {
    const request: Promise<PhotoAccess> = media.galleryAccess(true);
    pending = request.finally(() => {
      pending = undefined;
    });
  }
  return pending;
}

export function openPhotoSettings() {
  return Linking.openSettings().catch(() =>
    Alert.alert(
      'Photo permissions',
      'Open Android Settings → Apps → SnapSort AI → Permissions → Photos and videos.',
    ),
  );
}

export function explainAccess(
  message = 'To scan, allow photos in Permissions → Photos and videos. You can choose specific screenshots or allow all photos.',
) {
  Alert.alert('Photo access', message, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Open Settings', onPress: openPhotoSettings },
  ]);
}

export async function scanAccess(automatic: boolean) {
  const current = await access();
  if (automatic || current === 'full') return current;
  return access(true);
}

export async function reconcile() {
  const grant = await access();
  const visible = new Set<string>(grant === 'none' ? [] : await media.visible());
  if ((await access()) !== grant) return;
  let changed = false;
  withTransaction(() => {
    for (const item of rows<{ id: string; uri: string; available: number }>(
      'SELECT id,uri,available FROM screenshots',
    )) {
      const available = Number(visible.has(item.uri.split('/').pop()!));
      if (available !== item.available) {
        changed = true;
        run('UPDATE screenshots SET available=? WHERE id=?', [available, item.id]);
      }
    }
    // A hidden keeper must never leave the last visible copy eligible for cleanup.
    run(
      'DELETE FROM duplicate_groups WHERE representative_id NOT IN (SELECT id FROM library) OR id NOT IN (SELECT duplicate_group_id FROM library WHERE duplicate_group_id IS NOT NULL GROUP BY duplicate_group_id HAVING count(*)>1)',
    );
    run(
      'UPDATE screenshots SET is_duplicate=0 WHERE duplicate_group_id IS NULL AND is_duplicate=1',
    );
  });
  return changed;
}
