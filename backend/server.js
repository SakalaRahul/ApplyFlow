import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import mongoose from 'mongoose';
import { pathToFileURL } from 'node:url';
import connectDB from './config/db.js';
import { validateJwtConfig } from './config/jwt.js';
import applicationRoutes from './routes/applicationRoutes.js';
import authRoutes from './routes/authRoutes.js';
import healthRoutes from './routes/healthRoutes.js';

export const createApp = () => {
  const app = express();

  app.use(express.json());
  app.use(cors({ origin: process.env.FRONTEND_URL }));

  app.use('/api/health', healthRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/applications', applicationRoutes);

  app.use((req, res) => {
    res.status(404).json({
      success: false,
      message: 'Route not found',
    });
  });

  app.use((error, req, res, next) => {
    if (res.headersSent) {
      return next(error);
    }

    const statusCode = error.statusCode || error.status || 500;
    const message = statusCode >= 500 ? 'Internal server error' : error.message;

    console.error(`Request error: ${error.name || 'Error'}`);
    res.status(statusCode).json({
      success: false,
      message,
    });
  });

  return app;
};

const listen = (app, port) =>
  new Promise((resolve, reject) => {
    const server = app.listen(port);

    server.once('error', reject);
    server.once('listening', () => {
      server.off('error', reject);
      console.log(`ApplyFlow server is listening on port ${port}.`);
      resolve(server);
    });
  });

const startServer = async () => {
  try {
    dotenv.config();
    validateJwtConfig();

    if (!process.env.FRONTEND_URL) {
      throw new Error('FRONTEND_URL is required.');
    }

    const app = createApp();
    await connectDB();
    await listen(app, process.env.PORT || 5000);
  } catch (error) {
    const message =
      error.message === 'FRONTEND_URL is required.'
        ? error.message
        : 'Backend startup failed. Check MongoDB Atlas connectivity and server configuration.';

    console.error(message, error.name);

    try {
      await mongoose.disconnect();
    } catch (disconnectError) {
      console.error(
        'MongoDB cleanup after startup failure failed.',
        disconnectError.name,
      );
    }

    process.exitCode = 1;
  }
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  startServer();
}
