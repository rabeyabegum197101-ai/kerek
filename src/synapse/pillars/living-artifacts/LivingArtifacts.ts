import { getDatabase } from '../../db/initDb';

export type ArtifactKind = 'code' | 'markdown' | 'mermaid' | 'json';

export interface Artifact {
  id: string;
  branchId: string;
  kind: ArtifactKind;
  content: string;
  version: number;
  forkedFrom: string | null;
  updatedAt: number;
}

export class LivingArtifacts {
  async upsert(a: Omit<Artifact, 'version' | 'updatedAt'> & { version?: number }): Promise<Artifact> {
    const db = await getDatabase();
    const now = Date.now();
    const version = a.version ?? 1;
    await db.runAsync(
      `INSERT OR REPLACE INTO artifacts (id, branch_id, kind, content, version, forked_from, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [a.id, a.branchId, a.kind, a.content, version, a.forkedFrom, now]
    );
    return { ...a, version, updatedAt: now };
  }

  async fork(from: Artifact, newId: string, branchId: string): Promise<Artifact> {
    return this.upsert({
      id: newId,
      branchId,
      kind: from.kind,
      content: from.content,
      forkedFrom: from.id,
    });
  }

  async listByBranch(branchId: string): Promise<Artifact[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<{
      id: string;
      branch_id: string;
      kind: string;
      content: string;
      version: number;
      forked_from: string | null;
      updated_at: number;
    }>(`SELECT * FROM artifacts WHERE branch_id = ? ORDER BY updated_at DESC`, [branchId]);
    return rows.map((r) => ({
      id: r.id,
      branchId: r.branch_id,
      kind: r.kind as ArtifactKind,
      content: r.content,
      version: r.version,
      forkedFrom: r.forked_from,
      updatedAt: r.updated_at,
    }));
  }
}
