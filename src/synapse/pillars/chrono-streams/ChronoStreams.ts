import { getDatabase } from '../../db/initDb';

export interface Branch {
  id: string;
  parentId: string | null;
  title: string;
  forkedAt: number;
  mergedInto: string | null;
}

export interface StreamMessage {
  id: string;
  branchId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  createdAt: number;
}

export class ChronoStreams {
  async ensureMainBranch(): Promise<Branch> {
    const db = await getDatabase();
    const mainId = 'branch-main';
    const existing = await db.getFirstAsync<{
      id: string;
      parent_id: string | null;
      title: string;
      forked_at: number;
      merged_into: string | null;
    }>(`SELECT * FROM chrono_branches WHERE id = ?`, [mainId]);
    if (existing) {
      return {
        id: existing.id,
        parentId: existing.parent_id,
        title: existing.title,
        forkedAt: existing.forked_at,
        mergedInto: existing.merged_into,
      };
    }
    const now = Date.now();
    await db.runAsync(
      `INSERT INTO chrono_branches (id, parent_id, title, forked_at, merged_into) VALUES (?, NULL, ?, ?, NULL)`,
      [mainId, 'MAIN', now]
    );
    return { id: mainId, parentId: null, title: 'MAIN', forkedAt: now, mergedInto: null };
  }

  async forkBranch(parentId: string, title: string): Promise<Branch> {
    const db = await getDatabase();
    const id = `branch-${Date.now()}`;
    const now = Date.now();
    await db.runAsync(
      `INSERT INTO chrono_branches (id, parent_id, title, forked_at, merged_into) VALUES (?, ?, ?, ?, NULL)`,
      [id, parentId, title, now]
    );
    const msgs = await this.listMessages(parentId);
    for (const m of msgs) {
      const newId = `${m.id}-fork-${id}`;
      await db.runAsync(
        `INSERT INTO stream_messages (id, branch_id, role, content, created_at) VALUES (?, ?, ?, ?, ?)`,
        [newId, id, m.role, m.content, m.createdAt]
      );
    }
    return { id, parentId, title, forkedAt: now, mergedInto: null };
  }

  async listBranches(): Promise<Branch[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<{
      id: string;
      parent_id: string | null;
      title: string;
      forked_at: number;
      merged_into: string | null;
    }>(`SELECT * FROM chrono_branches ORDER BY forked_at ASC`);
    return rows.map((r) => ({
      id: r.id,
      parentId: r.parent_id,
      title: r.title,
      forkedAt: r.forked_at,
      mergedInto: r.merged_into,
    }));
  }

  async appendMessage(branchId: string, role: StreamMessage['role'], content: string): Promise<StreamMessage> {
    const db = await getDatabase();
    const id = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const now = Date.now();
    await db.runAsync(
      `INSERT INTO stream_messages (id, branch_id, role, content, created_at) VALUES (?, ?, ?, ?, ?)`,
      [id, branchId, role, content, now]
    );
    return { id, branchId, role, content, createdAt: now };
  }

  async listMessages(branchId: string): Promise<StreamMessage[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<{
      id: string;
      branch_id: string;
      role: string;
      content: string;
      created_at: number;
    }>(`SELECT * FROM stream_messages WHERE branch_id = ? ORDER BY created_at ASC`, [branchId]);
    return rows.map((r) => ({
      id: r.id,
      branchId: r.branch_id,
      role: r.role as StreamMessage['role'],
      content: r.content,
      createdAt: r.created_at,
    }));
  }

  async mergeBranch(sourceId: string, targetId: string): Promise<void> {
    const db = await getDatabase();
    const msgs = await this.listMessages(sourceId);
    for (const m of msgs) {
      const newId = `merge-${m.id}-${targetId}`;
      await db.runAsync(
        `INSERT OR IGNORE INTO stream_messages (id, branch_id, role, content, created_at) VALUES (?, ?, ?, ?, ?)`,
        [newId, targetId, m.role, m.content, m.createdAt]
      );
    }
    await db.runAsync(`UPDATE chrono_branches SET merged_into = ? WHERE id = ?`, [targetId, sourceId]);
  }
}
