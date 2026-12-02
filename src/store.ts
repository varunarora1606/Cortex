import { Chunk } from "./chunker";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { COLLECTION, dbClient } from "./db";

export interface StoredChunks extends Chunk {
  embedding: number[];
}

const PATH = "storage/index.json";

export async function clearIndex() {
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
      vector: chunk.embedding,
      payload: {
        source: chunk.source,
        content: chunk.content,
        id: chunk.id,
      },
    })),
  });
}

// export async function loadIndex(): Promise<StoredChunks[]> {
//   try {
//     return JSON.parse(await readFile(PATH, "utf-8"));
//   } catch (e: any) {
//     if (e.code === "ENOENT") return [];
//     throw e;
//   }
// }
