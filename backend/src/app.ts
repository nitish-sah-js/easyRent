import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config';
import { initDatabase } from './config/initDb';
import { authRoutes, propertyRoutes, requestRoutes, recommendationRoutes, notificationRoutes, locationRoutes } from './routes';
import { isS3Configured } from './services/propertyService';

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/auth', authRoutes);
app.use('/properties', propertyRoutes);
app.use('/requests', requestRoutes);
app.use('/recommendations', recommendationRoutes);
app.use('/notifications', notificationRoutes);
app.use('/locations', locationRoutes);

app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
  });
});

app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

const startServer = async () => {
  try {
    await initDatabase();
    if (!isS3Configured()) {
      console.warn(
        '[startup] S3 is not configured (or still has placeholder values). Property images will be returned as empty URLs until AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY / S3_BUCKET / S3_REGION are set.'
      );
    }
    app.listen(config.port, () => {
      console.log(`Server running on port ${config.port}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

export default app;