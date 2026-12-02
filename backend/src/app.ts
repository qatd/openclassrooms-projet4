// First import: loads backend/.env before any other module reads process.env
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import routes from './routes';
import { errorMiddleware } from './middleware/error.middleware';

// Configures the app only: the server is started in server.ts
const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use(routes);

// Health check
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok', message: 'Yoga Studio API is running' });
});

// Error handling: registered last so it receives errors from every route above
app.use(errorMiddleware);

export default app;
