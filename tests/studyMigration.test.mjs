import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

const migration = readFileSync(new URL("../migrations/0003_study_progress.sql", import.meta.url), "utf8");

function migratedDatabase() {
  const database = new DatabaseSync(":memory:");
  database.exec("PRAGMA foreign_keys = ON");
  database.exec(`
    CREATE TABLE users (
      id TEXT PRIMARY KEY NOT NULL,
      email TEXT,
      guest_id TEXT,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);
  database.exec(migration);
  return database;
}

test("Study migration adds the account time zone and UID-owned session schema", () => {
  const database = migratedDatabase();
  const userColumns = database.prepare("PRAGMA table_info(users)").all();
  assert.ok(userColumns.some((column) => column.name === "study_time_zone" && column.notnull === 0));

  const sessionColumns = database.prepare("PRAGMA table_info(focus_sessions)").all();
  assert.deepEqual(
    sessionColumns.map((column) => column.name),
    ["user_id", "session_id", "completed_at", "focus_duration_seconds", "completion_status", "created_at"],
  );
  const indexes = database.prepare("PRAGMA index_list(focus_sessions)").all();
  assert.ok(indexes.some((index) => index.name === "idx_focus_sessions_user_completed_at"));
  const foreignKeys = database.prepare("PRAGMA foreign_key_list(focus_sessions)").all();
  assert.ok(foreignKeys.some((foreignKey) => foreignKey.table === "users" && foreignKey.from === "user_id" && foreignKey.on_delete === "CASCADE"));
  database.close();
});

test("Study migration constraints reject invalid duration, status, owner, and duplicates", () => {
  const database = migratedDatabase();
  database.prepare("INSERT INTO users (id, email) VALUES (?, ?)").run("user-a", "test@example.invalid");
  const insert = database.prepare(`
    INSERT INTO focus_sessions (
      user_id, session_id, completed_at, focus_duration_seconds, completion_status
    ) VALUES (?, ?, ?, ?, ?)
  `);
  insert.run("user-a", "session-a", "2026-11-06T00:00:00.000Z", 1500, "completed");
  assert.throws(() => insert.run("user-a", "session-a", "2026-11-06T00:00:00.000Z", 1500, "completed"));
  assert.throws(() => insert.run("user-a", "session-b", "2026-11-06T00:00:00.000Z", 60, "completed"));
  assert.throws(() => insert.run("user-a", "session-c", "2026-11-06T00:00:00.000Z", 1500, "canceled"));
  assert.throws(() => insert.run("user-b", "session-d", "2026-11-06T00:00:00.000Z", 1500, "completed"));
  database.close();
});

test("Study migration is ledger-dependent and rejects duplicate application before changing session data", () => {
  const database = migratedDatabase();
  assert.throws(() => database.exec(migration), /duplicate column name: study_time_zone/);
  const sessionColumns = database.prepare("PRAGMA table_info(focus_sessions)").all();
  assert.equal(sessionColumns.length, 6);
  database.close();
});

test("partial application with the users column already present stops before table creation", () => {
  const database = new DatabaseSync(":memory:");
  database.exec(`
    CREATE TABLE users (
      id TEXT PRIMARY KEY NOT NULL,
      email TEXT,
      study_time_zone TEXT
    );
  `);
  assert.throws(() => database.exec(migration), /duplicate column name: study_time_zone/);
  const table = database.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'focus_sessions'").get();
  assert.equal(table, undefined);
  database.close();
});
