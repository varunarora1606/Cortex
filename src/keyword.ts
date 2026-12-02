const STOP = new Set([
  "the", "a", "an", "and", "or", "of", "to", "in", "is", "it", "for", "on", "with",
  "as", "by", "at", "do", "does", "how", "what", "why", "my", "i", "are", "be", "can",
  "that", "this", "from", "when", "if", "only", "part",
]);

export function tokenize(text: string): string[] {
  const words = text.toLowerCase().match(/[a-z0-9_]+/g) ?? [];
  return words.filter((w) => !STOP.has(w));
}