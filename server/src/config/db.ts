
import { Pool, types } from "pg";
import dotenv from "dotenv";

dotenv.config();

// Supabase PostgreSQL stores NOW() in UTC; parse `timestamp without time zone` (OID 1114) as UTC
// so node-postgres does not shift timestamps by the local machine timezone.
types.setTypeParser(1114, (value: string) => {
  if (!value) return value;
  const iso = value.includes("T") ? value : value.replace(" ", "T");
  return new Date(
    iso.endsWith("Z") || /[+-]\d{2}(:?\d{2})?$/.test(iso) ? iso : `${iso}Z`
  );
});

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false,
  },
});

pool.on("connect", () => {
  console.log("Supabase PostgreSQL connected successfully!");
});

pool.on("error", (error) => {
  console.error("Unexpected PostgreSQL error:", error);
});

export default pool;
