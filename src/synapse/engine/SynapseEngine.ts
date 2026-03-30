import { evaluateCosmicAlignment, subtleCosmicLine } from '../cosmic/CosmicAlignment';
import { streamLiveTokens } from './providers/providerLive';
import type { Message, ProcessedChunk, SynapseEngineConfig, SynapseProvider } from './types';
import { buildSystemPrompt, processAssistantText } from './ResponseProcessor';

/**
 * Pluggable LLM facade — live SSE when API keys exist; otherwise offline mock.
 */
export class SynapseEngine {
  constructor(public config: SynapseEngineConfig) {}

  async *stream(messages: Message[]): AsyncGenerator<ProcessedChunk, void, unknown> {
    const system = buildSystemPrompt(this.config.persona);
    const withSystem: Message[] = [
      { id: 'sys', role: 'system', content: system },
      ...messages.filter((m) => m.role !== 'system'),
    ];

    let accumulated = '';

    for await (const piece of streamLiveTokens(this.config, withSystem)) {
      accumulated += piece;
      yield { text: piece, done: false };
    }

    if (accumulated.trim().length === 0) {
      const isGrok = this.config.provider === 'grok' || this.config.provider === 'xai';
      for await (const piece of this.mockTokenStream(withSystem, isGrok)) {
        accumulated += piece;
        yield { text: piece, done: false };
      }
    }

    const processed = processAssistantText(accumulated, { persona: this.config.persona });
    const cosmic = evaluateCosmicAlignment(processed.text);
    const hint = subtleCosmicLine(cosmic);

    yield {
      text: processed.text,
      done: true,
      meta: {
        strippedChars: processed.meta?.strippedChars,
        cosmicHint: hint,
      },
    };
  }

  private async *mockTokenStream(
    messages: Message[],
    isGrok: boolean
  ): AsyncGenerator<string, void, unknown> {
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    const echo = lastUser?.content ?? '';
    const head = isGrok
      ? '[Grok/xAI — add API key in CORTEX]\n\n'
      : '[Offline shell — add API key in CORTEX]\n\n';
    const body =
      head +
      `You said: "${echo.slice(0, 240)}${echo.length > 240 ? '…' : ''}"\n\n` +
      'KEREK / SYNAPSE v3.1';

    const parts = body.split(/(\s+)/);
    for (const p of parts) {
      await new Promise((r) => setTimeout(r, 10));
      yield p;
    }
  }

  setProvider(p: SynapseProvider): void {
    this.config.provider = p;
  }
}
