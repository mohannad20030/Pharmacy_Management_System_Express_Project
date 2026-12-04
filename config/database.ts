import pg from 'pg';

const dbUrl = process.env.DATABASE_URL;

export const db = new pg.Pool({ connectionString: dbUrl }); // create the connection

