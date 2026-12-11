import { DirectoryLoader } from "@langchain/classic/document_loaders/fs/directory";
import { TextLoader } from "@langchain/classic/document_loaders/fs/text";
import { basename, relative, resolve } from "node:path";

export type SourceType = "github" | "slack";

export type Doc = {
  documentId: string;
  source: string;
  sourceType: SourceType;
  title: string;
  content: string;
};

export async function loadDocs(dir: string): Promise<Doc[]> {
  const root = resolve(dir);

  const loader = new DirectoryLoader(root, {
    ".txt": (path) => new TextLoader(path),
    ".md": (path) => new TextLoader(path),
  });

  const documents = await loader.load();

  return documents.map((doc) => {
    const source = relative(root, resolve(doc.metadata.source)).replaceAll(
      "\\",
      "/",
    );

    const filename = basename(source);
    const documentId =
      filename.match(/^dsid_[a-f0-9]+(?=_|\.|$)/i)?.[0] ?? source;

    const sourceType = source.split("/")[0];

    if (sourceType !== "github" && sourceType !== "slack") {
      throw new Error(`Unsupported source type: ${sourceType}`);
    }

    const title =
      doc.pageContent
        .split("\n")
        .find((line) => line.trim())
        ?.trim()
        .replace(/^#{1,6}\s+/, "") || filename;

    return {
      documentId,
      source,
      sourceType,
      title,
      content: doc.pageContent,
    };
  });
}

// export async function loadDocs(dir: string): Promise<Doc[]> {
//   const files = (await readdir(dir, {recursive: true})).filter((file) => file.endsWith(".md"));
//   const docs = Promise.all(files.map(async (file) => {
//     return {
//       source: file,
//       content: await readFile(`${dir}/${file}`, "utf-8"),
//     };
//   }));
//   return docs;
// }
