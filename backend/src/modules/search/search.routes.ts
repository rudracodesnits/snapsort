import { Router } from 'express';
import { SearchController } from './search.controller';

export const searchRouter = Router();
const controller = new SearchController();

searchRouter.get('/', controller.search);
