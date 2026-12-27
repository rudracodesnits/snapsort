/**
 * SnapSort AI — Smart Collections Feature
 * Auto-generated and user-created collections with CRUD operations
 */

import { create } from 'zustand';
import { Collection, CollectionType, Screenshot, Result } from '@core/types';
import { success, failure } from '@core/utils';
import { collections, createFolder, run, membership, contents } from '@core/database/library';

// ─── Domain ─────────────────────────────────────────────────────────

export interface ICollectionRepository {
  getAllCollections(): Promise<Result<Collection[]>>;
  getCollectionById(id: string): Promise<Result<Collection | null>>;
  createCollection(name: string, type: CollectionType, icon?: string): Promise<Result<Collection>>;
  updateCollection(id: string, updates: Partial<Collection>): Promise<Result<void>>;
  deleteCollection(id: string): Promise<Result<void>>;
  addToCollection(collectionId: string, screenshotIds: string[]): Promise<Result<number>>;
  removeFromCollection(collectionId: string, screenshotIds: string[]): Promise<Result<number>>;
  getCollectionScreenshots(
    collectionId: string,
    page: number,
    pageSize: number,
  ): Promise<Result<Screenshot[]>>;
}

// ─── Collection Repository ──────────────────────────────────────────

export class CollectionRepositoryImpl implements ICollectionRepository {
  constructor() {}

  async getAllCollections(): Promise<Result<Collection[]>> {
    try {
      return success(collections());
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to get collections'));
    }
  }

  async getCollectionById(id: string): Promise<Result<Collection | null>> {
    try {
      return success(collections().find((c) => c.id === id) ?? null);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to get collection'));
    }
  }

  async createCollection(
    name: string,
    _type: CollectionType,
    icon?: string,
  ): Promise<Result<Collection>> {
    try {
      return success(createFolder(name, icon));
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to create collection'));
    }
  }

  async updateCollection(id: string, updates: Partial<Collection>): Promise<Result<void>> {
    try {
      return success(
        void run(
          "UPDATE collections SET name=coalesce(?,name),icon=coalesce(?,icon),cover_image_uri=coalesce(?,cover_image_uri),updated_at=? WHERE id=? AND type='user'",
          [
            updates.name ?? null,
            updates.icon ?? null,
            updates.coverImageUri ?? null,
            Date.now(),
            id,
          ],
        ),
      );
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to update'));
    }
  }

  async deleteCollection(id: string): Promise<Result<void>> {
    try {
      return success(void run("DELETE FROM collections WHERE id=? AND type='user'", [id]));
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to delete'));
    }
  }

  async addToCollection(collectionId: string, screenshotIds: string[]): Promise<Result<number>> {
    try {
      return success(membership(collectionId, screenshotIds, true));
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to add'));
    }
  }

  async removeFromCollection(
    collectionId: string,
    screenshotIds: string[],
  ): Promise<Result<number>> {
    try {
      return success(membership(collectionId, screenshotIds, false));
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
      return success(contents(collectionId, page, pageSize));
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
        collectionScreenshots:
          page === 1 ? result.data : [...get().collectionScreenshots, ...result.data],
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
