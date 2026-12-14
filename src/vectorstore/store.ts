import { Chunk } from "../ingestion/chunker";
import { COLLECTION, dbClient } from "./qdrant";
import { v5 as uuidv5 } from "uuid";

export interface StoredChunks extends Chunk {
  embedding: number[];
}

export interface ChunkPayload {
  id: string;
  documentId: string;
  source: string;
  sourceType:string;
  title: string;
  content: string;
}

const CHUNK_NAMESPACE = uuidv5(
  "cortex-vector-chunks",
  uuidv5.DNS,
);

function getPointId(chunk: Chunk): string {
  return uuidv5(
    chunk.id,
    CHUNK_NAMESPACE
  )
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
      id: getPointId(chunk),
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
  const DELETE_BATCH = 256;

  for (let i = 0; i < sources.length; i += DELETE_BATCH) {
    const batch = sources.slice(i, i + DELETE_BATCH);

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
