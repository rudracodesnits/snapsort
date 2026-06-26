/**
 * SnapSort AI — Smart Collections Feature
 * Auto-generated and user-created collections with CRUD operations
 */

import { create } from 'zustand';
import { getDatabase, withTransaction } from '@core/database';
import { Collection, CollectionType, Screenshot, Result } from '@core/types';
import { generateId, success, failure } from '@core/utils';

// ─── Domain ─────────────────────────────────────────────────────────

export interface ICollectionRepository {
  getAllCollections(): Promise<Result<Collection[]>>;
  getCollectionById(id: string): Promise<Result<Collection | null>>;
  createCollection(name: string, type: CollectionType, icon?: string): Promise<Result<Collection>>;
  updateCollection(id: string, updates: Partial<Collection>): Promise<Result<void>>;
  deleteCollection(id: string): Promise<Result<void>>;
  addToCollection(collectionId: string, screenshotIds: string[]): Promise<Result<number>>;
  removeFromCollection(collectionId: string, screenshotIds: string[]): Promise<Result<number>>;
  getCollectionScreenshots(collectionId: string, page: number, pageSize: number): Promise<Result<Screenshot[]>>;
}

// ─── Collection DAO ─────────────────────────────────────────────────

export class CollectionDAO {
  async getAll(): Promise<Collection[]> {
    const db = getDatabase();
    const result = db.execute(`
      SELECT c.*, COUNT(ci.id) as screenshot_count
      FROM collections c
      LEFT JOIN collection_items ci ON c.id = ci.collection_id
      GROUP BY c.id
      ORDER BY
        CASE c.type
          WHEN 'favorites' THEN 0
          WHEN 'archived' THEN 1
          WHEN 'auto' THEN 2
          ELSE 3
        END,
        c.created_at DESC
    `);

    const collections: Collection[] = [];
    if (result.rows) {
      for (let i = 0; i < result.rows.length; i++) {
        const row = result.rows.item(i);
        collections.push({
          id: row.id,
          name: row.name,
          type: row.type as CollectionType,
          icon: row.icon,
          coverImageUri: row.cover_image_uri,
          screenshotCount: row.screenshot_count ?? 0,
          createdAt: row.created_at,
          updatedAt: row.updated_at,
        });
      }
    }
    return collections;
  }

  async getById(id: string): Promise<Collection | null> {
    const db = getDatabase();
    const result = db.execute(
      `SELECT c.*, COUNT(ci.id) as screenshot_count
       FROM collections c
       LEFT JOIN collection_items ci ON c.id = ci.collection_id
       WHERE c.id = ?
       GROUP BY c.id`,
      [id],
    );

    if (result.rows && result.rows.length > 0) {
      const row = result.rows.item(0);
      return {
        id: row.id,
        name: row.name,
        type: row.type as CollectionType,
        icon: row.icon,
        coverImageUri: row.cover_image_uri,
        screenshotCount: row.screenshot_count ?? 0,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      };
    }
    return null;
  }

