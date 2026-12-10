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
 * Hydrates from Neon Postgres before a mutation handler, and persists back to
 * Neon Postgres whenever the handler succeeds (HTTP 2xx).
 */
export async function withNeonWrite<T extends Response>(
  fn: () => Promise<T> | T
): Promise<T> {
  await store.hydrate();
  const res = await fn();
  if (res instanceof NextResponse ? res.status >= 200 && res.status < 300 : res.ok) {
    await store.persist();
  }
  return res;
}
