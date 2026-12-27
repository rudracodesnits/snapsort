/* eslint-env jest */
jest.mock('react-native', () => ({
  NativeModules: { LocalLibrary: { galleryAccess: jest.fn() } },
  Alert: { alert: jest.fn() },
  Linking: { openSettings: jest.fn(async () => {}) },
}));
jest.mock('../src/core/database/library', () => ({}));
jest.mock('../src/core/database', () => ({}));

const { Alert, Linking } = require('react-native');
const { media, scanAccess, explainAccess } = require('../src/features/scanner/data/access');

beforeEach(() => jest.clearAllMocks());

test('manual scan reopens selection when only selected photos are readable', async () => {
  media.galleryAccess.mockResolvedValueOnce('partial').mockResolvedValueOnce('full');
  expect(await scanAccess(false)).toBe('full');
  expect(media.galleryAccess.mock.calls).toEqual([[false], [true]]);
});

test.each(['partial', 'none', 'full'])('automatic scan never prompts for %s access', async grant => {
  media.galleryAccess.mockResolvedValueOnce(grant);
  expect(await scanAccess(true)).toBe(grant);
  expect(media.galleryAccess.mock.calls).toEqual([[false]]);
});

test('manual scan with full access starts without a prompt', async () => {
  media.galleryAccess.mockResolvedValueOnce('full');
  expect(await scanAccess(false)).toBe('full');
  expect(media.galleryAccess.mock.calls).toEqual([[false]]);
});

test('blocked access offers Android settings only through explicit user action', async () => {
  media.galleryAccess.mockResolvedValueOnce('none').mockResolvedValueOnce('none');
  expect(await scanAccess(false)).toBe('none');
  explainAccess();
  expect(Linking.openSettings).not.toHaveBeenCalled();
  await Alert.alert.mock.calls[0][2].find(b => b.text === 'Open Settings').onPress();
  expect(Linking.openSettings).toHaveBeenCalledTimes(1);
});
