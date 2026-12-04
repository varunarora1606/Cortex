import "dotenv/config";

interface RerankCandidate {
  content: string;
}

interface CohereRerankResponse {
  results: {
    index: number;
    relevance_score: number;
  }[];
}

export async function rerank<T extends RerankCandidate>(
  question: string,
  candidates: T[],
  topK: number,
): Promise<(T & { rerankScore: number })[]> {
  if (topK <= 0 || candidates.length === 0) {
    return [];
  }

  const apiKey = process.env.JINA_API_KEY;

  if (!apiKey) {
    throw new Error("Missing JINA_API_KEY");
  }

  const response = await fetch("https://api.jina.ai/v1/rerank", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "jina-reranker-v3.5",
      query: question,
      documents: candidates.map((candidate) => candidate.content),
      top_n: Math.min(topK, candidates.length),
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Cohere reranking failed: ${response.status} ${error}`);
  }

  const data = (await response.json()) as CohereRerankResponse;

  return data.results.map((result) => {
    const candidate = candidates[result.index];

    if (!candidate) {
      throw new Error(`Invalid candidate index: ${result.index}`);
    }

    return {
      ...candidate,
      rerankScore: result.relevance_score,
    };
  });
}