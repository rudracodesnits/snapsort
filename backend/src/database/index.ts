import { Database, open } from 'sqlite';
import sqlite3 from 'sqlite3';
import { config } from '../config';

let db: Database | null = null;

export const initializeDatabase = async (): Promise<Database> => {
  if (db) return db;

  try {
    db = await open({
      filename: config.databasePath,
      driver: sqlite3.Database,
    });

    // Run schema migrations and seeds
    await setupSchema(db);

    return db;
  } catch (error) {
    console.error('[Database] Failed to open SQLite database:', error);
    throw error;
  }
};

export const getDb = (): Database => {
  if (!db) {
    throw new Error('[Database] Database not initialized. Call initializeDatabase() first.');
  }
  return db;
};

const setupSchema = async (database: Database): Promise<void> => {
  // Categories Table
  await database.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      icon TEXT NOT NULL,
      color TEXT NOT NULL,
      is_system INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
    );
  `);

  // Screenshots Table
  await database.exec(`
    CREATE TABLE IF NOT EXISTS screenshots (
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
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
    );
  `);

  // OCR Results Table
  await database.exec(`
    CREATE TABLE IF NOT EXISTS ocr_results (
      id TEXT PRIMARY KEY,
      screenshot_id TEXT NOT NULL UNIQUE,
      extracted_text TEXT NOT NULL,
      processed_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
      confidence REAL NOT NULL DEFAULT 0,
      language TEXT,
      blocks_json TEXT,
      FOREIGN KEY (screenshot_id) REFERENCES screenshots(id) ON DELETE CASCADE
    );
  `);

  // Collections Table
  await database.exec(`
    CREATE TABLE IF NOT EXISTS collections (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'user',
      icon TEXT,
      cover_image_uri TEXT,
      created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
      updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
    );
  `);

  // Collection Items Table
  await database.exec(`
    CREATE TABLE IF NOT EXISTS collection_items (
      id TEXT PRIMARY KEY,
      collection_id TEXT NOT NULL,
      screenshot_id TEXT NOT NULL,
      added_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
      FOREIGN KEY (collection_id) REFERENCES collections(id) ON DELETE CASCADE,
      FOREIGN KEY (screenshot_id) REFERENCES screenshots(id) ON DELETE CASCADE,
      UNIQUE(collection_id, screenshot_id)
    );
  `);

  // Duplicate Groups Table
  await database.exec(`
    CREATE TABLE IF NOT EXISTS duplicate_groups (
      id TEXT PRIMARY KEY,
      representative_id TEXT,
      similarity_score REAL NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
    );
  `);

  // Seed default categories
  await database.exec(`
    INSERT OR IGNORE INTO categories (id, name, slug, icon, color, is_system) VALUES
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
      ('cat_uncat', 'Uncategorized', 'uncategorized', 'help-circle', '#6B7280', 1);
  `);

  // Seed default collections
  await database.exec(`
    INSERT OR IGNORE INTO collections (id, name, type, icon) VALUES
      ('col_favorites', 'Favorites', 'favorites', 'heart'),
      ('col_archived', 'Archived', 'archived', 'archive');
  `);
};
