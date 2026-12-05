import { answer } from "../generation/answer";

const question = process.argv.slice(2).join(" ");
console.log(question);
if (!question) {
  console.log('Usage: npm run ask "your question"');
  process.exit(1);
}

const { text, hits } = await answer(question);

console.log(
  "\nRetrieved:",
  hits
    .map(
      (h) =>
        `${h.id} (RRF: ${h.score.toFixed(3)}, Rerank: ${h.rerankScore.toFixed(3)})`,
    )
    .join(", "),
);
console.log("\nAnswer:\n" + text);
