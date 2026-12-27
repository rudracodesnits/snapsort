import { create } from 'zustand';
import { Alert, AppState } from 'react-native';
import { DuplicateGroup } from '@core/types';
import { generateId } from '@core/utils';
import { rows, run } from '@core/database/library';
import { withTransaction } from '@core/database';
import { media } from '../scanner/data/access';
import { removeMedia } from '../scanner/data/removeMedia';
import { matchImages, Fingerprint } from './match';

export function groups() {
  return rows<
    DuplicateGroup & { ids: string }
  >(`SELECT g.id,g.representative_id AS representativeId,
 g.similarity_score AS similarityScore,g.created_at AS createdAt,group_concat(s.id) AS ids
 FROM duplicate_groups g JOIN library s ON s.duplicate_group_id=g.id
 GROUP BY g.id HAVING count(*)>1 AND max(s.id=g.representative_id)=1`).map((g) => ({
    ...g,
    screenshotIds: g.ids.split(','),
  }));
}
export async function scan(allowed = () => AppState.currentState === 'active') {
  let failed = 0;
  const pending = rows<{ id: string; uri: string; modified_at: number }>(
    'SELECT id,uri,modified_at FROM library WHERE hash IS NULL OR length(hash)<>64 OR id NOT IN (SELECT screenshot_id FROM image_hashes WHERE luminance IS NOT NULL)',
  );
  for (const item of pending) {
    if (!allowed()) throw Error('Scan paused');
    try {
      const hash = await media.fingerprint(item.uri);
      withTransaction(() => {
        if (
          run('UPDATE screenshots SET hash=? WHERE id=? AND modified_at=?', [
            hash.exact,
            item.id,
            item.modified_at,
          ])
        )
          run(
            'INSERT OR REPLACE INTO image_hashes(screenshot_id,average_hash,difference_hash,luminance) VALUES(?,?,?,?)',
            [item.id, hash.avg, hash.diff, hash.luminance],
          );
      });
    } catch {
      failed++;
    }
  }
  if (!allowed()) throw Error('Scan paused');
  const matches = matchImages(
    rows<Fingerprint>(`SELECT s.id,width,height,hash AS exact,average_hash AS avg,difference_hash AS diff,luminance FROM library s
 JOIN image_hashes h ON s.id=h.screenshot_id WHERE length(hash)=64 AND luminance IS NOT NULL ORDER BY is_favorite DESC,width*height DESC,size_bytes DESC,s.id`),
  );
  withTransaction(() => {
    run('UPDATE screenshots SET is_duplicate=0,duplicate_group_id=NULL WHERE is_duplicate=1');
    run('DELETE FROM duplicate_groups');
    for (const match of matches) {
      const id = generateId();
      run(
        'INSERT INTO duplicate_groups(id,representative_id,similarity_score,created_at) VALUES(?,?,?,?)',
        [id, match.representative.id, match.score, Date.now()],
      );
      for (const key of match.ids)
        run('UPDATE screenshots SET is_duplicate=1,duplicate_group_id=? WHERE id=?', [id, key]);
    }
  });
  return failed;
}
interface State {
  duplicateGroups: DuplicateGroup[];
  isScanning: boolean;
  isLoading: boolean;
  totalDuplicates: number;
  scanForDuplicates: () => Promise<boolean>;
  loadDuplicateGroups: () => void;
  resolveGroup: (groupId: string, keepId: string) => Promise<boolean>;
}
export const useDuplicateStore = create<State>((set, get) => ({
  duplicateGroups: [],
  isScanning: false,
  isLoading: false,
  totalDuplicates: 0,
  loadDuplicateGroups() {
    const data = groups();
    set({
      duplicateGroups: data,
      totalDuplicates: data.reduce((n, g) => n + g.screenshotIds.length - 1, 0),
    });
  },
  async scanForDuplicates() {
    if (get().isScanning) return false;
    set({ isScanning: true });
    try {
      const failed = await scan();
      get().loadDuplicateGroups();
      if (failed)
        Alert.alert('Partial scan', failed + ' images could not be read. Scan again to retry.');
      return !failed;
    } catch {
      Alert.alert('Scan paused', 'Scan again to resume from saved fingerprints.');
      return false;
    } finally {
      set({ isScanning: false });
    }
  },
  async resolveGroup(groupId, keepId) {
    const group = groups().find((g) => g.id === groupId);
    if (!group?.screenshotIds.includes(keepId)) return false;
    const count = await removeMedia(group.screenshotIds.filter((id) => id !== keepId));
    get().loadDuplicateGroups();
    return count > 0;
  },
}));
