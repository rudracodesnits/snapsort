/**
 * SnapSort AI — OCR Feature Module
 * Text extraction using Google ML Kit, queue-based processing, and SQLite persistence
 */

import { getDatabase } from '@core/database';
import { OCRResult, OCRQueueItem, Result, Screenshot } from '@core/types';
import { OCR } from '@core/constants';
import { generateId, success, failure, chunk, sleep } from '@core/utils';

// ─── Domain ─────────────────────────────────────────────────────────

export interface IOCRRepository {
  processScreenshot(screenshot: Screenshot): Promise<Result<OCRResult>>;
  getOCRResult(screenshotId: string): Promise<Result<OCRResult | null>>;
  batchProcess(screenshots: Screenshot[]): Promise<Result<number>>;
  getProcessedCount(): Promise<number>;
  getPendingCount(): Promise<number>;
}

// ─── Text Extractor Service ─────────────────────────────────────────

/**
 * Wraps Google ML Kit Text Recognition
 */
export class TextExtractor {
  /**
   * Extract text from an image URI using ML Kit
   */
  async extractText(imageUri: string): Promise<Result<{
    text: string;
    confidence: number;
    blocks: Array<{
      text: string;
      confidence: number;
      boundingBox: { x: number; y: number; width: number; height: number };
      lines: Array<{
        text: string;
        confidence: number;
        boundingBox: { x: number; y: number; width: number; height: number };
      }>;
    }>;
  }>> {
    try {
      // Import ML Kit dynamically to avoid loading it at startup
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const TextRecognition = require('@react-native-ml-kit/text-recognition');
      const result = await TextRecognition.default.recognize(imageUri);

      if (!result || !result.text) {
        return success({ text: '', confidence: 0, blocks: [] });
      }

      const blocks = (result.blocks ?? []).map((block: {
        text: string;
        confidence?: number;
        frame?: { x: number; y: number; width: number; height: number };
        lines?: Array<{
          text: string;
          confidence?: number;
          frame?: { x: number; y: number; width: number; height: number };
        }>;
      }) => ({
        text: block.text,
        confidence: block.confidence ?? 0,
        boundingBox: block.frame ?? { x: 0, y: 0, width: 0, height: 0 },
        lines: (block.lines ?? []).map((line) => ({
          text: line.text,
          confidence: line.confidence ?? 0,
          boundingBox: line.frame ?? { x: 0, y: 0, width: 0, height: 0 },
        })),
      }));

      // Calculate average confidence
      const avgConfidence = blocks.length > 0
        ? blocks.reduce((sum: number, b: { confidence: number }) => sum + b.confidence, 0) / blocks.length
        : 0;

      return success({
        text: result.text,
        confidence: avgConfidence,
        blocks,
      });
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('OCR extraction failed'));
    }
  }
}

// ─── OCR Result DAO ─────────────────────────────────────────────────

