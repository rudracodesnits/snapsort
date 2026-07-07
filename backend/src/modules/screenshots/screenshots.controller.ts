import { Request, Response, NextFunction } from 'express';
import { ScreenshotsService } from './screenshots.service';

const service = new ScreenshotsService();

export class ScreenshotsController {
  async getAll(req: Request, res: Response, next: NextFunction) {
    try {
      const page = req.query.page ? parseInt(req.query.page as string, 10) : undefined;
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : undefined;
      const offset = (page !== undefined && limit !== undefined) ? (page - 1) * limit : undefined;

      const filters = {
        categoryId: req.query.categoryId as string,
        isFavorite: req.query.isFavorite === 'true' ? true : req.query.isFavorite === 'false' ? false : undefined,
        isArchived: req.query.isArchived === 'true' ? true : req.query.isArchived === 'false' ? false : undefined,
        isDuplicate: req.query.isDuplicate === 'true' ? true : req.query.isDuplicate === 'false' ? false : undefined,
        limit,
        offset,
      };
      const screenshots = await service.getAll(filters);
      const total = await service.getCount(filters);
      res.json({ success: true, data: screenshots, meta: { total } });
    } catch (error) {
      next(error);
    }
  }

  async exists(req: Request, res: Response, next: NextFunction) {
    try {
      const uri = req.query.uri as string;
      if (!uri) {
        return res.status(400).json({ success: false, error: 'URI is required' });
      }
      const exists = await service.existsByUri(uri);
      res.json({ success: true, data: { exists } });
    } catch (error) {
      next(error);
    }
  }

  async getCount(req: Request, res: Response, next: NextFunction) {
    try {
      const filters = {
        categoryId: req.query.categoryId as string,
        isFavorite: req.query.isFavorite === 'true' ? true : req.query.isFavorite === 'false' ? false : undefined,
        isArchived: req.query.isArchived === 'true' ? true : req.query.isArchived === 'false' ? false : undefined,
        isDuplicate: req.query.isDuplicate === 'true' ? true : req.query.isDuplicate === 'false' ? false : undefined,
      };
      const count = await service.getCount(filters);
      res.json({ success: true, data: { count } });
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const screenshot = await service.getById(req.params.id);
      if (!screenshot) {
        return res.status(404).json({ success: false, error: 'Screenshot not found' });
      }
      res.json({ success: true, data: screenshot });
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const screenshot = await service.create(req.body);
      res.status(201).json({ success: true, data: screenshot });
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const screenshot = await service.update(req.params.id, req.body);
      if (!screenshot) {
        return res.status(404).json({ success: false, error: 'Screenshot not found' });
      }
      res.json({ success: true, data: screenshot });
    } catch (error) {
      next(error);
    }
  }

  async delete(req: Request, res: Response, next: NextFunction) {
    try {
      const success = await service.delete(req.params.id);
      if (!success) {
        return res.status(404).json({ success: false, error: 'Screenshot not found' });
      }
      res.json({ success: true });
    } catch (error) {
      next(error);
    }
  }

  async toggleFavorite(req: Request, res: Response, next: NextFunction) {
    try {
      const isFavorite = await service.toggleFavorite(req.params.id);
      res.json({ success: true, data: { isFavorite } });
    } catch (error) {
      next(error);
    }
  }

  async toggleArchive(req: Request, res: Response, next: NextFunction) {
    try {
      const isArchived = await service.toggleArchive(req.params.id);
      res.json({ success: true, data: { isArchived } });
    } catch (error) {
      next(error);
    }
  }
}
