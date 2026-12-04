import { COLLECTION, dbClient } from "./db";
import { embed } from "./embeddings";

interface ChunkPayload {
  content: string;
  source: string;
  id: string;
}

export async function retrieve(question: string, topK = 3) {
  const [queryVector] = await embed([question], "query");

  if (!queryVector) {
    throw new Error("Failed to generate query embedding.");
  }

  const result = await dbClient.query(COLLECTION, {
    query: queryVector,
    limit: topK,
    with_payload: true,
  });

  return result.points.map(p => {
    const payload = p.payload as unknown as ChunkPayload

    return {...payload, score: p.score}
  });
}
