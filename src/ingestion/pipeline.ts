import { initCollection } from "../vectorstore/qdrant";
import { ingestBatch } from "./ingestBatch";

import { Doc, loadDocBatches } from "../ingestion/loader";
import { hashContent, loadManifest, saveManifest } from "../ingestion/manifest";
import { deleteBySource } from "../vectorstore/store";

export async function ingest() {
  const start = performance.now();

  const manifest = await loadManifest();
  const seenSources = new Set<string>();
  const stats = {
    added: 0,
    changed: 0,
    unchanged: 0,
    deleted: 0,
  };

  await initCollection();

  for await (const batch of loadDocBatches("data/enterprise-rag", 64)) {
    const docsToIndex: Doc[] = [];

    for (const doc of batch) {
      seenSources.add(doc.source);

      const hash = hashContent(doc.content);
      const previous = manifest[doc.source];

      if (!previous) {
        stats.added++;
        docsToIndex.push(doc);
      } else if (previous.hash != hash) {
        stats.changed++;
        docsToIndex.push(doc);
      } else {
        stats.unchanged++;
      }
    }

    if (docsToIndex.length == 0) continue;

    const chunks = await ingestBatch(docsToIndex);

    for (const doc of docsToIndex) {
      manifest[doc.source] = {
        hash: hashContent(doc.content),
        chunkIds: [],
        updatedAt: new Date().toISOString(),
      };
    }

    for (const chunk of chunks) {
      manifest[chunk.source].chunkIds.push(chunk.id);
    }

    await saveManifest(manifest);
  }

  const deleted = Object.keys(manifest).filter(
    (source) => !seenSources.has(source),
  );

  await deleteBySource(deleted);

  for (const source of deleted) {
    delete manifest[source];
  }

  await saveManifest(manifest);

  console.log(stats);
  console.log(
    `Ingestion completed in ${((performance.now() - start) / 1000).toFixed(
      2,
    )}s`,
  );
}

await ingest();
