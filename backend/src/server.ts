import app from './app';
import { config } from './config';
import { initializeDatabase } from './database';

const startServer = async () => {
  try {
    // Connect and initialize database
    await initializeDatabase();
    console.log('[Server] SQLite database connection established successfully.');

    // Start Express listener
    app.listen(Number(config.port), '127.0.0.1', () => {
      console.log(`[Server] SnapSort AI backend running in ${config.nodeEnv} mode on port ${config.port}`);
    });
  } catch (error) {
    console.error('[Server] Failed to start backend server:', error);
    process.exit(1);
  }
};

startServer();
