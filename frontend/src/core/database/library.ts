import { getDatabase, withTransaction } from './DatabaseProvider';
import { Category, Collection } from '@core/types';
import { generateId } from '@core/utils';
import { mapRow } from '../../features/scanner/data/ScreenshotDAO';

export function rows<T = Record<string, unknown>>(sql: string, args: unknown[] = []): T[] {
  const result = getDatabase().execute(sql, args).rows;
  return Array.from({ length: result?.length ?? 0 }, (_, i) => result!.item(i) as T);
}
export function run(sql: string, args: unknown[] = []) {
  return getDatabase().execute(sql, args).rowsAffected;
}
export function categories() {
  return rows<Category>(`SELECT c.*,c.created_at AS createdAt,c.is_system AS isSystem,count(s.id) AS screenshotCount
 FROM categories c LEFT JOIN library s ON coalesce(s.category_id,'cat_uncat')=c.id GROUP BY c.id ORDER BY c.name`);
}
export function stats() {
  const r = rows<
    Record<string, number>
  >(`SELECT count(*) AS totalScreenshots,coalesce(sum(size_bytes),0) AS totalSizeBytes,
 count(CASE WHEN is_duplicate=1 AND is_favorite=0 AND s.id<>g.representative_id THEN 1 END) AS duplicateCount,
 coalesce(sum(CASE WHEN is_duplicate=1 AND is_favorite=0 AND s.id<>g.representative_id THEN size_bytes END),0) AS duplicateSizeBytes,
 (SELECT count(*) FROM ocr_results JOIN library l ON l.id=screenshot_id) AS ocrProcessedCount,
 (SELECT coalesce(sum(bytes),0) FROM cleanup_history) AS removedBytes
 FROM library s LEFT JOIN duplicate_groups g ON g.id=s.duplicate_group_id`)[0];
  const categoryDistribution: Record<string, number> = {};
  for (const c of categories()) categoryDistribution[c.slug] = c.screenshotCount;
  const monthly = rows<{ month: string; bytes: number }>(
    "SELECT strftime('%Y-%m',created_at/1000,'unixepoch','localtime') AS month,sum(size_bytes) AS bytes FROM library GROUP BY month ORDER BY month DESC LIMIT 6",
  );
  const breakdown = rows<{ slug: string; name: string; bytes: number }>(
    "SELECT c.slug,c.name,sum(size_bytes) AS bytes FROM library s JOIN categories c ON c.id=coalesce(s.category_id,'cat_uncat') GROUP BY c.id",
  );
  const groupCount = rows<{ n: number }>(
    'SELECT count(*) AS n FROM (SELECT duplicate_group_id FROM library WHERE is_duplicate=1 GROUP BY duplicate_group_id HAVING count(*)>1)',
  )[0].n;
  return {
    monthly,
    breakdown,
    groupCount,
    totalScreenshots: r.totalScreenshots,
    totalSizeBytes: r.totalSizeBytes,
    duplicateCount: r.duplicateCount,
    duplicateSizeBytes: r.duplicateSizeBytes,
    ocrProcessedCount: r.ocrProcessedCount,
    ocrPendingCount: r.totalScreenshots - r.ocrProcessedCount,
    removedBytes: r.removedBytes,
    categoryDistribution,
  };
}
export function collections() {
  return rows<Collection>(`SELECT c.*,created_at AS createdAt,updated_at AS updatedAt,CASE WHEN cover_image_uri IN (SELECT uri FROM library) THEN cover_image_uri END AS coverImageUri,
 CASE c.type WHEN 'favorites' THEN (SELECT count(*) FROM library WHERE is_favorite=1)
 WHEN 'archived' THEN (SELECT count(*) FROM library WHERE is_archived=1)
 ELSE (SELECT count(*) FROM collection_items JOIN library l ON l.id=screenshot_id WHERE collection_id=c.id) END AS screenshotCount FROM collections c ORDER BY created_at`);
}
export function createFolder(name: string, icon?: string, ids: string[] = []) {
  return withTransaction(() => {
    const id = generateId();
    run(
      "INSERT INTO collections(id,name,type,icon,created_at,updated_at) VALUES(?,?,'user',?,?,?)",
      [id, name.trim(), icon ?? null, Date.now(), Date.now()],
    );
    for (const key of new Set(ids)) {
      run('INSERT INTO collection_items(id,collection_id,screenshot_id) VALUES(?,?,?)', [
        generateId(),
        id,
        key,
      ]);
    }
    return collections().find((c) => c.id === id)!;
  });
}
export function membership(id: string, ids: string[], add: boolean) {
  return withTransaction(() =>
    ids.reduce(
      (n, key) =>
        n +
        (id === 'col_favorites' || id === 'col_archived'
          ? run(
              `UPDATE screenshots SET ${id === 'col_favorites' ? 'is_favorite' : 'is_archived'}=? WHERE id=?`,
              [Number(add), key],
            )
          : add
            ? run(
                'INSERT OR IGNORE INTO collection_items(id,collection_id,screenshot_id) VALUES(?,?,?)',
                [generateId(), id, key],
              )
            : run('DELETE FROM collection_items WHERE collection_id=? AND screenshot_id=?', [
                id,
                key,
              ])),
      0,
    ),
  );
}
export function contents(id: string, page: number, size: number) {
  const where =
    id === 'col_favorites'
      ? 'is_favorite=1'
      : id === 'col_archived'
        ? 'is_archived=1'
        : 's.id IN (SELECT screenshot_id FROM collection_items WHERE collection_id=?)';
  return rows(
    `SELECT s.*,o.extracted_text AS ocr_text FROM library s LEFT JOIN ocr_results o ON o.screenshot_id=s.id WHERE ${where} ORDER BY s.created_at DESC,s.id LIMIT ? OFFSET ?`,
    [...(where.includes('?') ? [id] : []), size, (page - 1) * size],
  ).map(mapRow);
}
export function assign(id: string, category: string, manual = false) {
  return run(
    'UPDATE screenshots SET category_id=?,manual_category=? WHERE id=? AND (manual_category=0 OR ?=1)',
    [category, Number(manual), id, Number(manual)],
  );
}
