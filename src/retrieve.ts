import { cosine, embed } from "./embeddings";
import { loadIndex } from "./store";

export async function retrieve(question: string, topK = 3) {
  const index = await loadIndex();
  if (index.length === 0) {
    throw new Error("Index is empty. Run `npm run ingest` first.");
  }

  const [q] = await embed([question]);

  return index
    .map((c) => ({ ...c, score: cosine(q, c.embedding) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK)
    // .filter((c) => c.score > 0.5);
}
