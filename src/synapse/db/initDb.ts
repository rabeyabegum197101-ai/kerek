import * as SQLite from 'expo-sqlite';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync('synapse_kerek.db');
  }
  return dbPromise;
}

export async function migrateDatabase(): Promise<void> {
  const db = await getDatabase();
  await db.execAsync(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS graph_nodes (
      id TEXT PRIMARY KEY NOT NULL,
      title TEXT NOT NULL,
      summary TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      decay_score REAL NOT NULL DEFAULT 1.0,
      crystallized INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS graph_edges (
      id TEXT PRIMARY KEY NOT NULL,
      source_id TEXT NOT NULL,
      target_id TEXT NOT NULL,
      relation TEXT NOT NULL,
      weight REAL NOT NULL DEFAULT 1.0,
      FOREIGN KEY(source_id) REFERENCES graph_nodes(id) ON DELETE CASCADE,
      FOREIGN KEY(target_id) REFERENCES graph_nodes(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS chrono_branches (
      id TEXT PRIMARY KEY NOT NULL,
      parent_id TEXT,
      title TEXT NOT NULL,
      forked_at INTEGER NOT NULL,
      merged_into TEXT
    );
    CREATE TABLE IF NOT EXISTS stream_messages (
      id TEXT PRIMARY KEY NOT NULL,
      branch_id TEXT NOT NULL,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      FOREIGN KEY(branch_id) REFERENCES chrono_branches(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS embeddings (
      id TEXT PRIMARY KEY NOT NULL,
      ref_id TEXT NOT NULL,
      ref_type TEXT NOT NULL,
      text TEXT NOT NULL,
      dims INTEGER NOT NULL,
      vector BLOB NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS bm25_docs (
      id TEXT PRIMARY KEY NOT NULL,
      text TEXT NOT NULL,
      ref_id TEXT NOT NULL,
      ref_type TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS artifacts (
      id TEXT PRIMARY KEY NOT NULL,
      branch_id TEXT NOT NULL,
      kind TEXT NOT NULL,
      content TEXT NOT NULL,
      version INTEGER NOT NULL DEFAULT 1,
      forked_from TEXT,
      updated_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS integrations (
      id TEXT PRIMARY KEY NOT NULL,
      kind TEXT NOT NULL,
      config_json TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_edges_source ON graph_edges(source_id);
    CREATE INDEX IF NOT EXISTS idx_edges_target ON graph_edges(target_id);
    CREATE INDEX IF NOT EXISTS idx_messages_branch ON stream_messages(branch_id);
    CREATE INDEX IF NOT EXISTS idx_embed_ref ON embeddings(ref_id);
    CREATE INDEX IF NOT EXISTS idx_bm25_ref ON bm25_docs(ref_id);
  `);
}
