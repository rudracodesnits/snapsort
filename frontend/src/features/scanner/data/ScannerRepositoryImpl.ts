/**
 * SnapSort AI — Scanner Repository Implementation
 * Bridges CameraRoll API and SQLite storage
 */

import { CameraRoll } from '@react-native-camera-roll/camera-roll';
import { Screenshot, PaginatedResponse, Result } from '@core/types';
import { generateId, isScreenshotFilename, success, failure } from '@core/utils';
import { IScannerRepository, ScreenshotFilters, createScreenshot } from '../domain';
import { apiClient } from '@core/api';

export class ScannerRepositoryImpl implements IScannerRepository {
  constructor() {}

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
          // TODO: Check if already imported via API
          const exists = await this.existsByUri(photo.image.uri);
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
   * Save screenshots to backend
   */
  async saveScreenshots(screenshots: Screenshot[]): Promise<Result<number>> {
    try {
      let count = 0;
      for (const screenshot of screenshots) {
        await apiClient.post('/screenshots', screenshot);
        count++;
      }
      return success(count);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to save screenshots'));
    }
  }

  /**
   * Get paginated screenshots from backend
   */
  async getScreenshots(
    page: number,
    pageSize: number,
    filters?: ScreenshotFilters,
  ): Promise<Result<PaginatedResponse<Screenshot>>> {
    try {
      const response = await apiClient.get<{ success: boolean; data: Screenshot[] }>('/screenshots', {
        categoryId: filters?.categoryId,
        isFavorite: filters?.isFavorite,
        isArchived: filters?.isArchived,
        isDuplicate: filters?.isDuplicate,
      });

      // Mock pagination since backend doesn't support it yet
      const allData = response.data || [];
      const startIndex = (page - 1) * pageSize;
      const paginatedData = allData.slice(startIndex, startIndex + pageSize);

      return success({
        data: paginatedData,
        meta: {
          totalItems: allData.length,
          page,
          pageSize,
          totalPages: Math.ceil(allData.length / pageSize),
          hasNextPage: startIndex + pageSize < allData.length,
          hasPreviousPage: page > 1,
        },
      });
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to get screenshots'));
    }
  }

  /**
   * Get screenshot by ID from backend
   */
  async getScreenshotById(id: string): Promise<Result<Screenshot | null>> {
    try {
      const response = await apiClient.get<{ success: boolean; data: Screenshot }>(`/screenshots/${id}`);
      return success(response.data);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to get screenshot'));
    }
  }

  /**
   * Update a screenshot on backend
   */
  async updateScreenshot(id: string, updates: Partial<Screenshot>): Promise<Result<void>> {
    try {
      await apiClient.put(`/screenshots/${id}`, updates);
      return success(undefined);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to update screenshot'));
    }
  }

  /**
   * Delete screenshots on backend
   */
  async deleteScreenshots(ids: string[]): Promise<Result<number>> {
    try {
      let count = 0;
      for (const id of ids) {
        await apiClient.delete(`/screenshots/${id}`);
        count++;
      }
      return success(count);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to delete screenshots'));
    }
  }

  /**
   * Get total count from backend
   */
  async getTotalCount(): Promise<Result<number>> {
    try {
      const response = await apiClient.get<{ success: boolean; data: Screenshot[] }>('/screenshots');
      return success(response.data?.length || 0);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to get count'));
    }
  }

  /**
   * Toggle favorite on backend
   */
  async toggleFavorite(id: string): Promise<Result<boolean>> {
    try {
      const response = await apiClient.post<{ success: boolean; data: { isFavorite: boolean } }>(`/screenshots/${id}/toggle-favorite`);
      return success(response.data.isFavorite);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to toggle favorite'));
    }
  }

  /**
   * Toggle archive on backend
   */
  async toggleArchive(id: string): Promise<Result<boolean>> {
    try {
      const response = await apiClient.post<{ success: boolean; data: { isArchived: boolean } }>(`/screenshots/${id}/toggle-archive`);
      return success(response.data.isArchived);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to toggle archive'));
    }
  }

  /**
   * Check URI existence on backend
   */
  async existsByUri(uri: string): Promise<boolean> {
    try {
      const response = await apiClient.get<{ success: boolean; data: Screenshot[] }>('/screenshots');
      return response.data?.some((s: any) => s.uri === uri) ?? false;
    } catch {
      return false;
    }
  }

  /**
   * Get unprocessed screenshots for OCR from backend
   */
  async getUnprocessedScreenshots(limit: number): Promise<Result<Screenshot[]>> {
    try {
      // In a real app we'd have a specific endpoint, but here we can just fetch and filter
      const response = await apiClient.get<{ success: boolean; data: Screenshot[] }>('/screenshots');
      const unprocessed = (response.data || []).filter((s: any) => !s.ocrText).slice(0, limit);
      return success(unprocessed);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to get unprocessed'));
    }
  }
}
