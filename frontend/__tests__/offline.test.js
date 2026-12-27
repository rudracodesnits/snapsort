/* eslint-env jest,node */
jest.mock('react-native-quick-sqlite', () => ({
  open: () => {
    const db = new (process.getBuiltinModule('node:sqlite').DatabaseSync)(
      global.testPath ?? ':memory:',
    );
    return {
      execute(sql, args = []) {
        if (global.noFTS && sql.includes('fts_probe')) throw Error('missing module');
        const statement = db.prepare(sql);
        if (statement.columns().length) {
          const data = statement.all(...args);
          return { rows: { item: (i) => data[i], length: data.length } };
        }
        return { rowsAffected: statement.run(...args).changes };
      },
      close: () => db.close(),
    };
  },
}));
jest.mock('react-native', () => ({
  Platform: { Version: 35 },
  Alert: { alert: jest.fn((title, msg, buttons) => buttons?.[1].onPress()) },
  AppState: { currentState: 'active' },
}));
jest.mock('../src/features/scanner/data/access', () => ({
  media: { trash: jest.fn() },
  access: async () => 'full',
}));
jest.mock('../src/core/storage', () => ({ SettingsStorage: { get: () => ({ autoOCR: true }) } }));
jest.mock('@react-native-ml-kit/text-recognition', () => ({
  __esModule: true,
  default: { recognize: jest.fn(async () => ({ text: 'payment ₹500' })) },
  TextRecognitionScript: { LATIN: 'Latin' },
}));
const { initializeDatabase, closeDatabase, withTransaction } = require('../src/core/database');
const {
  run,
  rows,
  createFolder,
  contents,
  stats,
  assign,
  membership,
} = require('../src/core/database/library');
const { ScreenshotDAO } = require('../src/features/scanner/data/ScreenshotDAO');
const { saveText, processOCR } = require('../src/features/ocr');
const { localSearch } = require('../src/features/search/local');
const { matchImages } = require('../src/features/duplicates/match');
const { screenshotScore } = require('../src/features/scanner/data/detection');
const { CategorizationEngine } = require('../src/features/categorization/engine');
const { entities } = require('../src/features/scanner/data/entities');
const { removeMedia } = require('../src/features/scanner/data/removeMedia');
const { media } = require('../src/features/scanner/data/access');
const dao = new ScreenshotDAO();
function sample(id) {
  return {
    id,
    uri: 'content://media/external/images/media/' + id,
    filename: 'Screenshot_' + id + '.png',
    sizeBytes: 2200,
    width: 500,
    height: 900,
    createdAt: 1700000000000,
    modifiedAt: 1700000000000,
    hash: null,
    categoryId: null,
    duplicateGroupId: null,
    thumbnailUri: null,
  };
}
const search = (text) => localSearch({ limit: 20, offset: 0 }, text, null);
afterEach(() => {
  closeDatabase();
  global.noFTS = false;
});
test.each([false, true])(
  'migrations, metadata and OCR indexing (fallback=%s)',
  async (fallback) => {
    global.noFTS = fallback;
    await initializeDatabase();
    expect(rows('SELECT max(version) v FROM _migrations')[0].v).toBe(3);
    expect(rows("SELECT name FROM sqlite_master WHERE name='ocr_fts'")).toHaveLength(
      fallback ? 0 : 1,
    );
    await dao.insertBatch([sample('1'), sample('2')]);
    expect(await dao.insertBatch([sample('1')])).toBe(0);
    const folder = createFolder('Garden');
    expect(membership(folder.id, ['1'], true)).toBe(1);
    expect(membership(folder.id, ['1'], true)).toBe(0);
    expect(contents(folder.id, 1, 30)).toHaveLength(1);
    expect(search('garden')).toHaveLength(1);
    saveText('1', 'receipt payment ₹500', false);
    expect(search('₹500')).toHaveLength(1);
    expect(stats().categoryDistribution.receipts).toBe(1);
    assign('1', 'cat_docs', true);
    saveText('1', 'GATE questions', true);
    expect(search('receipt')).toHaveLength(0);
    expect(search('GATE questions')).toHaveLength(1);
    await dao.insertBatch([{ ...sample('1'), modifiedAt: 1800000000000 }]);
    expect((await dao.getById('1')).categoryId).toBe('cat_docs');
    expect(search('GATE')).toHaveLength(1);
    expect(() =>
      withTransaction(() => {
        run('DELETE FROM screenshots');
        throw Error('abort');
      }),
    ).toThrow('abort');
    expect(stats().totalScreenshots).toBe(2);
    run('DELETE FROM screenshots');
    expect(search('GATE')).toHaveLength(0);
    expect(rows('SELECT * FROM collection_items')).toHaveLength(0);
  },
);
test('queue persists completed jobs and reprocesses only changed media', async () => {
  await initializeDatabase();
  await dao.insertBatch([sample('1'), sample('2')]);
  await processOCR();
  await processOCR();
  const recognize = require('@react-native-ml-kit/text-recognition').default.recognize;
  expect(recognize).toHaveBeenCalledTimes(2);
  await dao.insertBatch([{ ...sample('2'), modifiedAt: 1800000000000 }]);
  expect(stats().ocrPendingCount).toBe(1);
  await processOCR();
  expect(recognize).toHaveBeenCalledTimes(3);
});
test('Android cancellation retains index, confirmation excludes favorites', async () => {
  await initializeDatabase();
  await dao.insertBatch([sample('1'), sample('2')]);
  await dao.toggleFavorite('1');
  media.trash.mockResolvedValueOnce(false).mockResolvedValueOnce(true);
  expect(await removeMedia(['1', '2'])).toBe(0);
  expect(stats().totalScreenshots).toBe(2);
  expect(await removeMedia(['1', '2'])).toBe(1);
  expect(media.trash).toHaveBeenCalledWith([sample('2').uri]);
  expect(stats().removedBytes).toBe(2200);
  expect(await dao.getById('1')).toBeTruthy();
});
test('folder overrides, classifications and untrusted actions', () => {
  for (const title of ['IMG_0001.jpg', 'snap.jpg'])
    expect(screenshotScore(title, 'Camera', 'image/jpeg')).toBe(0);
  expect(screenshotScore('IMG_001.jpg', 'Screenshots', 'image/jpeg')).toBeGreaterThan(0.8);
  expect(screenshotScore('Screenshot_7.png', 'Private', 'image/png', '', 'private')).toBe(0);
  const engine = new CategorizationEngine();
  for (const [text, category] of [
    ['GATE exam question paper', 'study_material'],
    ['OTP 123456', 'otp'],
    ['const answer = 42', 'code_snippets'],
    ['Amazon order delivery', 'shopping'],
    ['PNR flight seat no', 'tickets'],
  ])
    expect(engine.categorize(text).category).toBe(category);
  expect(
    entities('javascript:alert(1) upi://pay user@ybl https://example.org')
      .filter((x) => x.url)
      .map((x) => x.url),
  ).toEqual(['https://example.org']);
});
test('exact bytes stay separate from near matches and wrong aspect ratios', () => {
  const pic = (id, exact = id, width = 500) => ({
    id,
    exact,
    width,
    height: 900,
    avg: 'ab'.repeat(32),
    diff: 'cd'.repeat(32),
    luminance: 'A'.repeat(192),
  });
  const groups = matchImages([
    pic('1'),
    pic('2', '1'),
    pic('3'),
    { ...pic('4'), diff: '0' + 'd' + 'cd'.repeat(31) },
    pic('5', '5', 900),
    { ...pic('6'), luminance: 'z'.repeat(192) },
  ]);
  expect(groups.map((g) => g.ids)).toEqual([
    ['1', '2'],
    ['3', '4'],
  ]);
  expect(groups[0].score).toBe(1);
  expect(groups[1].score).toBeLessThan(1);
});
test('synthetic 10k library paginates and indexes searchable text', async () => {
  await initializeDatabase();
  const start = Date.now();
  for (let page = 0; page < 100; page++)
    await dao.insertBatch(Array.from({ length: 100 }, (_, i) => sample(String(page * 100 + i))));
  run(
    "INSERT INTO ocr_results(id,screenshot_id,extracted_text) SELECT id,id,'synthetic token'||id FROM screenshots",
  );
  const ready = Date.now();
  expect(search('token9999')).toHaveLength(1);
  const found = Date.now();
  expect((await dao.getPaginated(334, 30)).data).toHaveLength(10);
  process.stdout.write(
    'Host SQLite 10k insert/index ' +
      (ready - start) +
      'ms, search ' +
      (found - ready) +
      'ms, final page ' +
      (Date.now() - found) +
      'ms\n',
  );
});
test('recommendations are disjoint, excluding favorites, archives, keepers and uncertain matches', async () => {
  const { StorageAnalyzer } = require('../src/features/cleanup');
  await initializeDatabase();
  await dao.insertBatch(
    Array.from({ length: 8 }, (_, n) => ({ ...sample(String(n)), sizeBytes: 7000000 })),
  );
  await dao.toggleFavorite('0');
  await dao.toggleArchive('1');
  for (const [id, score] of [
    ['2', 1],
    ['4', 0.96],
  ]) {
    run('INSERT INTO duplicate_groups(id,representative_id,similarity_score) VALUES(?,?,?)', [
      id,
      id,
      score,
    ]);
    run('UPDATE screenshots SET is_duplicate=1,duplicate_group_id=? WHERE id IN (?,?)', [
      id,
      id,
      String(Number(id) + 1),
    ]);
  }
  run("UPDATE screenshots SET created_at=? WHERE id='7'", [Date.now()]);
  const result = await new StorageAnalyzer().analyze();
  expect(result.recommendedDeletions.map((r) => [r.type, r.screenshotIds])).toEqual([
    ['duplicate', ['3']],
    ['old', ['6']],
    ['large', ['7']],
  ]);
});
test('temporary photo loss hides OCR without destroying metadata', async () => {
  await initializeDatabase();
  await dao.insertBatch([sample('8')]);
  saveText('8', 'Synthetic invoice', true);
  run('UPDATE screenshots SET available=0');
  expect(search('invoice')).toHaveLength(0);
  expect(stats().totalScreenshots).toBe(0);
  expect(stats().ocrProcessedCount).toBe(0);
  run('UPDATE screenshots SET available=1');
  expect(search('invoice')).toHaveLength(1);
});
test('folder and members commit together and survive a WAL reopen', async () => {
  const fs = require('fs');
  const dir = fs.mkdtempSync(require('path').join(require('os').tmpdir(), 'snap-test-'));
  global.testPath = dir + '/db.sqlite';
  try {
    await initializeDatabase();
    expect(rows('PRAGMA synchronous')[0].synchronous).toBe(2);
    await dao.insertBatch([sample('7')]);
    expect(() => createFolder('Failed', undefined, ['7', 'absent'])).toThrow();
    const folder = createFolder('Saved', undefined, ['7']);
    closeDatabase();
    await initializeDatabase();
    expect(rows("SELECT name FROM collections WHERE type='user'").map((x) => x.name)).toEqual([
      'Saved',
    ]);
    expect(contents(folder.id, 1, 30).map((s) => s.id)).toEqual(['7']);
  } finally {
    closeDatabase();
    delete global.testPath;
    fs.rmSync(dir, { recursive: true });
  }
});
