export type SynapseProvider =
  | 'claude'
  | 'groq'
  | 'gemini'
  | 'openrouter'
  | 'grok'
  | 'xai';

export type SynapsePersona = 'claude' | 'grok-hybrid' | 'minimal';

export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  createdAt?: number;
}

export interface ProcessedChunk {
  text: string;
  done: boolean;
  meta?: {
    cosmicHint?: string;
    strippedChars?: number;
  };
}

export interface SynapseEngineConfig {
  provider: SynapseProvider;
  persona: SynapsePersona;
  apiKey?: string;
  baseUrl?: string;
  model?: string;
}
