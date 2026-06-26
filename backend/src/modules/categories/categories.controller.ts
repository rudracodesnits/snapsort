import { Request, Response, NextFunction } from 'express';
import { CategoriesService } from './categories.service';

const service = new CategoriesService();

export class CategoriesController {
  async getAll(req: Request, res: Response, next: NextFunction) {
    try {
      const categories = await service.getAll();
      res.json({ success: true, data: categories });
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const category = await service.getById(req.params.id);
      if (!category) {
        return res.status(404).json({ success: false, error: 'Category not found' });
      }
      res.json({ success: true, data: category });
    } catch (error) {
      next(error);
    }
  }
}
