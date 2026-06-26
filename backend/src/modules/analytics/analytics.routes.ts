import { Router } from 'express';
import { AnalyticsController } from './analytics.controller';

export const analyticsRouter = Router();
const controller = new AnalyticsController();

analyticsRouter.get('/stats', controller.getStats);
