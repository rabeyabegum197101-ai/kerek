import { iterateStreamLines } from './sseReader';

export interface AnthropicMsg {
  role: 'user' | 'assistant';
  content: string;
}

/**
 * Anthropic Messages API with stream: true (SSE).
 */
export async function* streamAnthropicMessages(params: {
  apiKey: string;
  model: string;
  system: string;
  messages: AnthropicMsg[];
}): AsyncGenerator<string, void, unknown> {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': params.apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: params.model,
      max_tokens: 8192,
      stream: true,
      system: params.system,
      messages: params.messages.map((m) => ({
        role: m.role,
        content: [{ type: 'text', text: m.content }],
      })),
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    yield `\n[Anthropic ${res.status}] ${errText.slice(0, 500)}\n`;
    return;
  }

  for await (const line of iterateStreamLines(res.body)) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('data:')) continue;
    const data = trimmed.slice(5).trim();
    if (!data || data === '[DONE]') continue;
    try {
      const evt = JSON.parse(data) as {
        type?: string;
        delta?: { text?: string };
      };
      if (evt.type === 'content_block_delta' && evt.delta?.text) {
        yield evt.delta.text;
      }
    } catch {
      /* ignore */
    }
  }
}
