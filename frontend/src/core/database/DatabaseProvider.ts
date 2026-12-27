/**
 * SnapSort AI — SQLite Database Provider
 * Manages database connection, migrations, and lifecycle
 */

import { open, QuickSQLiteConnection } from 'react-native-quick-sqlite';
import { DATABASE } from '@core/constants';

let db: QuickSQLiteConnection | null = null;

/**
 * Initialize the SQLite database connection and run migrations
 */
export const initializeDatabase = async (): Promise<QuickSQLiteConnection> => {
  if (db) return db;

  try {
    db = open({ name: DATABASE.NAME });

    // Enable WAL mode for better concurrent read/write performance
    db.execute('PRAGMA journal_mode = WAL;');
    db.execute('PRAGMA foreign_keys = ON;');
    db.execute('PRAGMA cache_size = -8000;'); // 8MB cache
    db.execute('PRAGMA synchronous = NORMAL;');

    await runMigrations(db);
    // Probe the actual native library. Some Android builds omit FTS5.
    try {
      db.execute('CREATE VIRTUAL TABLE temp.fts_probe USING fts5(t)');
    } catch {
      return db;
    }
    db.execute('DROP TABLE temp.fts_probe');
    if (!db.execute("SELECT name FROM sqlite_master WHERE name='ocr_fts'").rows?.length) {
      withTransaction((conn) => {
        conn.execute(
          "CREATE VIRTUAL TABLE ocr_fts USING fts5(screenshot_id UNINDEXED, extracted_text,content='ocr_results',content_rowid='rowid')",
        );
        const add =
          'INSERT INTO ocr_fts(rowid,screenshot_id,extracted_text) VALUES(new.rowid,new.screenshot_id,new.extracted_text);';
        const remove =
          "INSERT INTO ocr_fts(ocr_fts,rowid,screenshot_id,extracted_text) VALUES('delete',old.rowid,old.screenshot_id,old.extracted_text);";
        for (const [event, body] of Object.entries({
          insert: add,
          delete: remove,
          update: remove + add,
        })) {
          conn.execute(
            `CREATE TRIGGER ocr_fts_${event} AFTER ${event} ON ocr_results BEGIN ${body} END`,
          );
        }
        conn.execute("INSERT INTO ocr_fts(ocr_fts) VALUES('rebuild')");
      });
    }

    return db;
  } catch (error) {
    closeDatabase();
    throw error;
  }
};

/**
 * Get the active database connection
 */
export const getDatabase = (): QuickSQLiteConnection => {
  if (!db) {
    throw new Error(
      '[DatabaseProvider] Database not initialized. Call initializeDatabase() first.',
    );
  }
  return db;
};

/**
 * Close the database connection
 */
export const closeDatabase = (): void => {
  if (db) {
    db.close();
    db = null;
  }
};

/**
 * Execute a transaction with automatic rollback on failure
 */
export const withTransaction = <T>(callback: (database: QuickSQLiteConnection) => T): T => {
  const database = getDatabase();

  try {
    database.execute('BEGIN TRANSACTION;');
    const result = callback(database);
    database.execute('COMMIT;');
    return result;
  } catch (error) {
    database.execute('ROLLBACK;');
    throw error;
  }
};

/**
 * Run database migrations
 */
const runMigrations = async (database: QuickSQLiteConnection): Promise<void> => {
  // Create migration tracking table
  database.execute(`
    CREATE TABLE IF NOT EXISTS _migrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      version INTEGER NOT NULL UNIQUE,
      applied_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
    );
  `);

  const result = database.execute('SELECT MAX(version) as version FROM _migrations;');
  const currentVersion = result.rows?.item(0)?.version ?? 0;

  const migrations = getMigrations();
  if (currentVersion > DATABASE.VERSION) throw new Error('Newer database version');

  for (const migration of migrations) {
    if (migration.version > currentVersion) {
      try {
        database.execute('BEGIN TRANSACTION;');
        for (const statement of migration.statements) {
          database.execute(statement);
        }
        database.execute('INSERT INTO _migrations (version) VALUES (?);', [migration.version]);
        database.execute('COMMIT;');
      } catch (error) {
        database.execute('ROLLBACK;');
        console.error(`[DatabaseProvider] Migration v${migration.version} failed:`, error);
        throw error;
      }
    }
  }
};

