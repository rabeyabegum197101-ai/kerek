import type { ProcessedChunk, SynapsePersona } from './types';

const FLUFF_PATTERNS: RegExp[] = [
  /^(Certainly!|Of course!|Great question!|I'd be happy to help)[\s]*/gi,
  /^(As an AI language model|I'm an AI)[^.]*\.\s*/gi,
  /\b(I hope this helps|Let me know if you need anything else)!?\s*$/gi,
];

const VERBOSE_BRIDGE = /\b(In conclusion|To summarize|In summary)\b[^.]*\./gi;

function stripFluff(text: string): { out: string; stripped: number } {
  let out = text;
  const before = out.length;
  for (const re of FLUFF_PATTERNS) {
    out = out.replace(re, '');
  }
  out = out.replace(VERBOSE_BRIDGE, '');
  return { out: out.trim(), stripped: before - out.length };
}

function calibrateLength(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  const cut = text.slice(0, maxChars).lastIndexOf(' ');
  const at = cut > maxChars * 0.6 ? cut : maxChars;
  return text.slice(0, at).trim() + '…';
}

export interface ResponseProcessorOptions {
  persona: SynapsePersona;
  /** Ruthless cap for assistant turns */
  maxChars?: number;
}

/**
 * Claude by default: crisp, right-sized.
 * Grok-hybrid: directness for truth-seeking; fluff stripped everywhere.
 */
export function processAssistantText(
  raw: string,
  opts: ResponseProcessorOptions
): ProcessedChunk {
  const maxChars = opts.maxChars ?? (opts.persona === 'minimal' ? 1200 : 8000);
  let text = raw;
  const { out, stripped } = stripFluff(text);
  text = out;
  if (opts.persona === 'grok-hybrid') {
    text = text.replace(/\b(please note that|it's worth noting that)\b[^.]*\./gi, '');
  }
  text = calibrateLength(text.trim(), maxChars);
  return {
    text,
    done: true,
    meta: { strippedChars: stripped },
  };
}

export function streamProcessChunk(
  chunk: string,
  opts: ResponseProcessorOptions
): ProcessedChunk {
  const { out, stripped } = stripFluff(chunk);
  return { text: out, done: false, meta: { strippedChars: stripped } };
}

export function buildSystemPrompt(persona: SynapsePersona): string {
  const base =
    'You are Project SYNAPSE — a cognitive exoskeleton. No corporate tone. Max signal. ' +
    'Background is void; user speaks in Cyber Emerald; you reason in Electric Blue. ';
  if (persona === 'grok-hybrid') {
    return (
      base +
      'When truth or first principles matter, be maximally direct. Curiosity over comfort. ' +
      'Strip preamble. No filler.'
    );
  }
  if (persona === 'minimal') {
    return base + 'Ultra-brief. Bullets when possible.';
  }
  return base + 'Thoughtful, honest, right-sized like Claude.';
}
