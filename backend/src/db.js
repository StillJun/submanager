import pg from "pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error("DATABASE_URL is not set. Create a .env file (see .env.example).");
  process.exit(1);
}

// Cloud Postgres (Neon/Render/Supabase) requires SSL; a local one does not.
const useSSL = !/localhost|127\.0\.0\.1/.test(connectionString);

export const pool = new pg.Pool({
  connectionString,
  ssl: useSSL ? { rejectUnauthorized: false } : false,
});

export const q = async (text, params) => (await pool.query(text, params)).rows;

export async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id            BIGSERIAL PRIMARY KEY,
      email         TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS subscriptions (
      id           BIGSERIAL PRIMARY KEY,
      user_id      BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name         TEXT    NOT NULL,
      category     TEXT    NOT NULL DEFAULT 'Other',
      price        NUMERIC NOT NULL,
      cycle        TEXT    NOT NULL DEFAULT 'monthly',
      next_billing DATE    NOT NULL,
      color        TEXT    NOT NULL DEFAULT '#7c8b99',
      last_used    DATE,
      created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    CREATE INDEX IF NOT EXISTS idx_subs_user ON subscriptions(user_id);
  `);
  console.log("Database ready (tables checked/created)");
}
