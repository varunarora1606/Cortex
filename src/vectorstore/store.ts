import { Chunk } from "../ingestion/chunker";
import { COLLECTION, dbClient } from "./qdrant";

export interface StoredChunks extends Chunk {
  embedding: number[];
}

export async function clearIndex(): Promise<void> {
  await dbClient.delete(COLLECTION, {
    filter: {},
    wait: true,
  });
}

export async function saveIndex(chunks: StoredChunks[]): Promise<void> {
  if (chunks.length === 0) return;

  await dbClient.upsert(COLLECTION, {
    wait: true,
    points: chunks.map((chunk) => ({
      id: crypto.randomUUID(),
      vector: {
        dense: chunk.embedding,
        bm25: {
          text: chunk.content,
          model: "qdrant/bm25",
        },
      },
      payload: {
        id: chunk.id,
        documentId: chunk.documentId,
        source: chunk.source,
        sourceType: chunk.sourceType,
        title: chunk.title,
        content: chunk.content,
      },
    })),
  });
}

export async function deleteBySource(
  sources: string[],
): Promise<void> {
  const BATCH_SIZE = 100;

  for (let i = 0; i < sources.length; i += BATCH_SIZE) {
    const batch = sources.slice(i, i + BATCH_SIZE);

    await dbClient.delete(COLLECTION, {
      wait: true,
      filter: {
        must: [
          {
            key: "source",
            match: {
              any: batch,
            },
          },
        ],
      },
    });
  }
}
