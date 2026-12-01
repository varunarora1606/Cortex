import { Chunk } from "./chunker";
import { mkdir, readFile, writeFile } from "node:fs/promises";

export interface StoredChunks extends Chunk {
  embedding: number[];
}

const PATH = "storage/index.json";

export async function saveIndex(chunks: StoredChunks[]): Promise<void> {
  await mkdir("storage", { recursive: true });
  await writeFile(PATH, JSON.stringify(chunks), "utf-8");
}

export async function loadIndex(): Promise<StoredChunks[]> {
  try {
    return JSON.parse(await readFile(PATH, "utf-8"));
  } catch (e: any) {
    if (e.code === "ENOENT") return [];
    throw e;
  }
}
