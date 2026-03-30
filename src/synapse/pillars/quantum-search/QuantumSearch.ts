import { getDatabase } from '../../db/initDb';
import { bm25Score, tokenize } from '../../db/vectorOps';
import { ContextOrchestrator } from '../context-orchestrator/ContextOrchestrator';

export interface HybridHit {
  refId: string;
  refType: string;
  snippet: string;
  score: number;
  source: 'hybrid';
}

/** Pillar 6 — local 384-dim + BM25 hybrid */
export class QuantumSearch {
  constructor(private graph = new ContextOrchestrator()) {}

  async search(query: string, topK = 12): Promise<HybridHit[]> {
    const semantic = await this.graph.semanticQuery(query, topK * 2);
    const vecMap = new Map<string, number>();
    let vmax = 0.0001;
    for (const s of semantic) {
      vmax = Math.max(vmax, s.score);
      vecMap.set(s.node.id, s.score);
    }
    const normVec = (id: string) => (vecMap.get(id) ?? 0) / vmax;

    const db = await getDatabase();
    const docs = await db.getAllAsync<{ id: string; text: string; ref_id: string; ref_type: string }>(
      `SELECT * FROM bm25_docs`
    );
    const N = Math.max(1, docs.length);
    const df = new Map<string, number>();
    const terms = tokenize(query);
    for (const d of docs) {
      const toks = new Set(tokenize(d.text));
      for (const t of terms) {
        if (toks.has(t)) df.set(t, (df.get(t) ?? 0) + 1);
      }
    }
    const lens = docs.map((d) => tokenize(d.text).length);
    const avgLen = lens.reduce((a, b) => a + b, 0) / lens.length || 1;

    const lexScores = new Map<string, number>();
    let lmax = 0.0001;
    for (const d of docs) {
      const sc = bm25Score(terms, d.text, avgLen, df, N);
      lmax = Math.max(lmax, sc);
      lexScores.set(`${d.ref_type}:${d.ref_id}`, sc);
    }

    const keys = new Set<string>();
    for (const s of semantic) keys.add(`node:${s.node.id}`);
    for (const d of docs) keys.add(`${d.ref_type}:${d.ref_id}`);

    const out: HybridHit[] = [];
    for (const k of keys) {
      const [refType, refId] = k.split(':') as [string, string];
      const v = refType === 'node' ? normVec(refId) : 0;
      const l = (lexScores.get(k) ?? 0) / lmax;
      const score = 0.62 * v + 0.38 * l;
      if (score <= 0) continue;
      const node = semantic.find((s) => s.node.id === refId);
      const doc = docs.find((d) => d.ref_id === refId);
      const snippet = node?.node.summary.slice(0, 220) ?? doc?.text.slice(0, 220) ?? '';
      out.push({ refId, refType, snippet, score, source: 'hybrid' });
    }
    return out.sort((a, b) => b.score - a.score).slice(0, topK);
  }
}
