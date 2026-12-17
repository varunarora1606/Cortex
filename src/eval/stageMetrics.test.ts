import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { diagnose, eligible, score, type StageQuestion } from "./stageMetrics";

test("three-source benchmark snapshot excludes mixed and unlabeled cases", async () => {
  const raw = await readFile(new URL("./questions.jsonl", import.meta.url), "utf8");
  const qs = raw.trim().split("\n").map(s => JSON.parse(s) as StageQuestion).filter(eligible);
  assert.equal(qs.length, 178);
  assert.equal(new Set(qs.flatMap(q => q.expected_doc_ids)).size, 279);
  assert.equal(qs.filter(q => q.question_type === "semantic").length, 52);
});

test("duplicate chunks consume budget but do not inflate document recall", () => {
  const s = score([...Array(10).fill("a"), "b"], ["b", "c"]);
  assert.equal(s.chunkRecall10, 0);
  assert.equal(s.recall10, 0.5);
  assert.equal(s.mrr10, 0.5);
  assert.equal(s.allFound10, 0);
  assert.equal(score([], ["a"]).ndcg10, 0);
  assert.equal(score(["a", "b"], ["a", "b"]).ndcg10, 1);
});

test("trace losses and distinguish MMR gains vs truncation", () => {
  const diff = diagnose({
    dense: ["a", "b"], bm25: ["c"],
    rrf: [...Array(10).fill("a"), "b"], mmr: ["b"],
  }, ["a", "b", "c", "d"]);
  assert.deepEqual(diff, {
    absentFromBoth: ["d"], absentAfterFusion: ["c"], lostAtMMR: ["a"],
    gainedVsFirstTen: ["b"], lostVsFirstTen: ["a"],
  });
});