export class OCRResultDAO {
  async insert(ocrResult: OCRResult): Promise<void> {
    const db = getDatabase();
    db.execute(
      `INSERT OR REPLACE INTO ocr_results
        (id, screenshot_id, extracted_text, processed_at, confidence, language, blocks_json)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        ocrResult.id,
        ocrResult.screenshotId,
        ocrResult.extractedText,
        ocrResult.processedAt,
        ocrResult.confidence,
        ocrResult.language,
        JSON.stringify(ocrResult.blocks),
      ],
    );
  }

  async getByScreenshotId(screenshotId: string): Promise<OCRResult | null> {
    const db = getDatabase();
    const result = db.execute(
      'SELECT * FROM ocr_results WHERE screenshot_id = ?',
      [screenshotId],
    );

    if (result.rows && result.rows.length > 0) {
      const row = result.rows.item(0);
      return {
        id: row.id,
        screenshotId: row.screenshot_id,
        extractedText: row.extracted_text,
        processedAt: row.processed_at,
        confidence: row.confidence,
        language: row.language,
        blocks: JSON.parse(row.blocks_json ?? '[]'),
      };
    }
    return null;
  }

  async getProcessedCount(): Promise<number> {
    const db = getDatabase();
    const result = db.execute('SELECT COUNT(*) as count FROM ocr_results');
    return result.rows?.item(0)?.count ?? 0;
  }

  async searchText(query: string, limit: number = 50): Promise<Array<{
    screenshotId: string;
    extractedText: string;
    rank: number;
  }>> {
    const db = getDatabase();
    const result = db.execute(
      `SELECT screenshot_id, extracted_text, rank
       FROM ocr_fts
       WHERE ocr_fts MATCH ?
       ORDER BY rank
       LIMIT ?`,
      [query, limit],
    );

    const results: Array<{ screenshotId: string; extractedText: string; rank: number }> = [];
    if (result.rows) {
      for (let i = 0; i < result.rows.length; i++) {
        const row = result.rows.item(i);
        results.push({
          screenshotId: row.screenshot_id,
          extractedText: row.extracted_text,
          rank: row.rank,
        });
      }
    }
    return results;
  }
}

// ─── OCR Processor ──────────────────────────────────────────────────

/**
 * Queue-based OCR processor with batch processing and retry logic
 */
export class OCRProcessor {
  private textExtractor: TextExtractor;
  private ocrResultDAO: OCRResultDAO;
  private isProcessing = false;
  private queue: OCRQueueItem[] = [];

  constructor() {
    this.textExtractor = new TextExtractor();
    this.ocrResultDAO = new OCRResultDAO();
  }

  /**
   * Add screenshots to the processing queue
   */
  enqueue(screenshots: Screenshot[]): void {
    const items: OCRQueueItem[] = screenshots.map((s) => ({
      screenshotId: s.id,
      uri: s.uri,
      priority: 0,
      retryCount: 0,
      status: 'pending' as const,
    }));
    this.queue.push(...items);

    if (!this.isProcessing) {
      this.processQueue();
    }
  }

  /**
   * Process the queue in batches
   */
  private async processQueue(): Promise<void> {
    if (this.isProcessing) return;
    this.isProcessing = true;

    try {
      while (this.queue.length > 0) {
        const batch = this.queue.splice(0, OCR.QUEUE_BATCH_SIZE);

        const promises = batch.map((item) => this.processItem(item));

        // Process with concurrency limit
        const chunks = chunk(promises, OCR.MAX_CONCURRENT);
        for (const chunkGroup of chunks) {
          await Promise.allSettled(chunkGroup);
        }
      }
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * Process a single OCR queue item
   */
  private async processItem(item: OCRQueueItem): Promise<void> {
    try {
      item.status = 'processing';

      const extractResult = await this.textExtractor.extractText(item.uri);

      if (!extractResult.success) {
        item.retryCount++;
        if (item.retryCount < OCR.MAX_RETRIES) {
          await sleep(OCR.RETRY_DELAY_MS * item.retryCount);
          this.queue.push(item);
        } else {
          item.status = 'failed';
        }
        return;
      }

      const { text, confidence, blocks } = extractResult.data;

      if (text.length === 0 || confidence < OCR.MIN_CONFIDENCE) {
        item.status = 'completed';
        return;
      }

      const ocrResult: OCRResult = {
        id: generateId(),
        screenshotId: item.screenshotId,
        extractedText: text,
        processedAt: Date.now(),
        confidence,
        language: null,
        blocks,
      };

      await this.ocrResultDAO.insert(ocrResult);
      item.status = 'completed';
    } catch (error) {
      console.error('[OCRProcessor] Failed to process:', item.screenshotId, error);
      item.status = 'failed';
    }
  }

  /**
   * Get processing status
   */
  getStatus(): {
    queueLength: number;
    isProcessing: boolean;
  } {
    return {
      queueLength: this.queue.length,
      isProcessing: this.isProcessing,
    };
  }
}

// ─── OCR Repository Implementation ─────────────────────────────────

export class OCRRepositoryImpl implements IOCRRepository {
  private processor: OCRProcessor;
  private resultDAO: OCRResultDAO;

  constructor() {
    this.processor = new OCRProcessor();
    this.resultDAO = new OCRResultDAO();
  }

  async processScreenshot(screenshot: Screenshot): Promise<Result<OCRResult>> {
    try {
      const extractor = new TextExtractor();
      const extractResult = await extractor.extractText(screenshot.uri);

      if (!extractResult.success) {
        return failure(extractResult.error);
      }

      const { text, confidence, blocks } = extractResult.data;
      const ocrResult: OCRResult = {
        id: generateId(),
        screenshotId: screenshot.id,
        extractedText: text,
        processedAt: Date.now(),
        confidence,
        language: null,
        blocks,
      };

      await this.resultDAO.insert(ocrResult);
      return success(ocrResult);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('OCR processing failed'));
    }
  }

  async getOCRResult(screenshotId: string): Promise<Result<OCRResult | null>> {
    try {
      const result = await this.resultDAO.getByScreenshotId(screenshotId);
      return success(result);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to get OCR result'));
    }
  }

  async batchProcess(screenshots: Screenshot[]): Promise<Result<number>> {
    try {
      this.processor.enqueue(screenshots);
      return success(screenshots.length);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Batch process failed'));
    }
  }

  async getProcessedCount(): Promise<number> {
    return this.resultDAO.getProcessedCount();
  }

  async getPendingCount(): Promise<number> {
    const db = getDatabase();
    const result = db.execute(
      `SELECT COUNT(*) as count FROM screenshots s
       LEFT JOIN ocr_results o ON s.id = o.screenshot_id
       WHERE o.id IS NULL`,
    );
    return result.rows?.item(0)?.count ?? 0;
  }
}

// ─── OCR Store ──────────────────────────────────────────────────────

import { create } from 'zustand';

interface OCRState {
  isProcessing: boolean;
  processedCount: number;
  pendingCount: number;
  currentScreenshotId: string | null;
  error: string | null;

  startBatchOCR: (screenshots: Screenshot[]) => Promise<void>;
  getStats: () => Promise<void>;
}

const ocrRepository = new OCRRepositoryImpl();

export const useOCRStore = create<OCRState>((set, get) => ({
  isProcessing: false,
  processedCount: 0,
  pendingCount: 0,
  currentScreenshotId: null,
  error: null,

  startBatchOCR: async (screenshots: Screenshot[]) => {
    set({ isProcessing: true, error: null });
    try {
      await ocrRepository.batchProcess(screenshots);
      await get().getStats();
    } catch (error) {
      set({ error: 'OCR processing failed' });
    } finally {
      set({ isProcessing: false });
    }
  },

  getStats: async () => {
    const processedCount = await ocrRepository.getProcessedCount();
    const pendingCount = await ocrRepository.getPendingCount();
    set({ processedCount, pendingCount });
  },
}));
