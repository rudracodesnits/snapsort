// SnapSort AI — Core Type Definitions

/**
 * Represents a screenshot entity stored in SQLite
 */
export interface Screenshot {
  id: string;
  uri: string;
  filename: string;
  width: number;
  height: number;
  sizeBytes: number;
  createdAt: number;
  modifiedAt: number;
  hash: string | null;
  categoryId: string | null;
  isFavorite: boolean;
  isArchived: boolean;
  isDuplicate: boolean;
  duplicateGroupId: string | null;
  ocrText: string | null;
  thumbnailUri: string | null;
}

/**
 * OCR extraction result
 */
export interface OCRResult {
  id: string;
  screenshotId: string;
  extractedText: string;
  processedAt: number;
  confidence: number;
  language: string | null;
  blocks: OCRBlock[];
}

/**
 * A block of text recognized by OCR
 */
export interface OCRBlock {
  text: string;
  boundingBox: BoundingBox;
  confidence: number;
  lines: OCRLine[];
}

/**
 * A line of text within an OCR block
 */
export interface OCRLine {
  text: string;
  boundingBox: BoundingBox;
  confidence: number;
}

/**
 * Bounding box coordinates
 */
export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Screenshot category
 */
export interface Category {
  id: string;
  name: string;
  slug: CategorySlug;
  icon: string;
  color: string;
  isSystem: boolean;
  screenshotCount: number;
  createdAt: number;
}

/**
 * Predefined category slugs
 */
export type CategorySlug =
  | 'notes'
  | 'receipts'
  | 'study_material'
  | 'shopping'
  | 'otp'
  | 'tickets'
  | 'memes'
  | 'documents'
  | 'code_snippets'
  | 'social_media'
  | 'uncategorized';

/**
 * Collection (auto-generated or user-created)
 */
export interface Collection {
  id: string;
  name: string;
  type: CollectionType;
  icon: string | null;
  coverImageUri: string | null;
  screenshotCount: number;
  createdAt: number;
  updatedAt: number;
}

export type CollectionType = 'auto' | 'user' | 'favorites' | 'archived';

/**
 * Collection-screenshot relationship
 */
export interface CollectionItem {
  id: string;
  collectionId: string;
  screenshotId: string;
  addedAt: number;
}

/**
 * Duplicate group for similar screenshots
 */
export interface DuplicateGroup {
  id: string;
  representativeId: string;
  similarityScore: number;
  screenshotIds: string[];
  createdAt: number;
}

/**
 * Tag for screenshots
 */
export interface Tag {
  id: string;
  name: string;
  color: string | null;
}

/**
 * Search result with relevance scoring
 */
export interface SearchResult {
  screenshot: Screenshot;
  relevanceScore: number;
  matchedText: string | null;
  matchedCategory: string | null;
  highlightRanges: Array<{ start: number; end: number }>;
}

/**
 * Search query parameters
 */
export interface SearchQuery {
  text: string;
  categoryFilter: CategorySlug | null;
  dateRange: DateRange | null;
  isFavorite: boolean | null;
  sortBy: SortField;
  sortOrder: SortOrder;
  limit: number;
  offset: number;
}

export interface DateRange {
  start: number;
  end: number;
}

export type SortField = 'created_at' | 'relevance' | 'size' | 'name';
export type SortOrder = 'asc' | 'desc';

/**
 * Cleanup statistics for dashboard
 */
export interface CleanupStats {
  totalScreenshots: number;
  totalSizeBytes: number;
  duplicateCount: number;
  duplicateSizeBytes: number;
  oldScreenshotsCount: number;
  oldScreenshotsSizeBytes: number;
  categorizedCount: number;
  uncategorizedCount: number;
  ocrProcessedCount: number;
  ocrPendingCount: number;
  recommendedDeletions: RecommendedDeletion[];
}

/**
 * A recommended deletion action
 */
export interface RecommendedDeletion {
  type: 'duplicate' | 'old' | 'large' | 'blurry';
  screenshotIds: string[];
  reason: string;
  potentialSavingsBytes: number;
}

/**
 * Scan progress state
 */
export interface ScanProgress {
  isScanning: boolean;
  totalFound: number;
  processed: number;
  currentBatch: number;
  totalBatches: number;
  startedAt: number | null;
  estimatedTimeRemaining: number | null;
}

/**
 * OCR processing queue item
 */
export interface OCRQueueItem {
  screenshotId: string;
  uri: string;
  priority: number;
  retryCount: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
}

/**
 * App settings stored in MMKV
 */
export interface AppSettings {
  theme: 'light' | 'dark' | 'system';
  includeFolders?: string;
  excludeFolders?: string;
  devanagari?: boolean;
  oldDays?: number;
  background?: boolean;
  chargingOnly?: boolean;
  batterySaver?: boolean;
  backgroundDuplicates?: boolean;
  autoScan: boolean;
  autoOCR: boolean;
  scanInterval: number;
  maxConcurrentOCR: number;
  imageQuality: 'low' | 'medium' | 'high';
  storageWarningThreshold: number;
  hapticFeedback: boolean;
  notifications: boolean;
  onboardingComplete: boolean;
}

/**
 * Pagination metadata
 */
export interface PaginationMeta {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

/**
 * Generic paginated response
 */
export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

/**
 * Result type for operations that can fail
 */
export type Result<T, E = Error> = { success: true; data: T } | { success: false; error: E };

/**
 * Image hash for perceptual comparison
 */
export interface ImageHash {
  screenshotId: string;
  averageHash: string;
  differenceHash: string;
  hashSize: number;
}
