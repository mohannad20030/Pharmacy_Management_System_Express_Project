import pg from 'pg';

const dbUrl = process.env.DATABASE_URL;

export const db = new pg.Pool({ connectionString: dbUrl }); // create the connection


// Return DATE columns (e.g. expiry_date, order_date) as plain 'YYYY-MM-DD' text,
// so they don't get shifted by a day when converted to a JavaScript date
pg.types.setTypeParser(1082, (value) => value);
