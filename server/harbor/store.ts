import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
import { isAbsolute } from "node:path";

let cached: { path: string; db: DatabaseSync } | undefined;
// This adapter requires a persistent disk on one private host. Never use transient deployment storage.
function database() {
  const path = process.env.HARBOR_TEST_DB;
  if (!path || !isAbsolute(path)) throw Error("Persistent store unavailable");
  if (cached?.path === path) return cached.db;
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA busy_timeout=3000; PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS visits (event TEXT PRIMARY KEY, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS totals (id INTEGER PRIMARY KEY CHECK(id=1),views INTEGER NOT NULL CHECK(views>=0),since TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS budgets (bucket TEXT PRIMARY KEY, n INTEGER NOT NULL, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS leases (id TEXT PRIMARY KEY, expires INTEGER NOT NULL);`);
  db.prepare("INSERT OR IGNORE INTO totals VALUES(1,0,?)").run(
    new Date().toISOString().slice(0, 10),
  );
  cached = { path, db };
  return db;
}
function atomic<T>(act: (db: DatabaseSync) => T) {
  const db = database();
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = act(db);
    db.exec("COMMIT");
    return result;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}
export function totals() {
  return database().prepare("SELECT views,since FROM totals WHERE id=1").get()!;
}
export function visit(id: string, now = Date.now()) {
  return atomic((db) => {
    db.prepare("DELETE FROM visits WHERE expires<=?").run(now);
    const added = db
      .prepare("INSERT OR IGNORE INTO visits VALUES(?,?)")
      .run(id, now + 300000).changes;
    if (
      added &&
      !db
        .prepare(
          "UPDATE totals SET views=views+1 WHERE id=1 AND views<9007199254740991",
        )
        .run().changes
    )
      throw Error("Counter full");
    return totals();
  });
}
export function reserve(
  client: string,
  amount: number,
  budget: number,
  now = Date.now(),
) {
  return atomic((db) => {
    db.prepare("DELETE FROM leases WHERE expires<=?").run(now);
    db.prepare("DELETE FROM budgets WHERE expires<=?").run(now);
    if (Number(db.prepare("SELECT COUNT(*) AS n FROM leases").get()?.n) >= 2)
      return null;
    const stamp = new Date(now).toISOString();
    const caps: [string, number, number][] = [
      ["month:" + stamp.slice(0, 7), 1000, now + 32 * 86400000],
      ["day:" + stamp.slice(0, 10), 50, now + 2 * 86400000],
      ["minute:" + client + ":" + Math.floor(now / 60000), 5, now + 120000],
    ];
    for (const [bucket, cap] of caps)
      if (
        Number(
          db.prepare("SELECT n FROM budgets WHERE bucket=?").get(bucket)?.n ??
            0,
        ) >= cap
      )
        return null;
    const costBucket = "cost:" + stamp.slice(0, 7);
    const projected =
      Number(
        db.prepare("SELECT n FROM budgets WHERE bucket=?").get(costBucket)?.n ??
          0,
      ) + amount;
    if (projected > budget) return null;
    for (const [bucket, , expires] of caps)
      db.prepare(
        "INSERT INTO budgets VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET n=n+1",
      ).run(bucket, expires);
    const bucket = "cost:" + stamp.slice(0, 7);
    db.prepare(
      "INSERT INTO budgets VALUES(?,?,?) ON CONFLICT(bucket) DO UPDATE SET n=n+excluded.n",
    ).run(bucket, amount, now + 32 * 86400000);
    const id = stamp.slice(0, 7) + ":" + randomUUID();
    db.prepare("INSERT INTO leases VALUES(?,?)").run(id, now + 45000);
    return id;
  });
}
export function release(id: string, refund: number) {
  atomic((db) => {
    if (
      db.prepare("DELETE FROM leases WHERE id=?").run(id).changes &&
      refund > 0
    )
      db.prepare("UPDATE budgets SET n=n-? WHERE bucket=?").run(
        refund,
        "cost:" + id.slice(0, 7),
      );
  });
}
