import bcrypt from 'bcryptjs';
import { prisma } from './prisma';

async function seed() {
  const adminPassword = await bcrypt.hash('Admin123!', 10);
  const userPassword = await bcrypt.hash('User123!', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@ticketcraft.dev' },
    update: {},
    create: {
      name: 'Platform Admin',
      email: 'admin@ticketcraft.dev',
      passwordHash: adminPassword,
      role: 'ADMIN',
    },
  });

  const user = await prisma.user.upsert({
    where: { email: 'craftsperson@ticketcraft.dev' },
    update: {},
    create: {
      name: 'Alex Craft',
      email: 'craftsperson@ticketcraft.dev',
      passwordHash: userPassword,
      role: 'USER',
    },
  });

  const now = Date.now();
  const days = (d: number) => new Date(now + d * 24 * 60 * 60 * 1000);

  const sampleEvents = [
    {
      eventCode: 'CONF-XP-2027',
      name: 'Extreme Programming & Craftsmanship Summit',
      venue: 'Pune International Convention Centre',
      category: 'conference',
      dateTime: days(14),
      ticketPrice: 1499,
      seatsAvailable: 120,
    },
    {
      eventCode: 'CONC-INDIE-01',
      name: 'Midnight Echoes: Indie Symphony Live',
      venue: 'Royal Opera House, Mumbai',
      category: 'concert',
      dateTime: days(7),
      ticketPrice: 899,
      seatsAvailable: 45,
    },
    {
      eventCode: 'SPRT-FINALS-27',
      name: 'National Badminton Championship Finals',
      venue: 'Sardar Patel Indoor Arena, Ahmedabad',
      category: 'sports',
      dateTime: days(21),
      ticketPrice: 650,
      seatsAvailable: 200,
    },
    {
      eventCode: 'THTR-HAMLET-04',
      name: 'Modern Theatre: The Clockwork Stage',
      venue: 'Prithvi Playhouse, Mumbai',
      category: 'theatre',
      dateTime: days(5),
      ticketPrice: 550,
      seatsAvailable: 0,
    },
    {
      eventCode: 'CONF-AI-TDD',
      name: 'AI-Augmented Engineering Workshop',
      venue: 'Bengaluru Tech Hub Auditorium',
      category: 'conference',
      dateTime: days(30),
      ticketPrice: 2200,
      seatsAvailable: 80,
    },
  ];

  for (const event of sampleEvents) {
    await prisma.event.upsert({
      where: { eventCode: event.eventCode },
      update: {},
      create: event,
    });
  }

  console.log(`Seeded admin (${admin.email}), user (${user.email}), and ${sampleEvents.length} events.`);
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
