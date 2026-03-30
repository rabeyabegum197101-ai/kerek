/** SecureStore key ids (suffix after synapse_key_ prefix). */
export const SecretKeys = {
  openrouter: 'api.openrouter',
  groq: 'api.groq',
  anthropic: 'api.anthropic',
  gemini: 'api.gemini',
  xai: 'api.xai',
} as const;

export type SecretKeyId = (typeof SecretKeys)[keyof typeof SecretKeys];
