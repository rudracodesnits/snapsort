import { Alert, Platform } from 'react-native';
import { rows, run } from '@core/database/library';
import { withTransaction } from '@core/database';
import { media } from './access';

export async function removeMedia(ids: string[]) {
  const requested = [...new Set(ids)];
  if (!requested.length) return 0;
  if (Number(Platform.Version) < 30 || requested.length > 500) {
    Alert.alert(
      'Trash unavailable',
      'Use Android 11 or newer and select at most 500 photos. You can also use your gallery app.',
    );
    return 0;
  }
  const list = rows<{ id: string; uri: string; size_bytes: number }>(
    `SELECT id,uri,size_bytes FROM library WHERE is_favorite=0 AND id IN (${requested.map(() => '?').join(',')})`,
    requested,
  );
  if (!list.length) {
    Alert.alert('No eligible photos', 'Favorites are protected.');
    return 0;
  }
  const confirmed = await new Promise<boolean>((resolve) =>
    Alert.alert(
      'Move to device trash?',
      `Review ${list.length} photo${list.length === 1 ? '' : 's'} in Android before approving. Favorites stay in your gallery. Trashed photos may continue to use storage.`,
      [
        { text: 'Cancel', onPress: () => resolve(false) },
        { text: 'Review', onPress: () => resolve(true) },
      ],
    ),
  );
  if (!confirmed) return 0;
  try {
    if (!(await media.trash(list.map((x) => x.uri)))) return 0;
    // Android completes a createTrashRequest before returning RESULT_OK.
    return withTransaction(() => {
      for (const x of list) {
        if (run('DELETE FROM screenshots WHERE id=? AND uri=?', [x.id, x.uri]))
          run('INSERT INTO cleanup_history VALUES(?,?)', [Date.now(), x.size_bytes]);
      }
      run(
        'DELETE FROM duplicate_groups WHERE id NOT IN (SELECT duplicate_group_id FROM screenshots WHERE duplicate_group_id IS NOT NULL GROUP BY duplicate_group_id HAVING count(*)>1) OR representative_id NOT IN (SELECT id FROM screenshots)',
      );
      run(
        'UPDATE screenshots SET is_duplicate=0 WHERE duplicate_group_id IS NULL AND is_duplicate=1',
      );
      return list.length;
    });
  } catch {
    Alert.alert('Trash operation unconfirmed', 'Scan again to refresh the library.');
    return 0;
  }
}
