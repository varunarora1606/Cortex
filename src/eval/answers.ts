import { answer } from "../generation/answer";

const cases = [
  { q: "How does MongoDB sharding work?", refuse: true },
  { q: "What is the capital of France?", refuse: true },
  { q: "How do I train a neural network in Python?", refuse: true },
  { q: "What are hash tags?", refuse: false },
  { q: "How do I wait for several goroutines to finish?", refuse: false },
];

for (const c of cases) {
  const { text, hits } = await answer(c.q);
  const refused = text.replace(/’/g, "'").trim().startsWith("I don't know");
  const cited = [...text.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1]));
  const citationsOk =
    refused ||
    (cited.length > 0 && cited.every((n) => n >= 1 && n <= hits.length));
  console.log(refused === c.refuse && citationsOk ? "✓" : "✗", c.q);
}
