import 'dotenv/config';
import { Pool } from 'pg';

const dbType = process.env.DB_TYPE || 'pg';

interface DBModule {
  connectDB: () => Promise<void>;
  getPool: () => any;
  mongoose?: typeof import('mongoose');
}

let dbModule: DBModule;

if (dbType === 'mysql') {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  dbModule = require('./db-mysql');
} else if (dbType === 'mongodb') {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  dbModule = require('./db-mongo');
} else {
  let pgPool: Pool | null = null;

  const connectDB = async (): Promise<void> => {
    pgPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.NODE_ENV === 'production'
        ? { rejectUnauthorized: true }
        : { rejectUnauthorized: false },
    });

    await pgPool.query('SELECT 1');
    console.log('PostgreSQL connected ✅');
  };

  const getPool = () => pgPool;
  dbModule = { connectDB, getPool };
}

export const connectDB = dbModule.connectDB;
export const getPool = dbModule.getPool;
export const mongoose = dbModule.mongoose;
export default dbModule;
