import { retrieve } from "../retrieval/retrieve";
import { devCases, holdout, original } from "./cases";

// npm run eval              -> dev set
// npm run eval -- --holdout -> held-out set
const useHoldout = process.argv.includes("--holdout");
const cases = useHoldout ? holdout : [...original, ...devCases];
console.log(`set: ${useHoldout ? "holdout" : "dev"} (${cases.length} cases)`);

const K = 5;
const headingOf = (content: string) =>
  content
    .split("\n")[0]
    .replace(/^#{1,6}\s+/, "")
    .trim();

let hit1 = 0,
  hit3 = 0,
  hitK = 0,
  rrSum = 0;

console.log("\n=== In-scope questions ===");
for (const c of cases) {
  const hits = await retrieve(c.q, K);
  const rank = hits.findIndex(
    (h) => h.source === c.source && c.headings.includes(headingOf(h.content)),
  );

  if (rank === 0) hit1++;
  if (rank >= 0 && rank < 3) hit3++;
  if (rank >= 0) {
    hitK++;
    rrSum += 1 / (rank + 1);
  }

  const mark = rank === 0 ? "✓" : rank > 0 ? `~${rank + 1}` : "✗";
  const top = hits[0];

  console.log(
    `${mark.padEnd(3)} top=${
      top
        ? `RRF=${top.score.toFixed(3)}, Rerank=${top.rerankScore.toFixed(3)}`
        : "no results"
    }  ${c.q}`,
  );
  if (rank !== 0) {
    console.log(`     expected: ${c.headings.join(" | ")}`);
    console.log(
      `     got: ${hits
        .slice(0, 3)
        .map(
          (h) =>
            `${h.source}:${headingOf(h.content)} (${h.rerankScore.toFixed(3)})`,
        )
        .join(", ")}`,
    );
  }
}

const n = cases.length;
console.log("\n=== Summary ===");
console.log(
  `hit@1: ${hit1}/${n}   hit@3: ${hit3}/${n}   hit@${K}: ${hitK}/${n}   MRR: ${(rrSum / n).toFixed(3)}`,
);
