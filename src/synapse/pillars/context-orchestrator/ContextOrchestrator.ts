import { getDatabase } from '../../db/initDb';
import { blobToFloat32, cosineSimilarity, float32ToBlob } from '../../db/vectorOps';
import { EmbeddingService } from '../../embeddings/EmbeddingService';

export interface GraphNode {
  id: string;
  title: string;
  summary: string;
  createdAt: number;
  updatedAt: number;
  decayScore: number;
  crystallized: boolean;
}

const DAY_MS = 86_400_000;
const CRYSTAL_AGE_MS = 30 * DAY_MS;

export class ContextOrchestrator {
  private embedder = new EmbeddingService();

  async upsertNode(node: Omit<GraphNode, 'crystallized'> & { crystallized?: boolean }): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      `INSERT OR REPLACE INTO graph_nodes (id, title, summary, created_at, updated_at, decay_score, crystallized)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        node.id,
        node.title,
        node.summary,
        node.createdAt,
        node.updatedAt,
        node.decayScore,
        node.crystallized ? 1 : 0,
      ]
    );
    const vec = await this.embedder.embed(`${node.title}\n${node.summary}`);
    const blob = float32ToBlob(vec);
    await db.runAsync(
      `INSERT OR REPLACE INTO embeddings (id, ref_id, ref_type, text, dims, vector, created_at) VALUES (?, ?, 'node', ?, ?, ?, ?)`,
      [`emb_${node.id}`, node.id, `${node.title}\n${node.summary}`, vec.length, blob, Date.now()]
    );
    await db.runAsync(
      `INSERT OR REPLACE INTO bm25_docs (id, text, ref_id, ref_type) VALUES (?, ?, ?, 'node')`,
      [`doc_${node.id}`, `${node.title}\n${node.summary}`, node.id]
    );
  }

  async linkNodes(
    edgeId: string,
    sourceId: string,
    targetId: string,
    relation: string,
    weight = 1
  ): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      `INSERT OR REPLACE INTO graph_edges (id, source_id, target_id, relation, weight) VALUES (?, ?, ?, ?, ?)`,
      [edgeId, sourceId, targetId, relation, weight]
    );
  }

  async listNodes(limit = 200): Promise<GraphNode[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<{
      id: string;
      title: string;
      summary: string;
      created_at: number;
      updated_at: number;
      decay_score: number;
      crystallized: number;
    }>(`SELECT * FROM graph_nodes ORDER BY updated_at DESC LIMIT ?`, [limit]);
    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      summary: r.summary,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
      decayScore: r.decay_score,
      crystallized: r.crystallized === 1,
    }));
  }

  /** Temporal + relational scoring: decay older nodes; boost if many edges */
  async scoreAndRefresh(): Promise<void> {
    const db = await getDatabase();
    const now = Date.now();
    const nodes = await this.listNodes(500);
    for (const n of nodes) {
      const age = now - n.updatedAt;
      const decay = Math.max(0.2, 1 - age / (365 * DAY_MS));
      const edgeCount = await db.getFirstAsync<{ c: number }>(
        `SELECT COUNT(*) as c FROM graph_edges WHERE source_id = ? OR target_id = ?`,
        [n.id, n.id]
      );
      const boost = Math.min(1.5, 1 + (edgeCount?.c ?? 0) * 0.05);
      const score = Math.min(1, decay * boost);
      await db.runAsync(`UPDATE graph_nodes SET decay_score = ? WHERE id = ?`, [score, n.id]);
      if (now - n.createdAt > CRYSTAL_AGE_MS && !n.crystallized) {
        const crystal = this.crystalSummary(n.summary);
        await db.runAsync(
          `UPDATE graph_nodes SET summary = ?, crystallized = 1, updated_at = ? WHERE id = ?`,
          [crystal, now, n.id]
        );
      }
    }
  }

  private crystalSummary(text: string): string {
    const t = text.replace(/\s+/g, ' ').trim();
    if (t.length <= 280) return t;
    return t.slice(0, 277).trim() + '…';
  }

  async semanticQuery(query: string, topK = 8): Promise<{ node: GraphNode; score: number }[]> {
    const db = await getDatabase();
    const qv = await this.embedder.embed(query);
    const rows = await db.getAllAsync<{
      ref_id: string;
      vector: Uint8Array;
    }>(`SELECT ref_id, vector FROM embeddings WHERE ref_type = 'node'`);
    const scored: { id: string; score: number }[] = [];
    for (const r of rows) {
      const buf = r.vector instanceof Uint8Array ? r.vector : new Uint8Array(r.vector);
      const vec = blobToFloat32(buf);
      scored.push({ id: r.ref_id, score: cosineSimilarity(qv, vec) });
    }
    scored.sort((a, b) => b.score - a.score);
    const slice = scored.slice(0, topK);
    const out: { node: GraphNode; score: number }[] = [];
    for (const s of slice) {
      const n = await db.getFirstAsync<{
        id: string;
        title: string;
        summary: string;
        created_at: number;
        updated_at: number;
        decay_score: number;
        crystallized: number;
      }>(`SELECT * FROM graph_nodes WHERE id = ?`, [s.id]);
      if (!n) continue;
      out.push({
        score: s.score * (await this.getNodeDecay(n.id)),
        node: {
          id: n.id,
          title: n.title,
          summary: n.summary,
          createdAt: n.created_at,
          updatedAt: n.updated_at,
          decayScore: n.decay_score,
          crystallized: n.crystallized === 1,
        },
      });
    }
    return out.sort((a, b) => b.score - a.score);
  }

  private async getNodeDecay(id: string): Promise<number> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<{ decay_score: number }>(
      `SELECT decay_score FROM graph_nodes WHERE id = ?`,
      [id]
    );
    return row?.decay_score ?? 1;
  }
}
