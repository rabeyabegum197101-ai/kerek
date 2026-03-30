import { getDatabase } from '../../db/initDb';

export type BridgeKind = 'github' | 'notion' | 'linear' | 'figma' | 'vercel' | 'custom';

export interface BridgeNode {
  id: string;
  kind: BridgeKind;
  configJson: string;
  updatedAt: number;
}

export class NeuralBridge {
  async register(node: Omit<BridgeNode, 'updatedAt'>): Promise<BridgeNode> {
    const db = await getDatabase();
    const now = Date.now();
    await db.runAsync(
      `INSERT OR REPLACE INTO integrations (id, kind, config_json, updated_at) VALUES (?, ?, ?, ?)`,
      [node.id, node.kind, node.configJson, now]
    );
    return { ...node, updatedAt: now };
  }

  async list(): Promise<BridgeNode[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<{
      id: string;
      kind: string;
      config_json: string;
      updated_at: number;
    }>(`SELECT * FROM integrations ORDER BY updated_at DESC`);
    return rows.map((r) => ({
      id: r.id,
      kind: r.kind as BridgeKind,
      configJson: r.config_json,
      updatedAt: r.updated_at,
    }));
  }
}
