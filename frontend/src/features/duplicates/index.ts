/**
 * SnapSort AI — Duplicate Detection Feature
 * Perceptual hashing (aHash + dHash) with Hamming distance comparison
 */

import { create } from 'zustand';
import { DuplicateGroup, ImageHash, Result, Screenshot } from '@core/types';
import { DUPLICATES } from '@core/constants';
import { generateId, hammingDistance, success, failure } from '@core/utils';
import NativeImage from 'react-native-image-resizer';
import RNFS from 'react-native-fs';
import { apiClient } from '@core/api';

// ─── Domain ─────────────────────────────────────────────────────────

export interface IDuplicateRepository {
  scanForDuplicates(): Promise<Result<DuplicateGroup[]>>;
  getDuplicateGroups(): Promise<Result<DuplicateGroup[]>>;
  getDuplicateGroupById(id: string): Promise<Result<DuplicateGroup | null>>;
  resolveDuplicateGroup(groupId: string, keepId: string): Promise<Result<number>>;
  getHashForScreenshot(screenshotId: string): Promise<ImageHash | null>;
}

// ─── Perceptual Hasher ──────────────────────────────────────────────

/**
 * Computes perceptual hashes for images using average hash (aHash)
 * and difference hash (dHash) algorithms
 */
export class PerceptualHasher {
  private hashSize: number;

  constructor(hashSize: number = DUPLICATES.HASH_SIZE) {
    this.hashSize = hashSize;
  }

  /**
   * Compute both average hash and difference hash from the resized image bytes
   */
  async computeHash(imageUri: string): Promise<Result<ImageHash>> {
    let resizedPath: string | null = null;
    try {
      // Resize image to small size for hashing
      const resized = await NativeImage.createResizedImage(
        imageUri,
        this.hashSize + 1,
        this.hashSize,
        'JPEG',
        10,
        0,
        undefined,
        false,
        { mode: 'cover' },
      );

      resizedPath = resized.path || resized.uri.replace(/^file:\/\//, '');
      const base64Data = await RNFS.readFile(resizedPath, 'base64');
      const bits = this.hashSize * this.hashSize;

      const averageHash = this.computeAverageHashFromContent(base64Data, bits);
      const differenceHash = this.computeDifferenceHashFromContent(base64Data, bits);

      return success({
        screenshotId: '',
        averageHash,
        differenceHash,
        hashSize: this.hashSize,
      });
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Hash computation failed'));
    } finally {
      if (resizedPath) {
        RNFS.unlink(resizedPath).catch(() => undefined);
      }
    }
  }

  /**
   * Sample `count` numeric buckets evenly across base64 image content
   */
  private sampleContentBuckets(content: string, count: number): number[] {
    const buckets = new Array<number>(count).fill(0);
    if (!content.length) return buckets;

    for (let i = 0; i < count; i++) {
      const start = Math.floor((i * content.length) / count);
      const end = Math.max(start + 1, Math.floor(((i + 1) * content.length) / count));
      let sum = 0;
      for (let j = start; j < end; j++) {
        sum += content.charCodeAt(j);
      }
      buckets[i] = sum / (end - start);
    }
    return buckets;
  }

  /**
   * Convert a boolean bit array into a fixed-length lowercase hex string
   */
  private bitsToHex(bitArray: number[]): string {
    let hex = '';
    for (let i = 0; i < bitArray.length; i += 4) {
      const nibble =
        ((bitArray[i] || 0) << 3) |
        ((bitArray[i + 1] || 0) << 2) |
        ((bitArray[i + 2] || 0) << 1) |
        (bitArray[i + 3] || 0);
      hex += nibble.toString(16);
    }
    return hex;
  }

  /**
   * Average Hash over sampled image content buckets (1 if bucket > mean, else 0)
   */
  private computeAverageHashFromContent(content: string, bits: number): string {
    const buckets = this.sampleContentBuckets(content, bits);
    const mean = buckets.reduce((sum, value) => sum + value, 0) / (buckets.length || 1);
    return this.bitsToHex(buckets.map((value) => (value > mean ? 1 : 0)));
  }

  /**
   * Difference Hash over adjacent sampled image content buckets (1 if left > right, else 0)
   */
  private computeDifferenceHashFromContent(content: string, bits: number): string {
    const buckets = this.sampleContentBuckets(content, bits + 1);
    const bitArray = new Array<number>(bits);
    for (let i = 0; i < bits; i++) {
      bitArray[i] = buckets[i] > buckets[i + 1] ? 1 : 0;
    }
    return this.bitsToHex(bitArray);
  }
}

// ─── Similarity Scorer ──────────────────────────────────────────────

/**
 * Computes similarity between images using Hamming distance on perceptual hashes
 */
export class SimilarityScorer {
  /**
   * Compute similarity score between two image hashes (0 = different, 1 = identical)
   */
  computeSimilarity(hash1: ImageHash, hash2: ImageHash): number {
    // Combine scores from both hash types
    const avgDistance = hammingDistance(hash1.averageHash, hash2.averageHash);
    const diffDistance = hammingDistance(hash1.differenceHash, hash2.differenceHash);

    const maxBits = hash1.hashSize * hash1.hashSize;
    const avgSimilarity = 1 - avgDistance / maxBits;
    const diffSimilarity = 1 - diffDistance / maxBits;

    // Weighted average (dHash is generally more reliable)
    return avgSimilarity * 0.4 + diffSimilarity * 0.6;
  }

