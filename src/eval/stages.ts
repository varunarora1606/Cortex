import { readFile, writeFile, mkdir, rename } from "node:fs/promises";
import { parseArgs } from "node:util";
import { setTimeout as sleep } from "node:timers/promises";
import { createHash } from "node:crypto";
import { COLLECTION, dbClient } from "../vectorstore/qdrant";
import { retrievePool, type Candidate } from "../retrieval/retrieve";
import { rerank } from "../retrieval/rerank";
import { diagnose, eligible, score, type Rankings, type StageQuestion } from "./stageMetrics";

const { values } = parseArgs({ options: {
  jina: { type: "boolean" }, limit: { type: "string" },
  type: { type: "string" }, run: { type: "string", default: "baseline" },
}});
const run = values.run ?? "baseline";
if (!/^[a-zA-Z0-9_-]+$/.test(run)) throw new Error("Invalid run name");
const limit = Number(values.limit ?? Number.MAX_SAFE_INTEGER);
if (!Number.isSafeInteger(limit) || limit < 1) throw new Error("Invalid limit");
const input = await readFile(new URL("./questions.jsonl", import.meta.url), "utf8");
const questions = input.split(/\r?\n/).filter(line => line.trim())
  .map(line => JSON.parse(line) as StageQuestion)
  .filter(eligible).filter(q => !values.type || q.question_type === values.type)
  .slice(0, limit);
if (!questions.length) throw new Error("No eligible questions");
if (values.jina && !process.env.JINA_API_KEY) throw new Error("Missing JINA_API_KEY");

const hash = createHash("sha256").update(input).digest("hex").slice(0, 12);
const dir = "storage/eval/stages/" + run + "/" + hash + (values.jina ? "-jina" : "-local");
await mkdir(dir, { recursive: true });
console.log("Questions:", questions.length, "Checkpoints:", dir);

async function save(path: string, data: unknown) {
  await writeFile(path + ".tmp", JSON.stringify(data, null, 2));
  await rename(path + ".tmp", path);
}

let nextRequest = 0;
async function rank(question: string, pool: Candidate[]) {
  for (let attempt = 0; ; attempt++) {
    await sleep(Math.max(0, nextRequest - Date.now()));
    nextRequest = Date.now() + 3500;
    try {
      return (await rerank(question, pool, 10)).map(c => c.documentId);
    } catch (error) {
      if (attempt >= 3 || !/Reranking failed: 429\b/.test(String(error))) throw error;
      console.warn("Jina 429. Waiting 61 seconds before retrying.");
      await sleep(61000);
    }
  }
}

async function evaluate(q: StageQuestion) {
  if (!/^qst_[0-9]+$/.test(q.question_id)) throw new Error("Unexpected question ID");
  const path = dir + "/" + q.question_id + ".json";
  let ranks: Rankings = {};
  try {
    ranks = JSON.parse(await readFile(path, "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }

  if (!ranks.mmr || (values.jina && (!ranks.rrfJina || !ranks.mmrJina))) {
    const { queryVector, candidates, diverseCandidates } = await retrievePool(q.question);
    const common = { limit: 20, with_payload: ["documentId"], with_vector: false };
    const [dense, sparse] = await Promise.all([
      dbClient.query(COLLECTION, { ...common, query: queryVector, using: "dense" }),
      dbClient.query(COLLECTION, {
        ...common, query: { text: q.question, model: "qdrant/bm25" }, using: "bm25",
      }),
    ]);
    const ids = (res: typeof dense) => res.points.map(p => {
      const id = p.payload?.documentId;
      if (typeof id !== "string" || !id) throw new Error("Missing documentId");
      return id;
    });
    const rrf = candidates.map(c => c.documentId);
    ranks = {
      dense: ids(dense), bm25: ids(sparse), rrf, rrf10: rrf.slice(0, 10),
      mmr: diverseCandidates.map(c => c.documentId),
    };
    if (values.jina) {
      // Equal budget of ten input chunks for both arms.
      ranks.mmrJina = await rank(q.question, diverseCandidates);
      ranks.rrfJina = await rank(q.question, candidates.slice(0, 10));
    }
    for (const ids of Object.values(ranks)) score(ids, q.expected_doc_ids);
    await save(path, ranks);
  }
  return {
    id: q.question_id, type: q.question_type, sources: q.source_types,
    expected: q.expected_doc_ids, ranks, losses: diagnose(ranks, q.expected_doc_ids),
  };
}

const rows: Awaited<ReturnType<typeof evaluate>>[] = [];
const failures: string[] = [];
for (const q of questions) {
  try {
    rows.push(await evaluate(q));
    console.log(rows.length + "/" + questions.length, q.question_id);
  } catch (error) {
    failures.push(q.question_id);
    console.error(q.question_id, error);
    if (/429|401|403/.test(String(error))) break;
  }
}
if (!rows.length) throw new Error("No successful evaluations");

function summarize(group: typeof rows) {
  return Object.keys(group[0].ranks).map(stage => {
    const scores = group.map(row => score(row.ranks[stage], row.expected));
    const keys = Object.keys(scores[0]) as (keyof ReturnType<typeof score>)[];
    const averages = keys.map(key => [
      key, Number((scores.reduce((sum, s) => sum + s[key], 0) / group.length).toFixed(4)),
    ]);
    return { stage, n: group.length, ...Object.fromEntries(averages) };
  });
}
const overall = summarize(rows);
const byType = Object.fromEntries([...new Set(rows.map(r => r.type))].map(type =>
  [type, summarize(rows.filter(r => r.type === type))]));
const complete = rows.length === questions.length;
const report = dir + "/report-" + (values.type || "all") + "-" + questions.length + ".json";
await save(report, { complete, requested: questions.length, failures, overall, byType, rows });
console.table(overall);
console.log(report);
if (!complete) {
  console.warn("Incomplete run. Repeat the same command to resume.");
  process.exitCode = 1;
}
