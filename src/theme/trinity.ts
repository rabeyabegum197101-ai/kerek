/**
 * THE VOID MANIFESTO — Trinity color architecture (strict).
 * Cyber Emerald | Deep Obsidian | Electric Blue
 */
export const Trinity = {
  cyberEmerald: '#00FF41',
  deepObsidian: '#0B0B0B',
  electricBlue: '#00CCFF',
} as const;

export const TrinityGradient = {
  /** Permitted gradient only — active connections, progress, living system */
  css: 'linear-gradient(135deg, #00FF41 0%, #00CCFF 100%)',
  /** React Native: use LinearGradient with these stops */
  stops: ['#00FF41', '#00CCFF'] as const,
  start: { x: 0, y: 0 },
  end: { x: 1, y: 1 },
} as const;

export const Text = {
  primary: 'rgba(255, 255, 255, 0.9)',
  muted: 'rgba(255, 255, 255, 0.55)',
  entityAccent: Trinity.cyberEmerald,
} as const;

export const Glass = {
  background: 'rgba(11, 11, 11, 0.85)',
  border: 'rgba(0, 255, 65, 0.2)',
  blur: 12,
  activeGlow: 'rgba(0, 255, 65, 0.4)',
} as const;

export const Typography = {
  primary: 'Inter_400Regular',
  primaryMedium: 'Inter_500Medium',
  mono: 'JetBrainsMono_400Regular',
} as const;