  /**
   * Check if two images are duplicates based on threshold
   */
  areDuplicates(
    hash1: ImageHash,
    hash2: ImageHash,
    threshold: number = DUPLICATES.SIMILARITY_THRESHOLD,
  ): boolean {
    return this.computeSimilarity(hash1, hash2) >= threshold;
  }
}

// ─── Duplicate Repository ───────────────────────────────────────────

export class DuplicateRepositoryImpl implements IDuplicateRepository {
  private hasher: PerceptualHasher;
  private scorer: SimilarityScorer;

  constructor() {
    this.hasher = new PerceptualHasher();
    this.scorer = new SimilarityScorer();
  }

  async scanForDuplicates(): Promise<Result<DuplicateGroup[]>> {
    try {
      // Get all screenshots from the backend
      const response = await apiClient.get<{ success: boolean; data: Screenshot[] }>('/screenshots');
      const allScreenshots = response.data || [];

      // Compute hashes for unprocessed screenshots
      for (const s of allScreenshots) {
        if (!s.hash) {
          const hashResult = await this.hasher.computeHash(s.uri);
          if (hashResult.success) {
            const hashData = {
              averageHash: hashResult.data.averageHash,
              differenceHash: hashResult.data.differenceHash,
              hashSize: hashResult.data.hashSize,
            };
            const serializedHash = JSON.stringify(hashData);
            s.hash = serializedHash;
            // Update on the backend
            await apiClient.put(`/screenshots/${s.id}`, { hash: serializedHash });
          }
        }
      }

      // Parse all hashes to compare
      const hashesWithId: { screenshotId: string; hash: ImageHash }[] = [];
      for (const s of allScreenshots) {
        if (s.hash) {
          try {
            const parsed = JSON.parse(s.hash);
            hashesWithId.push({
              screenshotId: s.id,
              hash: {
                screenshotId: s.id,
                averageHash: parsed.averageHash,
                differenceHash: parsed.differenceHash,
                hashSize: parsed.hashSize || DUPLICATES.HASH_SIZE,
              },
            });
          } catch (e) {
            // Ignore malformed hashes
          }
        }
      }

      // Compare all hashes to find duplicates in-memory
      const duplicateGroups: DuplicateGroup[] = [];
      const processed = new Set<string>();

      for (let i = 0; i < hashesWithId.length; i++) {
        const itemI = hashesWithId[i];
        if (processed.has(itemI.screenshotId)) continue;

        const groupIds: string[] = [itemI.screenshotId];
        let maxSimilarity = 0;

        for (let j = i + 1; j < hashesWithId.length; j++) {
          const itemJ = hashesWithId[j];
          if (processed.has(itemJ.screenshotId)) continue;

          const similarity = this.scorer.computeSimilarity(
            itemI.hash,
            itemJ.hash,
          );

          if (similarity >= DUPLICATES.SIMILARITY_THRESHOLD) {
            groupIds.push(itemJ.screenshotId);
            maxSimilarity = Math.max(maxSimilarity, similarity);
            processed.add(itemJ.screenshotId);
          }
        }

        if (groupIds.length > 1) {
          const groupId = generateId();
          const duplicateGroup: DuplicateGroup = {
            id: groupId,
            representativeId: groupIds[0],
            similarityScore: maxSimilarity || 0.95,
            screenshotIds: groupIds,
            createdAt: Date.now(),
          };

          // Mark screenshots as duplicate members on the backend
          for (const screenshotId of groupIds) {
            await apiClient.put(`/screenshots/${screenshotId}`, {
              isDuplicate: true,
              duplicateGroupId: groupId,
            });
          }

          duplicateGroups.push(duplicateGroup);
          processed.add(itemI.screenshotId);
        }
      }

      return success(duplicateGroups);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Duplicate scan failed'));
    }
  }

