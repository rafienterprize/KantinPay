import { neon } from "@neondatabase/serverless";

let tableEnsured = false;

function getSql() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return null;
  return neon(url, { fetchOptions: { cache: "no-store" } });
}

async function ensureStateTable() {
  const sql = getSql();
  if (!sql) return null;

  if (!tableEnsured) {
    await sql`
      CREATE TABLE IF NOT EXISTS kantinpay_app_state (
        id TEXT PRIMARY KEY,
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    tableEnsured = true;
  }
  return sql;
}

export function isNeonDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

export async function loadNeonState<T>(): Promise<T | null> {
  const sql = await ensureStateTable();
  if (!sql) return null;

  const rows = await sql`
    SELECT data FROM kantinpay_app_state WHERE id = 'main' LIMIT 1
  `;

  if (!rows || rows.length === 0) {
    return null;
  }

  return (rows[0].data as T) ?? null;
}

export async function getNeonStateVersion(): Promise<string | null> {
  const sql = await ensureStateTable();
  if (!sql) return null;

  const rows = await sql`
    SELECT updated_at::text AS version FROM kantinpay_app_state WHERE id = 'main' LIMIT 1
  `;
  if (!rows || rows.length === 0) return null;
  return (rows[0].version as string) ?? null;
}

export async function saveNeonState<T>(state: T): Promise<void> {
  const sql = await ensureStateTable();
  if (!sql) return;

  const jsonPayload = JSON.stringify(state);
  await sql`
    INSERT INTO kantinpay_app_state (id, data, updated_at)
    VALUES ('main', ${jsonPayload}::jsonb, NOW())
    ON CONFLICT (id)
    DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()
  `;
}
