import { Router } from 'express';
import { CollectionsController } from './collections.controller';

export const collectionsRouter = Router();
const controller = new CollectionsController();

collectionsRouter.get('/', controller.getAll);
collectionsRouter.get('/:id', controller.getById);
collectionsRouter.post('/', controller.create);
collectionsRouter.put('/:id', controller.update);
collectionsRouter.delete('/:id', controller.delete);
collectionsRouter.post('/:id/items', controller.addItems);
collectionsRouter.delete('/:id/items', controller.removeItems);
collectionsRouter.get('/:id/screenshots', controller.getScreenshots);
