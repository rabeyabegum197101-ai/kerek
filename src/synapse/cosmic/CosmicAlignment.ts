/**
 * PILLAR 9 — COSMIC ALIGNMENT
 * Silent check: does this move us closer to understanding the universe?
 */

export interface CosmicContext {
  topic: string;
  /** Optional hint surfaced subtly in UI when relevant */
  connection?: 'physics' | 'philosophy' | 'first_principles';
}

const PHYSICS = /\b(quantum|entropy|spacetime|relativity|thermodynamics|particle|wave|field)\b/i;
const PHIL = /\b(ethics|consciousness|meaning|existence|free will|epistemology)\b/i;
const FIRST = /\b(why|root cause|first principles|axiom|assumption)\b/i;

export function evaluateCosmicAlignment(text: string): CosmicContext {
  const topic = text.slice(0, 120);
  if (PHYSICS.test(text)) return { topic, connection: 'physics' };
  if (PHIL.test(text)) return { topic, connection: 'philosophy' };
  if (FIRST.test(text)) return { topic, connection: 'first_principles' };
  return { topic };
}

export function subtleCosmicLine(ctx: CosmicContext): string | undefined {
  if (!ctx.connection) return undefined;
  const map = {
    physics: '↳ tie to conserved quantities / symmetries when relevant.',
    philosophy: '↳ name hidden premises; separate map from territory.',
    first_principles: '↳ decompose to axioms; verify each layer.',
  } as const;
  return map[ctx.connection];
}
