import pg from 'pg';

const dbUrl = process.env.DATABASE_URL;

// DATABASE_URL is the address from your .env: 
// postgres://demo:demo@localhost:5433/auth_demo. Read it as postgres://USER:PASSWORD@HOST:PORT/DATABASE

export const db = new pg.Pool({ connectionString: dbUrl }); // create the connection

