import { COLLECTION, dbClient } from "../vectorstore/qdrant";
import { embed } from "../embeddings/ollama";
import { maximalMarginalRelevance } from "@langchain/core/utils/math";
import { rerank } from "./rerank";
import { ChunkPayload } from "../vectorstore/store";

export type Hit = ChunkPayload & {
  score: number;
  rerankScore: number;
};

export interface Candidate extends ChunkPayload {
  score: number;
  embedding: number[];
}

export async function retrievePool(question: string) {
  const [queryVector] = await embed([question], "query");

  if (!queryVector) {
    throw new Error("Failed to generate query embedding.");
  }

  // Step 1: Dense + BM25 retrieval, followed by RRF fusion.
  const result = await dbClient.query(COLLECTION, {
    prefetch: [
      { query: queryVector, using: "dense", limit: 20 },
      {
        query: { text: question, model: "qdrant/bm25" },
        using: "bm25",
        limit: 20,
      },
    ],
    query: { fusion: "rrf" },
    limit: 20,
    with_payload: true,
    with_vector: ["dense"],
  });

  // Step 2: Prepare candidates for MMR.
  const candidates: Candidate[] = result.points.map((p) => {
    const payload = p.payload as unknown as ChunkPayload;

    const vectors = p.vector as Record<string, number[]> | undefined;

    const embedding = vectors?.dense;

    if (!embedding) {
      throw new Error(`Missing dense vector for chunk ${payload.id}`);
    }

    return {
      ...payload,
      score: p.score,
      embedding,
    };
  });

  // Step 3: Select up to 10 diverse candidates.
  const indices = candidates.length === 0 ? [] : maximalMarginalRelevance(
    queryVector,
    candidates.map((c) => c.embedding),
    0.7,
    Math.min(10, candidates.length),
  );
  const diverseCandidates = indices.map((i) => candidates[i]);

  return { queryVector, candidates, diverseCandidates };
}

export async function retrieve(question: string, topK = 3): Promise<Hit[]> {
  const { diverseCandidates } = await retrievePool(question);
  // Step 4: Rerank those candidates and keep the best topK.
  const reranked = await rerank(question, diverseCandidates, topK);

  // Step 5: Remove embeddings before returning results.
  return reranked.map(({ embedding, ...hit }) => hit);
}
