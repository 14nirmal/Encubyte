import { app } from './app';
import { env } from './config/env';

app.listen(env.port, () => {
  console.log(`Event Ticket Booking API listening on http://localhost:${env.port}`);
});
