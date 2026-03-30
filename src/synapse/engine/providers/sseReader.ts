/**
 * Incremental SSE / newline-delimited stream reader for fetch bodies.
 */
export async function* iterateStreamLines(
  body: ReadableStream<Uint8Array> | null | undefined
): AsyncGenerator<string, void, unknown> {
  if (!body) return;
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      yield line;
    }
  }
  if (buffer.length > 0) yield buffer;
}
