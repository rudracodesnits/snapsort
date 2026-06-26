import { Request, Response, NextFunction } from 'express';
import { CollectionsService } from './collections.service';

const service = new CollectionsService();

export class CollectionsController {
  async getAll(req: Request, res: Response, next: NextFunction) {
    try {
      const collections = await service.getAll();
      res.json({ success: true, data: collections });
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const collection = await service.getById(req.params.id);
      if (!collection) {
        return res.status(404).json({ success: false, error: 'Collection not found' });
      }
      res.json({ success: true, data: collection });
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const collection = await service.create(req.body);
      res.status(201).json({ success: true, data: collection });
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const collection = await service.update(req.params.id, req.body);
      if (!collection) {
        return res.status(404).json({ success: false, error: 'Collection not found' });
      }
      res.json({ success: true, data: collection });
    } catch (error) {
      next(error);
    }
  }

  async delete(req: Request, res: Response, next: NextFunction) {
    try {
      const success = await service.delete(req.params.id);
      if (!success) {
        return res.status(404).json({ success: false, error: 'Collection not found' });
      }
      res.json({ success: true });
    } catch (error) {
      next(error);
    }
  }

  async addItems(req: Request, res: Response, next: NextFunction) {
    try {
      const { screenshotIds } = req.body;
      if (!Array.isArray(screenshotIds)) {
        return res.status(400).json({ success: false, error: 'screenshotIds must be an array' });
      }
      const added = await service.addItems(req.params.id, screenshotIds);
      res.json({ success: true, data: { added } });
    } catch (error) {
      next(error);
    }
  }

  async removeItems(req: Request, res: Response, next: NextFunction) {
    try {
      const { screenshotIds } = req.body;
      if (!Array.isArray(screenshotIds)) {
        return res.status(400).json({ success: false, error: 'screenshotIds must be an array' });
      }
      const removed = await service.removeItems(req.params.id, screenshotIds);
      res.json({ success: true, data: { removed } });
    } catch (error) {
      next(error);
    }
  }

  async getScreenshots(req: Request, res: Response, next: NextFunction) {
    try {
      const screenshots = await service.getScreenshots(req.params.id);
      res.json({ success: true, data: screenshots });
    } catch (error) {
      next(error);
    }
  }
}
