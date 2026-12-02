import { QdrantClient } from "@qdrant/js-client-rest";

export const dbClient = new QdrantClient({
  url: "http://localhost:6333",
});

export const COLLECTION = "cortex";

export async function initCollection() {
  const exists = await dbClient.collectionExists(COLLECTION);

  if (!exists.exists) {
    await dbClient.createCollection(COLLECTION, {
      vectors: {
        size: 768,
        distance: "Cosine",
      },
    });
    console.log("Created Cortex collection");
  } else {
    console.log("Cortex collection already exists");
  }
}
