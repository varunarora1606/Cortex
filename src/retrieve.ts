import { COLLECTION, dbClient } from "./db";
import { embed } from "./embeddings";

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
  });

  // // Vector
  //
  // const result = await dbClient.query(COLLECTION, {
  //   query: queryVector,
  //   using: "dense",
  //   limit: topK,
  //   with_payload: true,
  // });

  return result.points.map((p) => {
    const payload = p.payload as unknown as ChunkPayload;

    return { ...payload, score: p.score };
  });
}
