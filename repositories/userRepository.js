/**
 * Data-access layer for users (SQLite via better-sqlite3).
 * Services depend on this small interface only – swapping SQLite for PostgreSQL/MongoDB
 * means re-implementing these two methods, nothing else.
 */
import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';

const toUser = (row) =>
  row && {
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    phone: row.phone,
    createdAt: row.created_at,
  };

export function createUserRepository(dbPath) {
  if (dbPath !== ':memory:') fs.mkdirSync(path.dirname(path.resolve(dbPath)), { recursive: true });

  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      first_name  TEXT NOT NULL,
      last_name   TEXT NOT NULL,
      phone       TEXT NOT NULL UNIQUE,            -- UNIQUE index = DB-level guarantee, no duplicates even under races
      created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
    );
  `);

  // Prepared statements: parameters are bound, never concatenated → no SQL injection.
  const findByPhone = db.prepare('SELECT * FROM users WHERE phone = ?');
  const findById = db.prepare('SELECT * FROM users WHERE id = ?');
  const insert = db.prepare('INSERT OR IGNORE INTO users (first_name, last_name, phone) VALUES (?, ?, ?)');

  return {
    db, // Export db for use by other repositories
    findByPhone: (phone) => toUser(findByPhone.get(phone)),
    getById: (id) => toUser(findById.get(id)),

    /**
     * Insert the user unless the phone already exists.
     * @returns {{ user, created: boolean }}  created=false → returning customer (stored name is kept)
     */
    createIfAbsent({ firstName, lastName, phone }) {
      const info = insert.run(firstName, lastName, phone);
      return { user: toUser(findByPhone.get(phone)), created: info.changes === 1 };
    },

    close: () => db.close(),
  };
}
