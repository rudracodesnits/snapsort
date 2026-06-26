import { Router } from 'express';
import { CategoriesController } from './categories.controller';

export const categoriesRouter = Router();
const controller = new CategoriesController();

categoriesRouter.get('/', controller.getAll);
categoriesRouter.get('/:id', controller.getById);
