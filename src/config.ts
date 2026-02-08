/**
 * App config from environment.
 * DB: DATABASE_URL or individual PG* vars; default dbname code_medic.
 */
function getDatabaseUrl(): string {
  if (process.env.DATABASE_URL) {
    return process.env.DATABASE_URL;
  }
  const host = process.env.PGHOST ?? "localhost";
  const port = process.env.PGPORT ?? "5432";
  const user = process.env.PGUSER ?? process.env.USER ?? "postgres";
  const password = process.env.PGPASSWORD ?? "";
  const dbname = process.env.PGDATABASE ?? "code_medic";
  const encoded = encodeURIComponent(password);
  return `postgresql://${user}:${encoded}@${host}:${port}/${dbname}`;
}

export const config = {
  databaseUrl: getDatabaseUrl(),
} as const;
