import { retrieve } from "./retrieve";

for (const q of [
  "How do I force keys onto the same slot in a cluster?",
  "only the part of the key inside curly braces is hashed",
]) {
  const hits = await retrieve(q, 3);
  console.log("\n" + q);
  hits.forEach((h) => console.log(h.score.toFixed(3), h.id, h.content.split("\n")[0]));
}