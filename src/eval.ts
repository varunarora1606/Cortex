import { retrieve } from "./retrieve";

type Case = { q: string; source: string; headings: string[] };

// headings = chunk headings that count as a correct answer (without the #'s)
const cases: Case[] = [
  // ---- redis.md ----
  { q: "What's the difference between RDB and AOF?", source: "redis.md", headings: ["RDB versus AOF"] },
  { q: "How does a Redis cluster decide which node holds a key?", source: "redis.md", headings: ["Redis Cluster"] },
  { q: "How do I stop losing data when the server restarts?", source: "redis.md", headings: ["Persistence", "AOF (append-only file)", "RDB versus AOF"] },
  { q: "What does appendfsync everysec do?", source: "redis.md", headings: ["AOF (append-only file)"] },
  { q: "How does a replica catch up after a brief disconnect?", source: "redis.md", headings: ["Partial resynchronization"] },
  { q: "What happens when Redis hits maxmemory?", source: "redis.md", headings: ["Eviction policies"] },
  { q: "What are hash tags?", source: "redis.md", headings: ["Redis Cluster"] },
  { q: "Why is Pub/Sub not durable?", source: "redis.md", headings: ["Pub/Sub"] },
  { q: "How do transactions work with WATCH?", source: "redis.md", headings: ["Transactions"] },
  { q: "Why does one slow command block every other client?", source: "redis.md", headings: ["Single-threaded command execution"] },
  { q: "What does the first byte of a RESP message mean?", source: "redis.md", headings: ["The RESP protocol"] },
  { q: "How can I count unique items using very little memory?", source: "redis.md", headings: ["Bitmaps, HyperLogLog, and geospatial"] },
  { q: "What does Sentinel do when the primary fails?", source: "redis.md", headings: ["Redis Sentinel"] },

  // ---- golang.md ----
  { q: "Why does my goroutine never exit?", source: "golang.md", headings: ["Common concurrency pitfalls"] },
  { q: "How do I check whether a map key exists?", source: "golang.md", headings: ["Maps"] },
  { q: "Why is my error not nil when I return a nil pointer?", source: "golang.md", headings: ["The nil interface gotcha"] },
  { q: "How do I wait for several goroutines to finish?", source: "golang.md", headings: ["The sync package"] },
  { q: "How do I cancel a long running operation?", source: "golang.md", headings: ["Context"] },
  { q: "How do I add a timeout to a channel receive?", source: "golang.md", headings: ["The select statement"] },
  { q: "How do I wrap and inspect errors?", source: "golang.md", headings: ["Error handling"] },
  { q: "What is escape analysis?", source: "golang.md", headings: ["Stack versus heap and escape analysis"] },
  { q: "What does a table-driven test look like?", source: "golang.md", headings: ["Testing"] },
  { q: "What does GOGC control?", source: "golang.md", headings: ["Garbage collection"] },
  { q: "What happens if two threads write the same variable?", source: "golang.md", headings: ["Common concurrency pitfalls"] },
];

const outOfScope = [
  "How does MongoDB sharding work?",
  "What is the capital of France?",
  "How do I train a neural network in Python?",
];

const K = 5;
const headingOf = (content: string) => content.split("\n")[0].replace(/^#{1,6}\s+/, "").trim();

let hit1 = 0, hit3 = 0, hitK = 0, rrSum = 0;
const correctScores: number[] = [];

console.log("\n=== In-scope questions ===");
for (const c of cases) {
  const hits = await retrieve(c.q, K);
  const rank = hits.findIndex(
    (h) => h.source === c.source && c.headings.includes(headingOf(h.content))
  );

  if (rank === 0) hit1++;
  if (rank >= 0 && rank < 3) hit3++;
  if (rank >= 0) {
    hitK++;
    rrSum += 1 / (rank + 1);
    correctScores.push(hits[rank].score);
  }

  const mark = rank === 0 ? "✓" : rank > 0 ? `~${rank + 1}` : "✗";
  console.log(`${mark.padEnd(3)} top=${hits[0].score.toFixed(3)}  ${c.q}`);
  if (rank !== 0) {
    console.log(`     expected: ${c.headings.join(" | ")}`);
    console.log(`     got:      ${hits.slice(0, 3).map((h) => `${h.source}:${headingOf(h.content)}`).join(", ")}`);
  }
}

console.log("\n=== Out-of-scope questions (should score low) ===");
const oosTop: number[] = [];
for (const q of outOfScope) {
  const [best] = await retrieve(q, 1);
  oosTop.push(best.score);
  console.log(`top=${best.score.toFixed(3)}  ${q}  → ${best.source}:${headingOf(best.content)}`);
}

const n = cases.length;
console.log("\n=== Summary ===");
console.log(`hit@1: ${hit1}/${n}   hit@3: ${hit3}/${n}   hit@${K}: ${hitK}/${n}   MRR: ${(rrSum / n).toFixed(3)}`);
console.log(`lowest score of a correct chunk: ${Math.min(...correctScores).toFixed(3)}`);
console.log(`highest top score for out-of-scope: ${Math.max(...oosTop).toFixed(3)}`);
console.log("A good similarity threshold sits between those two numbers (if there is a gap).");