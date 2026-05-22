import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

const DB_PATH = path.join(process.cwd(), "data", "interview.db");

let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!db) {
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    db = new Database(DB_PATH);
    db.pragma("journal_mode = WAL");
    db.pragma("foreign_keys = ON");
    createTables(db);
  }
  return db;
}

function createTables(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS topics (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      name        TEXT NOT NULL,
      slug        TEXT NOT NULL UNIQUE,
      description TEXT,
      icon        TEXT,
      color       TEXT,
      question_count INTEGER DEFAULT 0,
      created_at  TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS questions (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      topic_id        INTEGER NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
      question_number INTEGER NOT NULL,
      question_text   TEXT NOT NULL,
      standard_answer TEXT NOT NULL,
      source_url      TEXT,
      created_at      TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at      TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(topic_id, question_number)
    );

    CREATE TABLE IF NOT EXISTS question_state (
      id                INTEGER PRIMARY KEY AUTOINCREMENT,
      question_id       INTEGER NOT NULL UNIQUE REFERENCES questions(id) ON DELETE CASCADE,
      is_answered       INTEGER NOT NULL DEFAULT 0,
      last_answer_text  TEXT,
      score             INTEGER,
      reason_not_full   TEXT,
      attempts          INTEGER NOT NULL DEFAULT 0,
      last_practiced_at TEXT,
      created_at        TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at        TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS uploads (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      filename      TEXT NOT NULL,
      topic_name    TEXT,
      questions_imported INTEGER DEFAULT 0,
      status        TEXT NOT NULL DEFAULT 'pending',
      error_message TEXT,
      created_at    TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
}

export function closeDb() {
  if (db) {
    db.close();
    db = null;
  }
}
