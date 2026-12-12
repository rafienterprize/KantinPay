import { NextResponse } from "next/server";
import { store } from "@/lib/db/store";

/**
 * Hydrates the store from Neon Postgres before executing a read handler.
 */
export async function withNeonRead<T extends Response>(
  fn: () => Promise<T> | T
): Promise<T> {
  await store.hydrate();
  return await fn();
}

/**
 * Hydrates from Neon Postgres before a mutation handler, takes a rollback
 * snapshot, and persists back to Neon Postgres atomically whenever the handler
 * succeeds (HTTP 2xx). If the handler throws or Neon persistence fails, the
 * in-memory store is rolled back and HTTP 503 is returned so balances are never
 * deducted without being durably committed together with the recipient's credit.
 */
export async function withNeonWrite<T extends Response>(
  fn: () => Promise<T> | T
): Promise<T | NextResponse> {
  await store.hydrate();
  const beforeSnapshot = JSON.parse(JSON.stringify(store.exportSnapshot()));

  try {
    const res = await fn();
    const isOk =
      res instanceof NextResponse
        ? res.status >= 200 && res.status < 300
        : res.ok;

    if (!isOk) {
      store.importSnapshot(beforeSnapshot);
      return res;
    }

    await store.persist();
    return res;
  } catch (err) {
    console.error("[withNeonWrite] rolling back failed write:", err);
    store.importSnapshot(beforeSnapshot);
    return NextResponse.json(
      {
        ok: false,
        error:
          "Gagal menyimpan transaksi ke database. Saldo Anda aman dan tidak terpotong. Silakan coba lagi.",
      },
      { status: 503 }
    );
  }
}
