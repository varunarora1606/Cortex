import { readdir, readFile } from "node:fs/promises";

export type Doc = {
  source: string;
  content: string;
};

export async function loadDocs(dir: string): Promise<Doc[]> {
  const files = (await readdir(dir, {recursive: true})).filter((file) => file.endsWith(".md"));
  const docs = Promise.all(files.map(async (file) => {
    return {
      source: file,
      content: await readFile(`${dir}/${file}`, "utf-8"),
    };
  }));
  return docs;
}
