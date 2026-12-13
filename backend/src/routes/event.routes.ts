import { Router } from 'express';
import {
  createEvent,
  deleteEvent,
  listEvents,
  searchEvents,
  updateEvent,
} from '../controllers/event.controller';
import { authenticate, requireAdmin } from '../middleware/auth';

const eventRouter = Router();

eventRouter.use(authenticate);

eventRouter.get('/', listEvents);
eventRouter.get('/search', searchEvents);
eventRouter.post('/', requireAdmin, createEvent);
eventRouter.put('/:id', requireAdmin, updateEvent);
eventRouter.delete('/:id', requireAdmin, deleteEvent);

export { eventRouter };