  async create(
    name: string,
    type: CollectionType,
    icon?: string,
  ): Promise<Collection> {
    const db = getDatabase();
    const id = generateId();
    const now = Date.now();

    db.execute(
      `INSERT INTO collections (id, name, type, icon, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, name, type, icon ?? null, now, now],
    );

    return {
      id,
      name,
      type,
      icon: icon ?? null,
      coverImageUri: null,
      screenshotCount: 0,
      createdAt: now,
      updatedAt: now,
    };
  }

  async update(id: string, updates: Partial<Collection>): Promise<void> {
    const db = getDatabase();
    const setClauses: string[] = [];
    const params: unknown[] = [];

    if (updates.name !== undefined) {
      setClauses.push('name = ?');
      params.push(updates.name);
    }
    if (updates.icon !== undefined) {
      setClauses.push('icon = ?');
      params.push(updates.icon);
    }
    if (updates.coverImageUri !== undefined) {
      setClauses.push('cover_image_uri = ?');
      params.push(updates.coverImageUri);
    }

    setClauses.push('updated_at = ?');
    params.push(Date.now());
    params.push(id);

    db.execute(
      `UPDATE collections SET ${setClauses.join(', ')} WHERE id = ?`,
      params,
    );
  }

  async delete(id: string): Promise<void> {
    const db = getDatabase();
    db.execute('DELETE FROM collection_items WHERE collection_id = ?', [id]);
    db.execute('DELETE FROM collections WHERE id = ?', [id]);
  }

  async addItems(collectionId: string, screenshotIds: string[]): Promise<number> {
    return withTransaction(async (db) => {
      let added = 0;
      for (const screenshotId of screenshotIds) {
        try {
          db.execute(
            `INSERT OR IGNORE INTO collection_items (id, collection_id, screenshot_id, added_at)
             VALUES (?, ?, ?, ?)`,
            [generateId(), collectionId, screenshotId, Date.now()],
          );
          added++;
        } catch {
          // Ignore duplicates
        }
      }

      // Update cover image if needed
      db.execute(
        `UPDATE collections SET
           cover_image_uri = (
             SELECT s.uri FROM collection_items ci
             JOIN screenshots s ON ci.screenshot_id = s.id
             WHERE ci.collection_id = ?
             ORDER BY ci.added_at DESC
             LIMIT 1
           ),
           updated_at = ?
         WHERE id = ?`,
        [collectionId, Date.now(), collectionId],
      );

      return added;
    });
  }

  async removeItems(collectionId: string, screenshotIds: string[]): Promise<number> {
    const db = getDatabase();
    const placeholders = screenshotIds.map(() => '?').join(',');
    const result = db.execute(
      `DELETE FROM collection_items
       WHERE collection_id = ? AND screenshot_id IN (${placeholders})`,
      [collectionId, ...screenshotIds],
    );
    return result.rowsAffected ?? 0;
  }

  async getScreenshots(
    collectionId: string,
    page: number,
    pageSize: number,
  ): Promise<Screenshot[]> {
    const db = getDatabase();
    const offset = (page - 1) * pageSize;

    const result = db.execute(
      `SELECT s.*, o.extracted_text as ocr_text
       FROM collection_items ci
       JOIN screenshots s ON ci.screenshot_id = s.id
       LEFT JOIN ocr_results o ON s.id = o.screenshot_id
       WHERE ci.collection_id = ?
       ORDER BY ci.added_at DESC
       LIMIT ? OFFSET ?`,
      [collectionId, pageSize, offset],
    );

    const screenshots: Screenshot[] = [];
    if (result.rows) {
      for (let i = 0; i < result.rows.length; i++) {
        const row = result.rows.item(i);
        screenshots.push({
          id: row.id,
          uri: row.uri,
          filename: row.filename,
          width: row.width,
          height: row.height,
          sizeBytes: row.size_bytes,
          createdAt: row.created_at,
          modifiedAt: row.modified_at,
          hash: row.hash,
          categoryId: row.category_id,
          isFavorite: Boolean(row.is_favorite),
          isArchived: Boolean(row.is_archived),
          isDuplicate: Boolean(row.is_duplicate),
          duplicateGroupId: row.duplicate_group_id,
          ocrText: row.ocr_text,
          thumbnailUri: row.thumbnail_uri,
        });
      }
    }
    return screenshots;
  }
}

// ─── Collection Repository ──────────────────────────────────────────

export class CollectionRepositoryImpl implements ICollectionRepository {
  private dao: CollectionDAO;

  constructor() {
    this.dao = new CollectionDAO();
  }

  async getAllCollections(): Promise<Result<Collection[]>> {
    try {
      const collections = await this.dao.getAll();
      return success(collections);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to get collections'));
    }
  }

  async getCollectionById(id: string): Promise<Result<Collection | null>> {
    try {
      const collection = await this.dao.getById(id);
      return success(collection);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to get collection'));
    }
  }

  async createCollection(
    name: string,
    type: CollectionType,
    icon?: string,
  ): Promise<Result<Collection>> {
    try {
      const collection = await this.dao.create(name, type, icon);
      return success(collection);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to create collection'));
    }
  }

  async updateCollection(id: string, updates: Partial<Collection>): Promise<Result<void>> {
    try {
      await this.dao.update(id, updates);
      return success(undefined);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to update'));
    }
  }

  async deleteCollection(id: string): Promise<Result<void>> {
    try {
      await this.dao.delete(id);
      return success(undefined);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to delete'));
    }
  }

  async addToCollection(
    collectionId: string,
    screenshotIds: string[],
  ): Promise<Result<number>> {
    try {
      const count = await this.dao.addItems(collectionId, screenshotIds);
      return success(count);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to add'));
    }
  }

  async removeFromCollection(
    collectionId: string,
    screenshotIds: string[],
  ): Promise<Result<number>> {
    try {
      const count = await this.dao.removeItems(collectionId, screenshotIds);
      return success(count);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to remove'));
    }
  }

  async getCollectionScreenshots(
    collectionId: string,
    page: number,
    pageSize: number,
  ): Promise<Result<Screenshot[]>> {
    try {
      const screenshots = await this.dao.getScreenshots(collectionId, page, pageSize);
      return success(screenshots);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to get screenshots'));
    }
  }
}

// ─── Collection Store ───────────────────────────────────────────────

interface CollectionState {
  collections: Collection[];
  selectedCollection: Collection | null;
  collectionScreenshots: Screenshot[];
  isLoading: boolean;

  loadCollections: () => Promise<void>;
  selectCollection: (collection: Collection | null) => void;
  loadCollectionScreenshots: (collectionId: string, page?: number) => Promise<void>;
  createCollection: (name: string, icon?: string) => Promise<void>;
  deleteCollection: (id: string) => Promise<void>;
  addToCollection: (collectionId: string, screenshotIds: string[]) => Promise<void>;
  removeFromCollection: (collectionId: string, screenshotIds: string[]) => Promise<void>;
}

const collectionRepo = new CollectionRepositoryImpl();

export const useCollectionStore = create<CollectionState>((set, get) => ({
  collections: [],
  selectedCollection: null,
  collectionScreenshots: [],
  isLoading: false,

  loadCollections: async () => {
    set({ isLoading: true });
    const result = await collectionRepo.getAllCollections();
    if (result.success) {
      set({ collections: result.data });
    }
    set({ isLoading: false });
  },

  selectCollection: (collection) => set({ selectedCollection: collection }),

  loadCollectionScreenshots: async (collectionId, page = 1) => {
    set({ isLoading: true });
    const result = await collectionRepo.getCollectionScreenshots(collectionId, page, 30);
    if (result.success) {
      set({
        collectionScreenshots: page === 1
          ? result.data
          : [...get().collectionScreenshots, ...result.data],
      });
    }
    set({ isLoading: false });
  },

  createCollection: async (name, icon) => {
    const result = await collectionRepo.createCollection(name, 'user', icon);
    if (result.success) {
      set({ collections: [...get().collections, result.data] });
    }
  },

  deleteCollection: async (id) => {
    const result = await collectionRepo.deleteCollection(id);
    if (result.success) {
      set({
        collections: get().collections.filter((c) => c.id !== id),
      });
    }
  },

  addToCollection: async (collectionId, screenshotIds) => {
    await collectionRepo.addToCollection(collectionId, screenshotIds);
    await get().loadCollections();
  },

  removeFromCollection: async (collectionId, screenshotIds) => {
    await collectionRepo.removeFromCollection(collectionId, screenshotIds);
    await get().loadCollections();
  },
}));

// Export Presentation Components
export { CollectionsScreen } from './presentation/CollectionsScreen';
export { CollectionDetailScreen } from './presentation/CollectionDetailScreen';

