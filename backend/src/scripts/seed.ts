#!/usr/bin/env ts-node
/**
 * Seed Script
 * Populates the database with sample events across all categories for testing.
 *
 * Usage:
 *   npm run seed          - Insert seed data
 *   npm run seed:clear    - Remove all seeded events (keeps users/bookings intact)
 */

import * as dotenv from 'dotenv';
dotenv.config();

import { getPool, end } from '../config/database';

// ---------------------------------------------------------------------------
// Seed data — events dated well in the future so booking is always allowed
// ---------------------------------------------------------------------------

const events = [
  // ── Concerts ──────────────────────────────────────────────────────────────
  {
    event_code: 'SEED-CON-001',
    name: 'Coldplay: Music of the Spheres World Tour',
    venue: 'Narendra Modi Stadium, Ahmedabad',
    category: 'concert',
    date_time: '2027-03-15 19:00:00+05:30',
    ticket_price: 3500,
    seats_available: 200,
  },
  {
    event_code: 'SEED-CON-002',
    name: 'AR Rahman Live in Concert',
    venue: 'DY Patil Stadium, Mumbai',
    category: 'concert',
    date_time: '2027-04-20 18:30:00+05:30',
    ticket_price: 1500,
    seats_available: 150,
  },
  {
    event_code: 'SEED-CON-003',
    name: 'Arijit Singh Unplugged',
    venue: 'Jawaharlal Nehru Stadium, Delhi',
    category: 'concert',
    date_time: '2027-05-10 20:00:00+05:30',
    ticket_price: 2000,
    seats_available: 100,
  },

  // ── Conferences ───────────────────────────────────────────────────────────
  {
    event_code: 'SEED-CFR-001',
    name: 'React India 2027',
    venue: 'Bangalore International Exhibition Centre',
    category: 'conference',
    date_time: '2027-02-18 09:00:00+05:30',
    ticket_price: 999,
    seats_available: 300,
  },
  {
    event_code: 'SEED-CFR-002',
    name: 'AWS re:Invent India',
    venue: 'Hyderabad International Convention Centre',
    category: 'conference',
    date_time: '2027-03-05 09:30:00+05:30',
    ticket_price: 1200,
    seats_available: 250,
  },
  {
    event_code: 'SEED-CFR-003',
    name: 'Product Summit 2027',
    venue: 'The Leela, Gurgaon',
    category: 'conference',
    date_time: '2027-04-08 10:00:00+05:30',
    ticket_price: 500,
    seats_available: 120,
  },

  // ── Sports ────────────────────────────────────────────────────────────────
  {
    event_code: 'SEED-SPT-001',
    name: 'IPL Final 2027',
    venue: 'Wankhede Stadium, Mumbai',
    category: 'sports',
    date_time: '2027-05-25 19:30:00+05:30',
    ticket_price: 2500,
    seats_available: 180,
  },
  {
    event_code: 'SEED-SPT-002',
    name: 'India vs Australia Test Match — Day 1',
    venue: 'M. Chinnaswamy Stadium, Bangalore',
    category: 'sports',
    date_time: '2027-02-10 09:30:00+05:30',
    ticket_price: 800,
    seats_available: 400,
  },
  {
    event_code: 'SEED-SPT-003',
    name: 'Pro Kabaddi League Finals',
    venue: 'Sardar Patel Indoor Stadium, Ahmedabad',
    category: 'sports',
    date_time: '2027-03-28 17:00:00+05:30',
    ticket_price: 400,
    seats_available: 220,
  },

  // ── Theatre ───────────────────────────────────────────────────────────────
  {
    event_code: 'SEED-THT-001',
    name: 'Hamlet — National School of Drama',
    venue: 'Kamani Auditorium, Delhi',
    category: 'theatre',
    date_time: '2027-02-22 18:00:00+05:30',
    ticket_price: 600,
    seats_available: 80,
  },
  {
    event_code: 'SEED-THT-002',
    name: 'The Lion King — Broadway India',
    venue: 'NCPA, Mumbai',
    category: 'theatre',
    date_time: '2027-03-12 19:30:00+05:30',
    ticket_price: 1800,
    seats_available: 90,
  },
  {
    event_code: 'SEED-THT-003',
    name: 'Comedy Night with Zakir Khan',
    venue: 'Siri Fort Auditorium, Delhi',
    category: 'theatre',
    date_time: '2027-04-15 20:00:00+05:30',
    ticket_price: 1200,
    seats_available: 110,
  },
];

// ---------------------------------------------------------------------------

async function seed(): Promise<void> {
  const client = await getPool().connect();
  let inserted = 0;
  let skipped = 0;

  try {
    console.log(`\nSeeding ${events.length} events...\n`);

    for (const ev of events) {
      const existing = await client.query(
        'SELECT id FROM events WHERE event_code = $1',
        [ev.event_code]
      );

      if (existing.rowCount && existing.rowCount > 0) {
        console.log(`  ⚠  Skipped (already exists): ${ev.event_code} — ${ev.name}`);
        skipped++;
        continue;
      }

      await client.query(
        `INSERT INTO events
           (event_code, name, venue, category, date_time, ticket_price, seats_available)
         VALUES ($1, $2, $3, $4::event_category, $5, $6, $7)`,
        [
          ev.event_code,
          ev.name,
          ev.venue,
          ev.category,
          ev.date_time,
          ev.ticket_price,
          ev.seats_available,
        ]
      );

      console.log(`  ✓  Inserted: ${ev.event_code} — ${ev.name}`);
      inserted++;
    }

    console.log(`\nDone. Inserted: ${inserted}  Skipped: ${skipped}\n`);
  } finally {
    client.release();
    await end();
  }
}

async function clear(): Promise<void> {
  const client = await getPool().connect();
  try {
    const codes = events.map((e) => e.event_code);
    const result = await client.query(
      `DELETE FROM events WHERE event_code = ANY($1::text[])`,
      [codes]
    );
    console.log(`\nRemoved ${result.rowCount} seeded event(s).\n`);
  } finally {
    client.release();
    await end();
  }
}

// ---------------------------------------------------------------------------

const command = process.argv[2];

if (command === 'clear') {
  clear().catch((err) => { console.error(err); process.exit(1); });
} else {
  seed().catch((err) => { console.error(err); process.exit(1); });
}
