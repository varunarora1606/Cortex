export interface StageQuestion {
  question_id: string;
  question_type: string;
  question: string;
  source_types: string[];
  expected_doc_ids: string[];
}

const sources = new Set(["github", "confluence", "jira"]);

export function eligible(q: StageQuestion) {
  return q.expected_doc_ids.length > 0 && q.source_types.length > 0 &&
    q.source_types.every(source => sources.has(source));
}

// Match Cortex's document-level eval. Retain chunk order separately so
// duplicate chunks and evidence lost at a fixed chunk budget remain visible.
export function score(ids: string[], expected: string[]) {
  const gold = new Set(expected);
  if (!gold.size) throw new Error("Missing expected documents");
  if (ids.some(id => !id)) throw new Error("Missing documentId in Qdrant");
  const docs = [...new Set(ids)];
  const relevant = docs.slice(0, 10).map(id => gold.has(id));
  const first = relevant.indexOf(true);
  const found = relevant.filter(Boolean).length;
  const discount = (i: number) => 1 / Math.log2(i + 2);
  const dcg = relevant.reduce((sum, hit, i) => sum + (hit ? discount(i) : 0), 0);
  const ideal = Array.from({ length: Math.min(10, gold.size) },
    (_, i) => discount(i)).reduce((a, b) => a + b, 0);
  const count = (pool: string[]) => [...new Set(pool)].filter(id => gold.has(id)).length;
  return {
    hit1: Number(first === 0),
    hit5: Number(first >= 0 && first < 5),
    mrr10: first < 0 ? 0 : 1 / (first + 1),
    recall5: relevant.slice(0, 5).filter(Boolean).length / gold.size,
    recall10: found / gold.size,
    ndcg10: dcg / ideal,
    allFound10: Number(found === gold.size),
    chunkRecall10: count(ids.slice(0, 10)) / gold.size,
    poolRecall: count(ids) / gold.size,
    uniqueDocs: docs.length,
  };
}

export type Rankings = Record<string, string[]>;

export function diagnose(r: Rankings, expected: string[]) {
  const missing = (a: string[], b: string[]) =>
    [...new Set(expected)].filter(id => a.includes(id) && !b.includes(id));
  return {
    absentFromBoth: missing(expected, [...r.dense, ...r.bm25]),
    absentAfterFusion: missing([...r.dense, ...r.bm25], r.rrf),
    lostAtMMR: missing(r.rrf, r.mmr),
    gainedVsFirstTen: missing(r.mmr, r.rrf.slice(0, 10)),
    lostVsFirstTen: missing(r.rrf.slice(0, 10), r.mmr),
  };
}
