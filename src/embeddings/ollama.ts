const OLLAMA = "http://localhost:11434";

export async function embed(
  texts: string[],
  kind: "document" | "query",
): Promise<number[][]> {
  const res = await fetch(`${OLLAMA}/api/embed`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "nomic-embed-text",
      input: texts.map((t) => `search_${kind}: ${t}`),
    }),
  });
  if (!res.ok)
    throw new Error(`Ollama error ${res.status}: ${await res.text()}`);
  const data = (await res.json()) as { embeddings: number[][] };
  return data.embeddings;
}
