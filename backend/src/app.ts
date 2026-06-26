import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { loggerMiddleware } from './middleware/logger';
import { errorHandler } from './middleware/error';

// Import routers
import { screenshotsRouter } from './modules/screenshots/screenshots.routes';
import { categoriesRouter } from './modules/categories/categories.routes';
import { collectionsRouter } from './modules/collections/collections.routes';
import { searchRouter } from './modules/search/search.routes';
import { analyticsRouter } from './modules/analytics/analytics.routes';

const app = express();

// Security and utility middleware
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(loggerMiddleware);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date() });
});

// API Routes
app.use('/api/screenshots', screenshotsRouter);
app.use('/api/categories', categoriesRouter);
app.use('/api/collections', collectionsRouter);
app.use('/api/search', searchRouter);
app.use('/api/analytics', analyticsRouter);

// Global Error Handler
app.use(errorHandler);

export default app;
