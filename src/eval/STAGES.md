# Retrieval stage evaluation

Run from the Cortex root with the indexed cortex collection and Ollama running.
The default command never calls Jina. It uses the same hybrid pool and MMR
selection as retrieve(), plus independent dense and BM25 probes at depth 20.
Those probes can differ from internal prefetch results on ties or index changes.

```sh
npm run eval:stages -- --type semantic
npm run eval:stages
npm run eval:stages -- --jina --limit 5
node --import tsx --test src/eval/stageMetrics.test.ts
```

The current JSONL has 178 eligible questions across GitHub, Confluence and
Jira. Source labels only select questions. Check the index for missing gold
documents before attributing misses to search quality.

Checkpoints live under storage/eval/stages/<run>/<dataset-hash>-<mode>/.
Repeat a command to resume. Use a fresh --run name after changing the index,
model or code. Avoid running two writers against the same checkpoint directory.
The report includes overall and per-type means and each question's ordered
document IDs, including duplicates. Failed requests are excluded from means
and make the run incomplete.

- Compare dense and bm25 with rrf at 20 chunks. Check absentFromBoth before
  attributing a miss to fusion. absentAfterFusion includes truncation to 20.
- Compare rrf10 with mmr at ten chunks. lostAtMMR includes the reduction from
  twenty to ten. lostVsFirstTen and gainedVsFirstTen isolate the difference
  against simple truncation.
- Compare mmrJina against mmr, and rrfJina against rrf10, using hit1, mrr10
  and recall5. Sorting the same ten chunks cannot improve full-pool recall.
  Jina mode sends questions and chunk text externally and uses up to two
  successful requests per question plus retries. It needs JINA_API_KEY.
- recall10 deduplicates before cutting to ten documents. chunkRecall10
  cuts to ten chunks first. poolRecall scores the entire stage. uniqueDocs
  counts distinct documents across the full stage. Scores are macro averages.
  These are retrieval metrics only. They do not measure generated answers.