interface Migration {
  version: number;
  statements: string[];
}

/**
 * Define all database migrations
 */
const getMigrations = (): Migration[] => [
  {
    version: 1,
    statements: [
      // Categories table
      `CREATE TABLE IF NOT EXISTS categories (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        slug TEXT NOT NULL UNIQUE,
        icon TEXT NOT NULL,
        color TEXT NOT NULL,
        is_system INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
      );`,

      // Screenshots table
      `CREATE TABLE IF NOT EXISTS screenshots (
        id TEXT PRIMARY KEY,
        uri TEXT NOT NULL,
        filename TEXT NOT NULL,
        width INTEGER NOT NULL DEFAULT 0,
        height INTEGER NOT NULL DEFAULT 0,
        size_bytes INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL,
        modified_at INTEGER NOT NULL,
        hash TEXT,
        category_id TEXT,
        is_favorite INTEGER NOT NULL DEFAULT 0,
        is_archived INTEGER NOT NULL DEFAULT 0,
        is_duplicate INTEGER NOT NULL DEFAULT 0,
        duplicate_group_id TEXT,
        thumbnail_uri TEXT,
        FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
        FOREIGN KEY (duplicate_group_id) REFERENCES duplicate_groups(id) ON DELETE SET NULL
      );`,

      // OCR results table
      `CREATE TABLE IF NOT EXISTS ocr_results (
        id TEXT PRIMARY KEY,
        screenshot_id TEXT NOT NULL UNIQUE,
        extracted_text TEXT NOT NULL,
        processed_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
        confidence REAL NOT NULL DEFAULT 0,
        language TEXT,
        blocks_json TEXT,
        FOREIGN KEY (screenshot_id) REFERENCES screenshots(id) ON DELETE CASCADE
      );`,

      // Collections table
      `CREATE TABLE IF NOT EXISTS collections (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        type TEXT NOT NULL DEFAULT 'user',
        icon TEXT,
        cover_image_uri TEXT,
        created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
        updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
      );`,

      // Collection items join table
      `CREATE TABLE IF NOT EXISTS collection_items (
        id TEXT PRIMARY KEY,
        collection_id TEXT NOT NULL,
        screenshot_id TEXT NOT NULL,
        added_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
        FOREIGN KEY (collection_id) REFERENCES collections(id) ON DELETE CASCADE,
        FOREIGN KEY (screenshot_id) REFERENCES screenshots(id) ON DELETE CASCADE,
        UNIQUE(collection_id, screenshot_id)
      );`,

      // Duplicate groups table
      `CREATE TABLE IF NOT EXISTS duplicate_groups (
        id TEXT PRIMARY KEY,
        representative_id TEXT,
        similarity_score REAL NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
      );`,

      // Image hashes table
      `CREATE TABLE IF NOT EXISTS image_hashes (
        screenshot_id TEXT PRIMARY KEY,
        average_hash TEXT NOT NULL,
        difference_hash TEXT NOT NULL,
        hash_size INTEGER NOT NULL DEFAULT 16,
        FOREIGN KEY (screenshot_id) REFERENCES screenshots(id) ON DELETE CASCADE
      );`,

      // Tags table
      `CREATE TABLE IF NOT EXISTS tags (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL UNIQUE,
        color TEXT
      );`,

      // Screenshot-tag join table
      `CREATE TABLE IF NOT EXISTS screenshot_tags (
        screenshot_id TEXT NOT NULL,
        tag_id TEXT NOT NULL,
        PRIMARY KEY (screenshot_id, tag_id),
        FOREIGN KEY (screenshot_id) REFERENCES screenshots(id) ON DELETE CASCADE,
        FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
      );`,

      // Indexes for performance
      `CREATE INDEX IF NOT EXISTS idx_screenshots_category ON screenshots(category_id);`,
      `CREATE INDEX IF NOT EXISTS idx_screenshots_created ON screenshots(created_at DESC);`,
      `CREATE INDEX IF NOT EXISTS idx_screenshots_hash ON screenshots(hash);`,
      `CREATE INDEX IF NOT EXISTS idx_screenshots_favorite ON screenshots(is_favorite) WHERE is_favorite = 1;`,
      `CREATE INDEX IF NOT EXISTS idx_screenshots_archived ON screenshots(is_archived) WHERE is_archived = 1;`,
      `CREATE INDEX IF NOT EXISTS idx_screenshots_duplicate ON screenshots(is_duplicate) WHERE is_duplicate = 1;`,
      `CREATE INDEX IF NOT EXISTS idx_ocr_screenshot ON ocr_results(screenshot_id);`,
      `CREATE INDEX IF NOT EXISTS idx_collection_items_collection ON collection_items(collection_id);`,
      `CREATE INDEX IF NOT EXISTS idx_collection_items_screenshot ON collection_items(screenshot_id);`,
      `CREATE INDEX IF NOT EXISTS idx_image_hashes_avg ON image_hashes(average_hash);`,
      `CREATE INDEX IF NOT EXISTS idx_image_hashes_diff ON image_hashes(difference_hash);`,

      // Seed default categories
      `INSERT OR IGNORE INTO categories (id, name, slug, icon, color, is_system) VALUES
        ('cat_notes', 'Notes', 'notes', 'document-text', '#6366F1', 1),
        ('cat_receipts', 'Receipts', 'receipts', 'receipt', '#10B981', 1),
        ('cat_study', 'Study Material', 'study_material', 'school', '#8B5CF6', 1),
        ('cat_shopping', 'Shopping', 'shopping', 'cart', '#F59E0B', 1),
        ('cat_otp', 'OTP Screenshots', 'otp', 'key', '#EF4444', 1),
        ('cat_tickets', 'Tickets', 'tickets', 'ticket', '#06B6D4', 1),
        ('cat_memes', 'Memes', 'memes', 'happy', '#F97316', 1),
        ('cat_docs', 'Documents', 'documents', 'folder', '#3B82F6', 1),
        ('cat_code', 'Code Snippets', 'code_snippets', 'code-slash', '#14B8A6', 1),
        ('cat_social', 'Social Media', 'social_media', 'share-social', '#EC4899', 1),
        ('cat_uncat', 'Uncategorized', 'uncategorized', 'help-circle', '#6B7280', 1);`,

      // Seed default collections
      `INSERT OR IGNORE INTO collections (id, name, type, icon) VALUES
        ('col_favorites', 'Favorites', 'favorites', 'heart'),
        ('col_archived', 'Archived', 'archived', 'archive');`,
    ],
  },
  {
    version: 2,
    statements: [
      'ALTER TABLE screenshots ADD COLUMN available INTEGER NOT NULL DEFAULT 1',
      'CREATE VIEW library AS SELECT * FROM screenshots WHERE available=1',
      'CREATE INDEX IF NOT EXISTS screenshot_uri ON screenshots(uri)',
      'CREATE INDEX IF NOT EXISTS screenshot_group ON screenshots(duplicate_group_id)',
      'ALTER TABLE screenshots ADD COLUMN manual_category INTEGER DEFAULT 0',
      'UPDATE screenshots SET manual_category=1 WHERE category_id IS NOT NULL',
      'ALTER TABLE screenshots ADD COLUMN attempts INTEGER DEFAULT 0',
      'ALTER TABLE screenshots ADD COLUMN manual_text INTEGER DEFAULT 0',
      'CREATE TABLE cleanup_history(removed_at INTEGER, bytes INTEGER)',
      'CREATE TABLE scan_state(id INTEGER PRIMARY KEY, cursor TEXT, watermark INTEGER)',
      'CREATE TABLE classification_rules(term TEXT PRIMARY KEY, category_id TEXT REFERENCES categories(id) ON DELETE CASCADE)',
    ],
  },
  {
    version: 3,
    statements: [
      'ALTER TABLE image_hashes ADD COLUMN luminance TEXT',
      'UPDATE screenshots SET is_duplicate=0,duplicate_group_id=NULL WHERE is_duplicate=1',
      'DELETE FROM duplicate_groups',
      'CREATE INDEX IF NOT EXISTS ocr_work ON screenshots(available,manual_text,attempts,created_at)',
    ],
  },
];
