/**
 * SnapSort AI — Application Constants
 */

/** Database configuration */
export const DATABASE = {
  NAME: 'snapsort.db',
  VERSION: 3,
} as const;

/** MMKV storage keys */
export const STORAGE_KEYS = {
  SETTINGS: 'app_settings',
  ONBOARDING_COMPLETE: 'onboarding_complete',
  THEME_PREFERENCE: 'theme_preference',
  SCAN_PROGRESS: 'scan_progress',
  LAST_SCAN_TIME: 'last_scan_time',
  SEARCH_HISTORY: 'search_history',
  FIRST_LAUNCH: 'first_launch',
} as const;

/** Screenshot scanning configuration */
export const SCANNER = {
  BATCH_SIZE: 50,
  PAGE_SIZE: 30,
  MAX_CONCURRENT_SCANS: 3,
  THUMBNAIL_SIZE: 200,
  SCAN_DEBOUNCE_MS: 500,
} as const;

/** OCR processing configuration */
export const OCR = {
  MAX_CONCURRENT: 2,
  MAX_RETRIES: 3,
  RETRY_DELAY_MS: 1000,
  QUEUE_BATCH_SIZE: 10,
  MIN_CONFIDENCE: 0.3,
} as const;

/** Duplicate detection configuration */
export const DUPLICATES = {
  HASH_SIZE: 16,
  SIMILARITY_THRESHOLD: 0.9,
  MAX_HAMMING_DISTANCE: 10,
  BATCH_SIZE: 20,
} as const;

/** Cleanup thresholds */
export const CLEANUP = {
  OLD_SCREENSHOT_DAYS: 90,
  LARGE_FILE_BYTES: 5 * 1024 * 1024, // 5MB
  STORAGE_WARNING_PERCENT: 80,
} as const;

/** Animation configuration */
export const ANIMATION = {
  DURATION_FAST: 200,
  DURATION_NORMAL: 300,
  DURATION_SLOW: 500,
  SPRING_CONFIG: {
    damping: 15,
    stiffness: 150,
    mass: 0.5,
  },
  TIMING_CONFIG: {
    duration: 300,
  },
} as const;

/** Layout constants */
export const LAYOUT = {
  SCREEN_PADDING: 16,
  CARD_BORDER_RADIUS: 16,
  CARD_PADDING: 16,
  GRID_COLUMNS: 3,
  GRID_GAP: 4,
  HEADER_HEIGHT: 56,
  TAB_BAR_HEIGHT: 64,
  BOTTOM_SHEET_HANDLE_HEIGHT: 24,
  FAB_SIZE: 56,
  FAB_MARGIN: 16,
  THUMBNAIL_ASPECT_RATIO: 16 / 9,
} as const;

/** Search configuration */
export const SEARCH = {
  DEBOUNCE_MS: 300,
  MIN_QUERY_LENGTH: 2,
  MAX_SUGGESTIONS: 8,
  MAX_HISTORY: 20,
  RESULTS_PAGE_SIZE: 20,
} as const;

/** Category definitions with metadata */
export const CATEGORIES = {
  notes: {
    name: 'Notes',
    icon: 'document-text',
    color: '#6366F1',
    keywords: ['note', 'memo', 'reminder', 'todo', 'list', 'notepad', 'sticky'],
  },
  receipts: {
    name: 'Receipts',
    icon: 'receipt',
    color: '#10B981',
    keywords: [
      'receipt',
      'invoice',
      'payment',
      'total',
      'subtotal',
      'tax',
      'bill',
      'order',
      'purchase',
      'transaction',
    ],
  },
  study_material: {
    name: 'Study Material',
    icon: 'school',
    color: '#8B5CF6',
    keywords: [
      'lecture',
      'study',
      'exam',
      'quiz',
      'homework',
      'assignment',
      'course',
      'chapter',
      'textbook',
      'formula',
    ],
  },
  shopping: {
    name: 'Shopping',
    icon: 'cart',
    color: '#F59E0B',
    keywords: [
      'amazon',
      'flipkart',
      'shopping',
      'cart',
      'price',
      'discount',
      'offer',
      'sale',
      'buy',
      'product',
      'delivery',
    ],
  },
  otp: {
    name: 'OTP Screenshots',
    icon: 'key',
    color: '#EF4444',
    keywords: [
      'otp',
      'verification',
      'code',
      'one time',
      'password',
      'verify',
      'authenticate',
      'pin',
      '2fa',
    ],
  },
  tickets: {
    name: 'Tickets',
    icon: 'ticket',
    color: '#06B6D4',
    keywords: [
      'ticket',
      'booking',
      'reservation',
      'flight',
      'train',
      'bus',
      'movie',
      'event',
      'pnr',
      'boarding',
    ],
  },
  memes: {
    name: 'Memes',
    icon: 'happy',
    color: '#F97316',
    keywords: ['meme', 'funny', 'lol', 'lmao', 'joke', 'humor'],
  },
  documents: {
    name: 'Documents',
    icon: 'folder',
    color: '#3B82F6',
    keywords: [
      'document',
      'pdf',
      'form',
      'certificate',
      'license',
      'id',
      'passport',
      'aadhaar',
      'pan',
      'report',
    ],
  },
  code_snippets: {
    name: 'Code Snippets',
    icon: 'code-slash',
    color: '#14B8A6',
    keywords: [
      'code',
      'function',
      'const',
      'let',
      'var',
      'import',
      'export',
      'class',
      'def',
      'return',
      'console',
      'error',
      'debug',
      'github',
      'stackoverflow',
      'terminal',
      'npm',
      'git',
    ],
  },
  social_media: {
    name: 'Social Media',
    icon: 'share-social',
    color: '#EC4899',
    keywords: [
      'instagram',
      'twitter',
      'facebook',
      'whatsapp',
      'telegram',
      'snapchat',
      'tiktok',
      'youtube',
      'reddit',
      'linkedin',
      'chat',
      'message',
      'story',
      'post',
      'retweet',
      'like',
      'follow',
    ],
  },
  uncategorized: {
    name: 'Uncategorized',
    icon: 'help-circle',
    color: '#6B7280',
    keywords: [],
  },
} as const;
