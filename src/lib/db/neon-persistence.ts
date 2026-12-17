import { neon } from "@neondatabase/serverless";

let tableEnsured = false;
let botTablesEnsured = false;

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

async function ensureBotTables() {
  const sql = getSql();
  if (!sql) return null;

  if (!botTablesEnsured) {
    await sql`
      CREATE TABLE IF NOT EXISTS kantinpay_bot_sessions (
        phone TEXT PRIMARY KEY,
        data JSONB NOT NULL,
        expires_at TIMESTAMPTZ NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS kantinpay_bot_processed_msgs (
        message_id TEXT PRIMARY KEY,
        expires_at TIMESTAMPTZ NOT NULL
      )
    `;
    botTablesEnsured = true;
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

export async function claimNeonBotMessage(
  messageId: string,
  ttlSeconds = 3600
): Promise<boolean> {
  const sql = await ensureBotTables();
  if (!sql) return true;

  const expiresAt = new Date(Date.now() + ttlSeconds * 1000).toISOString();
  const rows = await sql`
    INSERT INTO kantinpay_bot_processed_msgs (message_id, expires_at)
    VALUES (${messageId}, ${expiresAt}::timestamptz)
    ON CONFLICT (message_id) DO NOTHING
    RETURNING message_id
  `;
  return Array.isArray(rows) && rows.length > 0;
}

export async function loadNeonBotSession<T>(phone: string): Promise<T | null> {
  const sql = await ensureBotTables();
  if (!sql) return null;

  const rows = await sql`
    SELECT data FROM kantinpay_bot_sessions
    WHERE phone = ${phone} AND expires_at > NOW()
    LIMIT 1
  `;
  if (!rows || rows.length === 0) return null;
  return (rows[0].data as T) ?? null;
}

export async function saveNeonBotSession<T>(
  phone: string,
  data: T,
  ttlSeconds = 600
): Promise<void> {
  const sql = await ensureBotTables();
  if (!sql) return;

  const jsonPayload = JSON.stringify(data);
  const expiresAt = new Date(Date.now() + ttlSeconds * 1000).toISOString();
  await sql`
    INSERT INTO kantinpay_bot_sessions (phone, data, expires_at, updated_at)
    VALUES (${phone}, ${jsonPayload}::jsonb, ${expiresAt}::timestamptz, NOW())
    ON CONFLICT (phone)
    DO UPDATE SET data = EXCLUDED.data, expires_at = EXCLUDED.expires_at, updated_at = NOW()
  `;
}

export async function deleteNeonBotSession(phone: string): Promise<void> {
  const sql = await ensureBotTables();
  if (!sql) return;

  await sql`
    DELETE FROM kantinpay_bot_sessions WHERE phone = ${phone}
  `;
}
