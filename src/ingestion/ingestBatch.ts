import { Chunk, chunkDocs } from "../ingestion/chunker";
import { embed } from "../embeddings/ollama";
import { deleteBySource, saveIndex, StoredChunks } from "../vectorstore/store";
import { Doc } from "./loader";

export async function ingestBatch(docs: Doc[]): Promise<Chunk[]> {
  const chunks = await chunkDocs(docs);

  const EMBEDDING_BATCH = 64;

  await deleteBySource(docs.map((doc) => doc.source));

  for (let i = 0; i < chunks.length; i += EMBEDDING_BATCH) {
    const batch = chunks.slice(i, i + EMBEDDING_BATCH);

    const vectors = await embed(
      batch.map((chunk) => chunk.content),
      "document",
    );

    if (
      vectors.length !== batch.length ||
      vectors.some((vector) => vector.length !== 768)
    ) {
      throw new Error("Invalid embedding response");
    }

    const stored: StoredChunks[] = batch.map((chunk, idx) => ({
      ...chunk,
      embedding: vectors[idx],
    }));

    await saveIndex(stored);

    console.log(`Indexed ${i + batch.length}/${chunks.length} chunks`);
  }

  return chunks;
}
