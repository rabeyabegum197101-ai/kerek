const MAX = 3;
const DECAY_MS = 120_000;

export interface CortexSuggestion {
  id: string;
  text: string;
  score: number;
  createdAt: number;
}

/** Max 3 suggestions; older entries decay and drop */
export class ProactiveCortex {
  private suggestions: CortexSuggestion[] = [];

  push(text: string, score = 1): void {
    const now = Date.now();
    this.suggestions = this.suggestions.filter((s) => now - s.createdAt < DECAY_MS);
    this.suggestions.push({
      id: `c-${now}-${Math.random().toString(36).slice(2, 6)}`,
      text,
      score,
      createdAt: now,
    });
    this.suggestions.sort((a, b) => b.score - a.score);
    this.suggestions = this.suggestions.slice(0, MAX);
  }

  snapshot(): CortexSuggestion[] {
    const now = Date.now();
    return this.suggestions
      .filter((s) => now - s.createdAt < DECAY_MS)
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX);
  }

  clear(): void {
    this.suggestions = [];
  }
}
