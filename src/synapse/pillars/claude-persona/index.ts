/** PILLAR 8 — Claude persona + Grok-hybrid filter (implemented in engine/ResponseProcessor). */
export {
  buildSystemPrompt,
  processAssistantText,
  streamProcessChunk,
} from '../../engine/ResponseProcessor';
export type { ResponseProcessorOptions } from '../../engine/ResponseProcessor';
