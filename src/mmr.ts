type Candidate = {
  id: string;
  source: string;
  content: string;
  score: number;
  embedding: number[];
};

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error("Embedding dimensions do not match.");
  }

  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    dot += a[i]! * b[i]!;
    normA += a[i]! * a[i]!;
    normB += b[i]! * b[i]!;
  }

  if (normA === 0 || normB === 0) return 0;

  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export function mmr(
  queryEmbedding: number[],
  candidates: Candidate[],
  topK = 3,
  lambda = 0.7,
): Candidate[] {
  if (topK <= 0 || candidates.length === 0) return [];

  if (lambda < 0 || lambda > 1) {
    throw new Error("Lambda must be between 0 and 1.");
  }

  const selected: Candidate[] = [];
  const remaining = [...candidates];

  while (selected.length < topK && remaining.length > 0) {
    let bestIndex = -1;
    let bestScore = -Infinity;

    for (let i = 0; i < remaining.length; i++) {
      const candidate = remaining[i]!;

      // Relevance to the original query
      const relevance = cosineSimilarity(queryEmbedding, candidate.embedding);

      // Maximum similarity to any already selected chunk
      const redundancy =
        selected.length === 0
          ? 0
          : Math.max(
              ...selected.map((chosen) =>
                cosineSimilarity(candidate.embedding, chosen.embedding),
              ),
            );

      const mmrScore = lambda * relevance - (1 - lambda) * redundancy;

      if (mmrScore > bestScore) {
        bestScore = mmrScore;
        bestIndex = i;
      }
    }

    const [chosen] = remaining.splice(bestIndex, 1);

    if (chosen) selected.push(chosen);
  }

  return selected;
}
