import { Router } from 'express';
import { ScreenshotsController } from './screenshots.controller';

export const screenshotsRouter = Router();
const controller = new ScreenshotsController();

screenshotsRouter.get('/', controller.getAll);
screenshotsRouter.get('/:id', controller.getById);
screenshotsRouter.post('/', controller.create);
screenshotsRouter.put('/:id', controller.update);
screenshotsRouter.delete('/:id', controller.delete);
screenshotsRouter.post('/:id/toggle-favorite', controller.toggleFavorite);
screenshotsRouter.post('/:id/toggle-archive', controller.toggleArchive);
