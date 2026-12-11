import { chunkDocs } from "../ingestion/chunker";
import { initCollection } from "../vectorstore/qdrant";
import { compareDocuments } from "../ingestion/documentDiff";
import { embed } from "../embeddings/ollama";
import { loadDocs } from "../ingestion/loader";
import { hashContent, loadManifest, saveManifest } from "../ingestion/manifest";
import { deleteBySource, saveIndex, StoredChunks } from "../vectorstore/store";

export async function ingest() {
  const docs = await loadDocs("docs");
  const manifest = await loadManifest();

  const diff = compareDocuments(docs, manifest);

  console.log("Added:", diff.added.length);
  console.log("Changed:", diff.changed.length);
  console.log("Unchanged:", diff.unchanged.length);
  console.log("Deleted:", diff.deleted.length);

  await initCollection();

  const docsToIndex = [...diff.added, ...diff.changed];
  const chunks = await chunkDocs(docsToIndex);
  console.log(`${docsToIndex.length} files → ${chunks.length} chunks`);

  const stored: StoredChunks[] = [];
  const BATCH = 64;

  for (let i = 0; i < chunks.length; i += BATCH) {
    const batch = chunks.slice(i, i + BATCH);
    const vector = await embed(
      batch.map((b) => b.content),
      "document",
    );
    if (i === 0) {
      console.log("Embedding dimensions:", vector[0].length);
    }
    batch.forEach((c, j) => stored.push({ ...c, embedding: vector[j] }));
    console.log(`embedded ${stored.length}/${chunks.length}`);
  }

  // Remove chunks belonging to added(if any: for mid crash protection), changed or deleted documents.
  const sourcesToDelete = [
    ...docsToIndex.map((doc) => doc.source),
    ...diff.deleted,
  ];
  await deleteBySource(sourcesToDelete);

  // Insert new Chunks
  await saveIndex(stored);

  const newManifest = { ...manifest };
  for (const doc of docsToIndex) {
    newManifest[doc.source] = {
      hash: hashContent(doc.content),
      chunkIds: chunks
        .filter((chunk) => chunk.source === doc.source)
        .map((chunk) => chunk.id),
      updatedAt: new Date().toISOString(),
    };
  }

  for (const source of diff.deleted) {
    delete newManifest[source];
  }

  await saveManifest(newManifest);

  console.log("Incremental ingestion complete.");
}

await ingest()
