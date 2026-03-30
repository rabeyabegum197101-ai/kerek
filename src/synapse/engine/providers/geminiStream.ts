import { iterateStreamLines } from './sseReader';

/**
 * Gemini streamGenerateContent (v1beta) with alt=sse.
 */
export async function* streamGeminiContent(params: {
  apiKey: string;
  model: string;
  system: string;
  userParts: { role: 'user' | 'model'; text: string }[];
}): AsyncGenerator<string, void, unknown> {
  const model = params.model.replace(/^models\//, '');
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse&key=${encodeURIComponent(params.apiKey)}`;

  const contents = params.userParts.map((p) => ({
    role: p.role === 'model' ? 'model' : 'user',
    parts: [{ text: p.text }],
  }));

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: params.system
        ? { parts: [{ text: params.system }] }
        : undefined,
      contents,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    yield `\n[Gemini ${res.status}] ${errText.slice(0, 500)}\n`;
    return;
  }

  for await (const line of iterateStreamLines(res.body)) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('data:')) continue;
    const data = trimmed.slice(5).trim();
    if (!data) continue;
    try {
      const json = JSON.parse(data) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
      };
      const text = json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('');
      if (text) yield text;
    } catch {
      /* ignore partial */
    }
  }
}
