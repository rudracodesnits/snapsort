import { Platform, NativeModules } from 'react-native';
import { checkMultiple, requestMultiple, PERMISSIONS, RESULTS } from 'react-native-permissions';
import { rows, run } from '@core/database/library';
import { withTransaction } from '@core/database';

export const media = NativeModules.LocalLibrary;
export async function access(prompt = false) {
  const p = PERMISSIONS.ANDROID;
  const full = Number(Platform.Version) >= 33 ? p.READ_MEDIA_IMAGES : p.READ_EXTERNAL_STORAGE;
  const selected = p.READ_MEDIA_VISUAL_USER_SELECTED;
  const permissions = Number(Platform.Version) >= 34 ? [full, selected] : [full];
  const result = await (prompt ? requestMultiple : checkMultiple)(permissions);
  return result[full] === RESULTS.GRANTED
    ? 'full'
    : result[selected] === RESULTS.GRANTED
      ? 'partial'
      : 'none';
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
