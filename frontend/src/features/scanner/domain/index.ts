/**
 * SnapSort AI — Scanner Domain Layer
 * Screenshot entity and ScannerRepository interface
 */

import { Screenshot, PaginatedResponse, Result } from '@core/types';

/** Screenshot entity factory */
export const createScreenshot = (
  params: Omit<Screenshot, 'isFavorite' | 'isArchived' | 'isDuplicate' | 'duplicateGroupId' | 'ocrText' | 'thumbnailUri'> & {
    isFavorite?: boolean;
    isArchived?: boolean;
    isDuplicate?: boolean;
    duplicateGroupId?: string | null;
    ocrText?: string | null;
    thumbnailUri?: string | null;
  },
): Screenshot => ({
  isFavorite: false,
  isArchived: false,
  isDuplicate: false,
  duplicateGroupId: null,
  ocrText: null,
  thumbnailUri: null,
  ...params,
});

/** Scanner repository interface — abstracts data access for the scanner feature */
export interface IScannerRepository {
  /** Scan the device gallery for screenshots */
  scanGallery(batchSize: number, afterCursor?: string): Promise<Result<{
    screenshots: Screenshot[];
    hasMore: boolean;
    endCursor: string | null;
  }>>;

  /** Save screenshots to local database */
  saveScreenshots(screenshots: Screenshot[]): Promise<Result<number>>;

  /** Get screenshots with pagination */
  getScreenshots(
    page: number,
    pageSize: number,
    filters?: ScreenshotFilters,
  ): Promise<Result<PaginatedResponse<Screenshot>>>;

  /** Get a single screenshot by ID */
  getScreenshotById(id: string): Promise<Result<Screenshot | null>>;

  /** Update a screenshot */
  updateScreenshot(id: string, updates: Partial<Screenshot>): Promise<Result<void>>;

  /** Delete screenshots by IDs */
  deleteScreenshots(ids: string[]): Promise<Result<number>>;

  /** Get the total count of screenshots */
  getTotalCount(): Promise<Result<number>>;

  /** Toggle favorite status */
  toggleFavorite(id: string): Promise<Result<boolean>>;

  /** Toggle archive status */
  toggleArchive(id: string): Promise<Result<boolean>>;

  /** Check if a screenshot URI already exists */
  existsByUri(uri: string): Promise<boolean>;

  /** Get screenshots that need OCR processing */
  getUnprocessedScreenshots(limit: number): Promise<Result<Screenshot[]>>;
}

/** Filters for querying screenshots */
export interface ScreenshotFilters {
  categoryId?: string;
  isFavorite?: boolean;
  isArchived?: boolean;
  isDuplicate?: boolean;
  dateRange?: { start: number; end: number };
  sortBy?: 'created_at' | 'size' | 'name';
  sortOrder?: 'asc' | 'desc';
  searchText?: string;
}
