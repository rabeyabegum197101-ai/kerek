/** 384-dim cosine similarity + simple BM25-ish hybrid hooks */

export function cosineSimilarity(a: Float32Array, b: Float32Array): number {
  if (a.length !== b.length) return 0;
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i]! * b[i]!;
    na += a[i]! * a[i]!;
    nb += b[i]! * b[i]!;
  }
  const denom = Math.sqrt(na) * Math.sqrt(nb);
  return denom === 0 ? 0 : dot / denom;
}

export function float32ToBlob(v: Float32Array): Uint8Array {
  return new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
}

export function blobToFloat32(buf: Uint8Array): Float32Array {
  const copy = buf.slice().buffer;
  return new Float32Array(copy);
}

/** Tiny BM25 for local hybrid search (k1=1.5, b=0.75) */
export function bm25Score(
  queryTerms: string[],
  docText: string,
  avgDocLen: number,
  docFreq: Map<string, number>,
  N: number
): number {
  const k1 = 1.5;
  const b = 0.75;
  const tokens = tokenize(docText);
  const len = tokens.length || 1;
  let score = 0;
  for (const q of queryTerms) {
    const tf = tokens.filter((t) => t === q).length;
    if (tf === 0) continue;
    const df = docFreq.get(q) ?? 0.5;
    const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
    const denom = tf + k1 * (1 - b + b * (len / avgDocLen));
    score += idf * ((tf * (k1 + 1)) / denom);
  }
  return score;
}

export function tokenize(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}
