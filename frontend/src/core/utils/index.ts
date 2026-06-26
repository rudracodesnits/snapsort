/**
 * SnapSort AI — Utility Functions
 */

import { v4 as uuidv4 } from 'uuid';

/**
 * Generate a UUID v4
 */
export const generateId = (): string => uuidv4();

/**
 * Format bytes into human-readable string
 */
export const formatBytes = (bytes: number, decimals = 1): string => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(decimals))} ${sizes[i]}`;
};

/**
 * Format a timestamp into a relative time string
 */
export const formatRelativeTime = (timestamp: number): string => {
  const now = Date.now();
  const diff = now - timestamp;

  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  const months = Math.floor(days / 30);
  const years = Math.floor(months / 12);

  if (years > 0) return `${years}y ago`;
  if (months > 0) return `${months}mo ago`;
  if (days > 0) return `${days}d ago`;
  if (hours > 0) return `${hours}h ago`;
  if (minutes > 0) return `${minutes}m ago`;
  return 'Just now';
};

/**
 * Format a timestamp to date string
 */
export const formatDate = (timestamp: number): string => {
  const date = new Date(timestamp);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

/**
 * Format a timestamp to date + time string
 */
export const formatDateTime = (timestamp: number): string => {
  const date = new Date(timestamp);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

/**
 * Debounce a function
 */
export const debounce = <T extends (...args: never[]) => unknown>(
  fn: T,
  delay: number,
): ((...args: Parameters<T>) => void) => {
  let timeoutId: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  };
};

/**
 * Throttle a function
 */
export const throttle = <T extends (...args: never[]) => unknown>(
  fn: T,
  limit: number,
): ((...args: Parameters<T>) => void) => {
  let inThrottle = false;
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      fn(...args);
      inThrottle = true;
      setTimeout(() => {
        inThrottle = false;
      }, limit);
    }
  };
};

/**
 * Chunk an array into smaller arrays
 */
export const chunk = <T>(array: T[], size: number): T[][] => {
  const chunks: T[][] = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
};

/**
 * Sleep for a given number of milliseconds
 */
export const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Clamp a number between min and max
 */
export const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max);

/**
 * Check if a string looks like a screenshot filename
 */
export const isScreenshotFilename = (filename: string): boolean => {
  const lower = filename.toLowerCase();
  const screenshotPatterns = [
    'screenshot',
    'screen shot',
    'screen_shot',
    'capture',
    'img_',
    'screen-',
    'snap',
  ];
  return screenshotPatterns.some((pattern) => lower.includes(pattern));
};

/**
 * Extract file extension from a URI or path
 */
export const getFileExtension = (uri: string): string => {
  const match = uri.match(/\.([a-zA-Z0-9]+)(?:\?|$)/);
  return match ? match[1].toLowerCase() : '';
};

/**
 * Check if a file is an image based on extension
 */
export const isImageFile = (uri: string): boolean => {
  const ext = getFileExtension(uri);
  return ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'heic', 'heif'].includes(ext);
};

/**
 * Compute Hamming distance between two hex hash strings
 */
export const hammingDistance = (hash1: string, hash2: string): number => {
  if (hash1.length !== hash2.length) {
    throw new Error('Hashes must be the same length');
  }

  let distance = 0;
  for (let i = 0; i < hash1.length; i++) {
    const xor = parseInt(hash1[i], 16) ^ parseInt(hash2[i], 16);
    // Count set bits (Brian Kernighan's algorithm)
    let bits = xor;
    while (bits) {
      bits &= bits - 1;
      distance++;
    }
  }
  return distance;
};

/**
 * Convert similarity score (0-1) to percentage string
 */
export const similarityToPercent = (similarity: number): string =>
  `${Math.round(similarity * 100)}%`;

/**
 * Create a Result success value
 */
export const success = <T>(data: T): { success: true; data: T } => ({
  success: true,
  data,
});

/**
 * Create a Result error value
 */
export const failure = <E = Error>(error: E): { success: false; error: E } => ({
  success: false,
  error,
});

import { CATEGORIES } from '../constants';

export const categoryIdToSlugMap: Record<string, string> = {
  cat_notes: 'notes',
  cat_receipts: 'receipts',
  cat_study: 'study_material',
  cat_shopping: 'shopping',
  cat_otp: 'otp',
  cat_tickets: 'tickets',
  cat_memes: 'memes',
  cat_docs: 'documents',
  cat_code: 'code_snippets',
  cat_social: 'social_media',
  cat_uncat: 'uncategorized',
};

export const getCategoryColor = (categoryId: string | null): string | undefined => {
  if (!categoryId) return undefined;
  const slug = categoryIdToSlugMap[categoryId];
  if (!slug) return undefined;
  return CATEGORIES[slug as keyof typeof CATEGORIES]?.color;
};

