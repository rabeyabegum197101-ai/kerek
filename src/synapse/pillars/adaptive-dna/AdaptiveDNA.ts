import { getSynapseMMKV, mmkvKeys } from '../../storage/mmkv';

export interface UserDNA {
  tone: number;
  depth: number;
  verbosity: number;
  /** 8 floats serialized — evolves with usage */
  routingBias: number[];
}

const DEFAULT: UserDNA = {
  tone: 0.5,
  depth: 0.6,
  verbosity: 0.45,
  routingBias: [0, 0, 0, 0, 0, 0, 0, 0],
};

export class AdaptiveDNA {
  load(): UserDNA {
    const raw = getSynapseMMKV().getString(mmkvKeys.userProfileVector);
    if (!raw) return DEFAULT;
    try {
      return JSON.parse(raw) as UserDNA;
    } catch {
      return DEFAULT;
    }
  }

  save(dna: UserDNA): void {
    getSynapseMMKV().set(mmkvKeys.userProfileVector, JSON.stringify(dna));
  }

  /** Nudge vectors from interaction signals */
  calibrate(signal: { shorter?: boolean; deeper?: boolean; direct?: boolean }): UserDNA {
    const cur = this.load();
    if (signal.shorter) cur.verbosity = Math.max(0, cur.verbosity - 0.05);
    if (signal.deeper) cur.depth = Math.min(1, cur.depth + 0.05);
    if (signal.direct) cur.tone = Math.min(1, cur.tone + 0.05);
    this.save(cur);
    return cur;
  }
}
