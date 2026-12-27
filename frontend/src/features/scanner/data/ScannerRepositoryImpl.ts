/**
 * SnapSort AI — Scanner Repository Implementation
 * Bridges MediaStore API and SQLite storage
 */

import { media } from './access';
import { screenshotScore } from './detection';
import { SettingsStorage } from '@core/storage';
import { rows } from '@core/database/library';
import { Screenshot, PaginatedResponse, Result } from '@core/types';
import { generateId, success, failure } from '@core/utils';
import { IScannerRepository, ScreenshotFilters, createScreenshot } from '../domain';
import { ScreenshotDAO } from './ScreenshotDAO';
import { removeMedia } from './removeMedia';
const dao = new ScreenshotDAO();

export class ScannerRepositoryImpl implements IScannerRepository {
  constructor() {}

  /**
   * Scan device gallery using MediaStore API
   */
  async scanGallery(
    batchSize: number,
    afterCursor?: string,
  ): Promise<
    Result<{
      screenshots: Screenshot[];
      hasMore: boolean;
      endCursor: string | null;
    }>
  > {
    try {
      const since =
        rows<{ watermark: number }>('SELECT watermark FROM scan_state')[0]?.watermark ?? 0;
      type Photo = Pick<
        Screenshot,
        'uri' | 'filename' | 'width' | 'height' | 'sizeBytes' | 'createdAt' | 'modifiedAt'
      > & { folder: string; mime: string; cursor: string };
      const photos: Photo[] = await media.page(afterCursor ?? '0', since, batchSize);
      const { includeFolders, excludeFolders } = SettingsStorage.get();
      const screenshots = photos
        .filter(
          (p) =>
            screenshotScore(p.filename, p.folder, p.mime, includeFolders, excludeFolders) >= 0.8,
        )
        .map((p) => createScreenshot({ ...p, id: generateId(), hash: null, categoryId: null }));
      return success({
        screenshots,
        hasMore: photos.length === batchSize,
        endCursor: photos[photos.length - 1]?.cursor ?? null,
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
      return success(await dao.insertBatch(screenshots));
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to save screenshots'));
    }
  }

  /**
   * Get paginated screenshots from SQLite
   */
  async getScreenshots(
    page: number,
    pageSize: number,
    filters?: ScreenshotFilters,
  ): Promise<Result<PaginatedResponse<Screenshot>>> {
    try {
      return success(await dao.getPaginated(page, pageSize, filters));
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to get screenshots'));
    }
  }

  /**
   * Get screenshot by ID from SQLite
   */
  async getScreenshotById(id: string): Promise<Result<Screenshot | null>> {
    try {
      return success(await dao.getById(id));
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to get screenshot'));
    }
  }

  /**
   * Update a screenshot on SQLite
   */
  async updateScreenshot(id: string, updates: Partial<Screenshot>): Promise<Result<void>> {
    try {
      return success(await dao.update(id, updates));
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to update screenshot'));
    }
  }

  /**
   * Delete screenshots on SQLite
   */
  async deleteScreenshots(ids: string[]): Promise<Result<number>> {
    try {
      return success(await removeMedia(ids));
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to delete screenshots'));
    }
  }

  /**
   * Get total count from SQLite
   */
  async getTotalCount(): Promise<Result<number>> {
    try {
      return success(await dao.getTotalCount());
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to get count'));
    }
  }

  /**
   * Toggle favorite on SQLite
   */
  async toggleFavorite(id: string): Promise<Result<boolean>> {
    try {
      return success(await dao.toggleFavorite(id));
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to toggle favorite'));
    }
  }

  /**
   * Toggle archive on SQLite
   */
  async toggleArchive(id: string): Promise<Result<boolean>> {
    try {
      return success(await dao.toggleArchive(id));
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to toggle archive'));
    }
  }

  /**
   * Check URI existence on SQLite
   */
  async existsByUri(uri: string): Promise<boolean> {
    return dao.existsByUri(uri);
  }

  /**
   * Get unprocessed screenshots for OCR from SQLite
   */
  async getUnprocessedScreenshots(limit: number): Promise<Result<Screenshot[]>> {
    try {
      return success(await dao.getUnprocessed(limit));
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to get unprocessed'));
    }
  }
}
