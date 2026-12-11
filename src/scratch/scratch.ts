import { loadDocs } from "../ingestion/loader";

const docs = await loadDocs("data/enterprise-rag");

console.log("Total documents:", docs.length);

console.log(
  docs.slice(0, 3).map((doc) => ({
    documentId: doc.documentId,
    source: doc.source,
    sourceType: doc.sourceType,
    title: doc.title,
    contentLength: doc.content.length,
  }))
);