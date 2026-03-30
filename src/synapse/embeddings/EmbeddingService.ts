import { Platform } from 'react-native';
import type { SynapseEngineConfig } from '../engine/types';

const DIM = 384;
const MODEL_ID = 'Xenova/all-MiniLM-L6-v2';

/** Deterministic pseudo-embedding when transformers are unavailable (native / Hermes). */
function hashEmbed(text: string): Float32Array {
  const v = new Float32Array(DIM);
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)!;
    h = Math.imul(h, 16777619);
  }
  for (let i = 0; i < DIM; i++) {
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    v[i] = (h % 2000) / 1000 - 1;
  }
  let norm = 0;
  for (let i = 0; i < DIM; i++) norm += v[i]! * v[i]!;
  norm = Math.sqrt(norm) || 1;
  for (let i = 0; i < DIM; i++) v[i] = v[i]! / norm;
  return v;
}

export class EmbeddingService {
  private xenova: Promise<((text: string, opts: unknown) => Promise<unknown>) | null> | null = null;

  constructor(_config?: Partial<SynapseEngineConfig>) {}

  private loadXenova(): Promise<((text: string, opts: unknown) => Promise<unknown>) | null> {
    if (this.xenova) return this.xenova;
    this.xenova = (async () => {
      if (Platform.OS !== 'web') return null;
      try {
        const { pipeline, env } = await import('@xenova/transformers');
        env.allowLocalModels = false;
        env.useBrowserCache = true;
        const pipe = await pipeline('feature-extraction', MODEL_ID);
        return pipe as (text: string, opts: unknown) => Promise<unknown>;
      } catch {
        return null;
      }
    })();
    return this.xenova;
  }

  async embed(text: string): Promise<Float32Array> {
    const pipe = await this.loadXenova();
    if (!pipe) return hashEmbed(text);
    try {
      const out = (await pipe(text, { pooling: 'mean', normalize: true })) as { data?: Float32Array };
      const raw = out.data;
      if (raw instanceof Float32Array && raw.length === DIM) return raw;
      return hashEmbed(text);
    } catch {
      return hashEmbed(text);
    }
  }

  get dimensions(): number {
    return DIM;
  }
}