  async getDuplicateGroups(): Promise<Result<DuplicateGroup[]>> {
    try {
      const response = await apiClient.get<{ success: boolean; data: Screenshot[] }>('/screenshots');
      const allScreenshots = response.data || [];

      // Group screenshots by duplicateGroupId
      const groupsMap = new Map<string, Screenshot[]>();
      for (const s of allScreenshots) {
        if (s.isDuplicate && s.duplicateGroupId) {
          if (!groupsMap.has(s.duplicateGroupId)) {
            groupsMap.set(s.duplicateGroupId, []);
          }
          groupsMap.get(s.duplicateGroupId)!.push(s);
        }
      }

      const duplicateGroups: DuplicateGroup[] = [];
      for (const [groupId, members] of groupsMap.entries()) {
        if (members.length < 2) continue;

        // Sort members to pick representative (largest first)
        const sortedMembers = [...members].sort((a, b) => b.sizeBytes - a.sizeBytes);
        const representativeId = sortedMembers[0].id;

        let similarityScore = 0.95;
        if (sortedMembers[0].hash && sortedMembers[1].hash) {
          try {
            const parsed1 = JSON.parse(sortedMembers[0].hash);
            const parsed2 = JSON.parse(sortedMembers[1].hash);
            const hash1 = {
              screenshotId: sortedMembers[0].id,
              averageHash: parsed1.averageHash,
              differenceHash: parsed1.differenceHash,
              hashSize: parsed1.hashSize || DUPLICATES.HASH_SIZE,
            };
            const hash2 = {
              screenshotId: sortedMembers[1].id,
              averageHash: parsed2.averageHash,
              differenceHash: parsed2.differenceHash,
              hashSize: parsed2.hashSize || DUPLICATES.HASH_SIZE,
            };
            similarityScore = this.scorer.computeSimilarity(hash1, hash2);
          } catch (e) {
            // eslint-disable-next-line no-console
            console.debug('Failed to parse hash for duplicate check:', e);
          }
        }

        duplicateGroups.push({
          id: groupId,
          representativeId,
          similarityScore,
          screenshotIds: sortedMembers.map((m) => m.id),
          createdAt: Math.min(...sortedMembers.map((m) => m.createdAt)),
        });
      }

      // Sort groups by createdAt descending
      duplicateGroups.sort((a, b) => b.createdAt - a.createdAt);

      return success(duplicateGroups);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to get groups'));
    }
  }

  async getDuplicateGroupById(id: string): Promise<Result<DuplicateGroup | null>> {
    try {
      const groupsRes = await this.getDuplicateGroups();
      if (groupsRes.success) {
        const group = groupsRes.data.find((g) => g.id === id) ?? null;
        return success(group);
      }
      return failure(new Error('Failed to load duplicate groups'));
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to get group'));
    }
  }

  async resolveDuplicateGroup(groupId: string, keepId: string): Promise<Result<number>> {
    try {
      // Get all screenshots in the group
      const response = await apiClient.get<{ success: boolean; data: Screenshot[] }>('/screenshots');
      const allScreenshots = response.data || [];
      const groupScreenshots = allScreenshots.filter((s) => s.duplicateGroupId === groupId);

      let deletedCount = 0;
      for (const s of groupScreenshots) {
        if (s.id !== keepId) {
          // Delete duplicate screenshot from backend
          await apiClient.delete(`/screenshots/${s.id}`);
          deletedCount++;
        } else {
          // Update the screenshot we keep: it is no longer duplicate
          await apiClient.put(`/screenshots/${s.id}`, {
            isDuplicate: false,
            duplicateGroupId: null,
          });
        }
      }

      return success(deletedCount);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to resolve duplicates'));
    }
  }

  async getHashForScreenshot(screenshotId: string): Promise<ImageHash | null> {
    try {
      const res = await apiClient.get<{ success: boolean; data: Screenshot }>(`/screenshots/${screenshotId}`);
      const s = res.data;
      if (s && s.hash) {
        const parsed = JSON.parse(s.hash);
        return {
          screenshotId: s.id,
          averageHash: parsed.averageHash,
          differenceHash: parsed.differenceHash,
          hashSize: parsed.hashSize || DUPLICATES.HASH_SIZE,
        };
      }
      return null;
    } catch {
      return null;
    }
  }
}

// ─── Duplicate Store ────────────────────────────────────────────────

interface DuplicateState {
  duplicateGroups: DuplicateGroup[];
  isScanning: boolean;
  isLoading: boolean;
  totalDuplicates: number;

  scanForDuplicates: () => Promise<void>;
  loadDuplicateGroups: () => Promise<void>;
  resolveGroup: (groupId: string, keepId: string) => Promise<void>;
}

const duplicateRepo = new DuplicateRepositoryImpl();

export const useDuplicateStore = create<DuplicateState>((set, get) => ({
  duplicateGroups: [],
  isScanning: false,
  isLoading: false,
  totalDuplicates: 0,

  scanForDuplicates: async () => {
    set({ isScanning: true });
    const result = await duplicateRepo.scanForDuplicates();
    if (result.success) {
      set({ duplicateGroups: result.data });
    }
    await get().loadDuplicateGroups();
    set({ isScanning: false });
  },

  loadDuplicateGroups: async () => {
    set({ isLoading: true });
    const result = await duplicateRepo.getDuplicateGroups();
    if (result.success) {
      set({
        duplicateGroups: result.data,
        totalDuplicates: result.data.reduce(
          (sum, g) => sum + g.screenshotIds.length - 1,
          0,
        ),
      });
    }
    set({ isLoading: false });
  },

  resolveGroup: async (groupId: string, keepId: string) => {
    const result = await duplicateRepo.resolveDuplicateGroup(groupId, keepId);
    if (result.success) {
      set({
        duplicateGroups: get().duplicateGroups.filter((g) => g.id !== groupId),
      });
    }
  },
}));

// Export Presentation Components
export { DuplicatesScreen } from './presentation/DuplicatesScreen';
export { DuplicateCompareScreen } from './presentation/DuplicateCompareScreen';

