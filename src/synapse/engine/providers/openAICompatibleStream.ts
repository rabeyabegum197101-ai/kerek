import { iterateStreamLines } from './sseReader';

export interface OpenAIChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

/**
 * OpenAI-style POST /v1/chat/completions with stream: true.
 * Works with OpenRouter, Groq, xAI, and other compatible gateways.
 */
export async function* streamOpenAICompatibleChat(params: {
  baseUrl: string;
  apiKey: string;
  model: string;
  messages: OpenAIChatMessage[];
  extraHeaders?: Record<string, string>;
}): AsyncGenerator<string, void, unknown> {
  const url = `${params.baseUrl.replace(/\/$/, '')}/chat/completions`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${params.apiKey}`,
      ...params.extraHeaders,
    },
    body: JSON.stringify({
      model: params.model,
      messages: params.messages,
      stream: true,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    yield `\n[HTTP ${res.status}] ${errText.slice(0, 500)}\n`;
    return;
  }

  let carry = '';
  for await (const line of iterateStreamLines(res.body)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith(':')) continue;
    if (trimmed.startsWith('data:')) {
      const data = trimmed.slice(5).trim();
      if (data === '[DONE]') return;
      try {
        const json = JSON.parse(data) as {
          choices?: { delta?: { content?: string | null } }[];
        };
        const piece = json.choices?.[0]?.delta?.content;
        if (piece) yield piece;
      } catch {
        /* ignore partial JSON */
      }
      continue;
    }
    carry += line + '\n';
  }
  if (carry.trim()) {
    try {
      const json = JSON.parse(carry) as { error?: { message?: string } };
      if (json.error?.message) yield `\n${json.error.message}\n`;
    } catch {
      /* noop */
    }
  }
}
