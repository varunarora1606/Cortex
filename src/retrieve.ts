import { COLLECTION, dbClient } from "./db";
import { embed } from "./embeddings";
import { mmr } from "./mmr";

interface ChunkPayload {
  content: string;
  source: string;
  id: string;
}

export type Hit = ChunkPayload & { score: number };

export async function retrieve(question: string, topK = 3) {
  const [queryVector] = await embed([question], "query");

  if (!queryVector) {
    throw new Error("Failed to generate query embedding.");
  }

  // Hybrid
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
    limit: topK,
    with_payload: true,
    with_vector: ["dense"],
  });

  // Step 2: Prepare candidates for MMR.
  const candidates = result.points.map((p) => {
    const payload = p.payload as unknown as ChunkPayload;

    const vectors = p.vector as unknown as Record<string, number[]> | undefined;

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

  // Step 3: Select relevant and diverse chunks.
  const selected = mmr(queryVector, candidates, topK, 0.7);

  // Step 4: Remove embeddings before returning to answer.ts.
  return selected.map(({ embedding, ...hit }) => hit);

  // // Vector
  //
  // const result = await dbClient.query(COLLECTION, {
  //   query: queryVector,
  //   using: "dense",
  //   limit: topK,
  //   with_payload: true,
  // });
}
