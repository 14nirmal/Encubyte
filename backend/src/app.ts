import cors from 'cors';
import express from 'express';
import { env } from './config/env';
import { openApiSpec, renderSwaggerHtml } from './docs/openapi';
import { errorHandler } from './middleware/errorHandler';
import { authRouter } from './routes/auth.routes';
import { bookingRouter } from './routes/booking.routes';
import { eventRouter } from './routes/event.routes';

const app = express();

app.use(cors({ origin: env.corsOrigin }));
app.use(express.json());

app.get('/', (_req, res) => {
  res.status(200).json({
    name: 'TicketCraft — Event Ticket Booking System API',
    status: 'ok',
    health: '/api/health',
    apiDocs: '/api/docs',
    docs: 'Open the React frontend at http://localhost:5173',
  });
});

app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.get('/api/docs.json', (_req, res) => {
  res.status(200).json(openApiSpec);
});

app.get('/api/docs', (_req, res) => {
  res.status(200).type('text/html').send(renderSwaggerHtml());
});

app.use('/api/auth', authRouter);
app.use('/api/events', eventRouter);
app.use('/api/bookings', bookingRouter);

app.use(errorHandler);

export { app };
