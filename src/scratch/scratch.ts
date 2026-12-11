import { loadDocBatches } from "../ingestion/loader";

const start = performance.now();
let total = 0;

for await (const batch of loadDocBatches("data/enterprise-rag", 100)) {
  total += batch.length;
}

console.log("Total documents:", total);
console.log(
  `Loading time: ${((performance.now() - start) / 1000).toFixed(2)}s`,
);
