/**
 * SnapSort AI — Scanner Repository Implementation
 * Bridges CameraRoll API and SQLite storage
 */

import { CameraRoll } from '@react-native-camera-roll/camera-roll';
import { Screenshot, PaginatedResponse, Result } from '@core/types';
import { generateId, isScreenshotFilename, success, failure } from '@core/utils';
import { IScannerRepository, ScreenshotFilters, createScreenshot } from '../domain';
import { ScreenshotDAO } from './ScreenshotDAO';

export class ScannerRepositoryImpl implements IScannerRepository {
  private dao: ScreenshotDAO;

  constructor(dao?: ScreenshotDAO) {
    this.dao = dao ?? new ScreenshotDAO();
  }

  /**
   * Scan device gallery using CameraRoll API
   */
  async scanGallery(
    batchSize: number,
    afterCursor?: string,
  ): Promise<Result<{
    screenshots: Screenshot[];
    hasMore: boolean;
    endCursor: string | null;
  }>> {
    try {
      const result = await CameraRoll.getPhotos({
        first: batchSize,
        after: afterCursor,
        assetType: 'Photos',
        include: ['filename', 'fileSize', 'imageSize', 'playableDuration'],
      });

      const screenshots: Screenshot[] = [];

      for (const edge of result.edges) {
        const photo = edge.node;
        const filename = photo.image.filename ?? '';

        // Filter: only screenshots (by filename pattern or all images)
        if (isScreenshotFilename(filename)) {
          // Check if already imported
          const exists = await this.dao.existsByUri(photo.image.uri);
          if (exists) continue;

          const screenshot = createScreenshot({
            id: generateId(),
            uri: photo.image.uri,
            filename,
            width: photo.image.width ?? 0,
            height: photo.image.height ?? 0,
            sizeBytes: photo.image.fileSize ?? 0,
            createdAt: photo.timestamp * 1000,
            modifiedAt: photo.timestamp * 1000,
            hash: null,
            categoryId: null,
          });

          screenshots.push(screenshot);
        }
      }

      return success({
        screenshots,
        hasMore: result.page_info.has_next_page,
        endCursor: result.page_info.end_cursor ?? null,
      });
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to scan gallery'));
    }
  }

  /**
   * Save screenshots to SQLite
   */
  async saveScreenshots(screenshots: Screenshot[]): Promise<Result<number>> {
    try {
      const count = await this.dao.insertBatch(screenshots);
      return success(count);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to save screenshots'));
    }
  }

  /**
   * Get paginated screenshots
   */
  async getScreenshots(
    page: number,
    pageSize: number,
    filters?: ScreenshotFilters,
  ): Promise<Result<PaginatedResponse<Screenshot>>> {
    try {
      const result = await this.dao.getPaginated(page, pageSize, filters);
      return success(result);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to get screenshots'));
    }
  }

  /**
   * Get screenshot by ID
   */
  async getScreenshotById(id: string): Promise<Result<Screenshot | null>> {
    try {
      const screenshot = await this.dao.getById(id);
      return success(screenshot);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to get screenshot'));
    }
  }

  /**
   * Update a screenshot
   */
  async updateScreenshot(id: string, updates: Partial<Screenshot>): Promise<Result<void>> {
    try {
      await this.dao.update(id, updates);
      return success(undefined);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to update screenshot'));
    }
  }

  /**
   * Delete screenshots
   */
  async deleteScreenshots(ids: string[]): Promise<Result<number>> {
    try {
      const count = await this.dao.deleteByIds(ids);
      return success(count);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to delete screenshots'));
    }
  }

  /**
   * Get total count
   */
  async getTotalCount(): Promise<Result<number>> {
    try {
      const count = await this.dao.getTotalCount();
      return success(count);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to get count'));
    }
  }

  /**
   * Toggle favorite
   */
  async toggleFavorite(id: string): Promise<Result<boolean>> {
    try {
      const isFavorite = await this.dao.toggleFavorite(id);
      return success(isFavorite);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to toggle favorite'));
    }
  }

  /**
   * Toggle archive
   */
  async toggleArchive(id: string): Promise<Result<boolean>> {
    try {
      const isArchived = await this.dao.toggleArchive(id);
      return success(isArchived);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to toggle archive'));
    }
  }

  /**
   * Check URI existence
   */
  async existsByUri(uri: string): Promise<boolean> {
    return this.dao.existsByUri(uri);
  }

  /**
   * Get unprocessed screenshots for OCR
   */
  async getUnprocessedScreenshots(limit: number): Promise<Result<Screenshot[]>> {
    try {
      const screenshots = await this.dao.getUnprocessed(limit);
      return success(screenshots);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to get unprocessed'));
    }
  }
}
