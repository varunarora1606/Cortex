import { Chunk } from "../ingestion/chunker";
import { mkdir, readFile, writeFile } from "node:fs/promises";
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
          model: "qdrant/bm25"
        }
      },
      payload: {
        source: chunk.source,
        content: chunk.content,
        id: chunk.id,
      },
    })),
  });
}

export async function deleteBySource(sources: string[]): Promise<void> {
  for (const source of sources) {
    await dbClient.delete(COLLECTION, {
      wait: true,
      filter: {
        must: [{ key: "source", match: { value: source } }],
      },
    });
  }
}