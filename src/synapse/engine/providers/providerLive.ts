import { getSecret } from '../../security/secureKeys';
import { SecretKeys } from '../../security/keyNames';
import type { Message, SynapseEngineConfig, SynapseProvider } from '../types';
import { streamAnthropicMessages } from './anthropicStream';
import { streamGeminiContent } from './geminiStream';
import { streamOpenAICompatibleChat, type OpenAIChatMessage } from './openAICompatibleStream';

const DEFAULT_MODELS: Record<SynapseProvider, string> = {
  claude: 'claude-3-5-sonnet-20241022',
  groq: 'llama-3.3-70b-versatile',
  gemini: 'gemini-1.5-flash',
  openrouter: 'openai/gpt-4o-mini',
  grok: 'grok-2-latest',
  xai: 'grok-2-latest',
};

const OPENAI_BASE: Partial<Record<SynapseProvider, string>> = {
  groq: 'https://api.groq.com/openai/v1',
  openrouter: 'https://openrouter.ai/api/v1',
  grok: 'https://api.x.ai/v1',
  xai: 'https://api.x.ai/v1',
};

function openAICompatSecret(p: SynapseProvider): string | null {
  if (p === 'groq') return SecretKeys.groq;
  if (p === 'openrouter') return SecretKeys.openrouter;
  if (p === 'grok' || p === 'xai') return SecretKeys.xai;
  return null;
}

/**
 * Live token stream for the configured provider, or empty async generator if no key / unsupported.
 */
export async function* streamLiveTokens(
  config: SynapseEngineConfig,
  messagesWithSystem: Message[]
): AsyncGenerator<string, void, unknown> {
  const system = messagesWithSystem.find((m) => m.role === 'system')?.content ?? '';
  const rest = messagesWithSystem.filter((m) => m.role !== 'system');
  const model = config.model?.trim() || DEFAULT_MODELS[config.provider];

  if (config.provider === 'claude') {
    const key = config.apiKey ?? (await getSecret(SecretKeys.anthropic));
    if (!key) return;
    const msgs = rest
      .filter((m) => m.role === 'user' || m.role === 'assistant')
      .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }));
    yield* streamAnthropicMessages({ apiKey: key, model, system, messages: msgs });
    return;
  }

  if (config.provider === 'gemini') {
    const key = config.apiKey ?? (await getSecret(SecretKeys.gemini));
    if (!key) return;
    const userParts = rest.map((m) => ({
      role: (m.role === 'assistant' ? 'model' : 'user') as 'user' | 'model',
      text: m.content,
    }));
    yield* streamGeminiContent({ apiKey: key, model, system, userParts });
    return;
  }

  const sk = openAICompatSecret(config.provider);
  const baseDefault = OPENAI_BASE[config.provider];
  if (!sk || !baseDefault) return;

  const key = config.apiKey ?? (await getSecret(sk));
  if (!key) return;

  const baseUrl = config.baseUrl?.trim() || baseDefault;
  const openAIMessages: OpenAIChatMessage[] = [];
  if (system) openAIMessages.push({ role: 'system', content: system });
  for (const m of rest) {
    if (m.role === 'user' || m.role === 'assistant') {
      openAIMessages.push({ role: m.role, content: m.content });
    }
  }

  const extraHeaders =
    config.provider === 'openrouter'
      ? { 'HTTP-Referer': 'https://kerek.local', 'X-Title': 'KEREK' }
      : undefined;

  yield* streamOpenAICompatibleChat({
    baseUrl,
    apiKey: key,
    model,
    messages: openAIMessages,
    extraHeaders,
  });
}
