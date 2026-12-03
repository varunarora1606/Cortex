import { chunkDocs } from "./chunker";
import { initCollection } from "./db";
import { compareDocuments } from "./documentDiff";
import { embed } from "./embeddings";
import { loadDocs } from "./loader";
import { hashContent, loadManifest, saveManifest } from "./manifest";
import { clearIndex, deleteBySource, saveIndex, StoredChunks } from "./store";

const docs = await loadDocs("docs");
const manifest = await loadManifest();

const diff = compareDocuments(docs, manifest);

console.log("Added:", diff.added.length);
console.log("Changed:", diff.changed.length);
console.log("Unchanged:", diff.unchanged.length);
console.log("Deleted:", diff.deleted.length);

await initCollection();

const docsToIndex = [...diff.added, ...diff.changed];
const chunks = chunkDocs(docsToIndex);
console.log(`${docsToIndex.length} files → ${chunks.length} chunks`);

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

// Remove old chunks belonging to changed or deleted documents.
const sourcesToDelete = [
  ...diff.changed.map((doc) => doc.source),
  ...diff.deleted,
];
await deleteBySource(sourcesToDelete);

// Insert new Chunks
await saveIndex(stored);

const newManifest = {...manifest}
for (const doc of docsToIndex) {
  newManifest[doc.source] = {
    hash: hashContent(doc.content),
    chunkIds: chunks.filter(chunk => chunk.source === doc.source).map(chunk => chunk.id),
    updatedAt: new Date().toISOString()
  }
}

for (const source of sourcesToDelete) {
  delete newManifest[source]
}

await saveManifest(newManifest)

console.log("Incremental ingestion complete.");
