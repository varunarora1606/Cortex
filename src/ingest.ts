import { chunkDocs } from "./chunker";
import { initCollection } from "./db";
import { embed } from "./embeddings";
import { loadDocs } from "./loader";
import { clearIndex, saveIndex, StoredChunks } from "./store";

const docs = await loadDocs("docs");
const chunks = chunkDocs(docs);
console.log(`${docs.length} files → ${chunks.length} chunks`);

await initCollection()

const stored: StoredChunks[] = [];
const BATCH = 64;

for (let i = 0; i < chunks.length; i += BATCH) {
  const batch = chunks.slice(i, i + BATCH);
  const vector = await embed(batch.map((b) => b.content));
  if (i === 0) {
    console.log("Embedding dimensions:", vector[0].length);
  }
  batch.forEach((c, j) => stored.push({ ...c, embedding: vector[j] }));
  console.log(`embedded ${stored.length}/${chunks.length}`);
}

await clearIndex();
await saveIndex(stored);
console.log("saved to db");
