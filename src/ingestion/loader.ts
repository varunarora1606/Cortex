import { readdir } from "node:fs/promises";
import { TextLoader } from "@langchain/classic/document_loaders/fs/text";
import { basename, resolve, relative } from "node:path";

export type SourceType = "github" | "slack" | "confluence" | "jira";

export type Doc = {
  documentId: string;
  source: string;
  sourceType: SourceType;
  title: string;
  content: string;
};

export async function* loadDocBatches(
  dir: string,
  batchSize = 64,
): AsyncGenerator<Doc[]> {
  if (!Number.isInteger(batchSize) || batchSize <= 0) {
    throw new Error("Batch size must be a positive integer");
  }

  const root = resolve(dir);

  const files = (
    await readdir(root, {
      recursive: true,
      withFileTypes: true,
    })
  ).filter((file) => file.isFile() && /\.(txt|md)$/i.test(file.name));

  console.log(`Found ${files.length} files`);

  let processed = 0;

  for (let i = 0; i < files.length; i += batchSize) {
    const batch = files.slice(i, i + batchSize);

    const loaded = await Promise.all(
      batch.map(async (file): Promise<Doc> => {
        const fullPath = resolve(file.parentPath, file.name);

        const [doc] = await new TextLoader(fullPath).load();

        const source = relative(root, fullPath).replaceAll("\\", "/");

        const filename = basename(source);

        const documentId =
          filename.match(/^dsid_[a-f0-9]+(?=_|\.|$)/i)?.[0] ?? source;

        const sourceType = source.split("/")[0];

        if (
          sourceType !== "github" &&
          sourceType !== "slack" &&
          sourceType !== "confluence" &&
          sourceType !== "jira"
        ) {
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
      }),
    );

    processed += loaded.length;

    console.log(`Loaded ${processed}/${files.length}`);

    yield loaded;
  }
}
