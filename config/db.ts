import 'dotenv/config';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from '../db/schema';

// Exported so one-shot scripts (`scripts/inject-bonus.ts`) can release their connections and let
// the process exit. The Next.js runtime never needs to call it.
export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export const db = drizzle({ client: pool, schema });
