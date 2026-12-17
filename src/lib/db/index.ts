import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';
import { getServerEnv } from '../env';

// Global cache to prevent connection exhaustion in Next.js hot reload
declare global {
  var _postgresClient: ReturnType<typeof postgres> | undefined;
}

function getDatabaseClient() {
  const env = getServerEnv();

  if (process.env.NODE_ENV === 'production') {
    const client = postgres(env.DATABASE_URL, { max: 10, idle_timeout: 20 });
    return drizzle(client, { schema });
  }

  if (!global._postgresClient) {
    global._postgresClient = postgres(env.DATABASE_URL, { max: 5, idle_timeout: 20, connect_timeout: 3 });
  }

  return drizzle(global._postgresClient, { schema });
}

export const db = getDatabaseClient();
export { schema };
