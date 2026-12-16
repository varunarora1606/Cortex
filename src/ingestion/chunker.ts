import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { Doc } from "./loader";

export type Chunk = {
  id: string;
  documentId: string;
  source: string;
  sourceType: string;
  title: string;
  content: string;
};

export async function chunkDocs(
  docs: Doc[],
  maxSize = 1500,
  overLap = 200,
): Promise<Chunk[]> {
  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: maxSize,
    chunkOverlap: overLap,
  });

  const chunks: Chunk[] = [];

  for (const doc of docs) {
    const pieces = await splitter.splitText(doc.content);

    pieces.forEach((piece, idx) => {
      chunks.push({
        id: `${doc.source}#${idx}`,
        documentId: doc.documentId,
        source: doc.source,
        sourceType: doc.sourceType,
        title: doc.title,
        content: piece,
      });
    });
  }

  return chunks;
}

// export function chunkDocs(docs: Doc[], maxSize = 1000): Chunk[] {
//   const chunks: Chunk[] = [];
//   for (const doc of docs) {
//     let n = 0;
//     // split right before each heading line
//     const sections = doc.content.split(/\n(?=#{1,6}\s)/);

//     for (const section of sections) {
//       const lines = section.split("\n");
//       const hasHeading = /^#{1,6}\s/.test(lines[0]);
//       const heading = hasHeading ? lines[0] : "";
//       const body = hasHeading ? lines.slice(1).join("\n") : section;

//       for (const piece of packParagraphs(body, maxSize)) {
//         chunks.push({
//           id: `${doc.source}#${n++}`,
//           source: doc.source,
//           content: heading ? `${heading}\n\n${piece}` : piece,
//         });
//       }
//     }
//   }
//   return chunks;
// }

// // merge paragraphs into pieces no longer than maxSize
// function packParagraphs(text: string, maxSize: number): string[] {
//   const pieces: string[] = [];
//   let buf = "";

//   const paragraphs = text
//     .split(/\n\s*\n/)
//     .map((p) => p.trim())
//     .filter(Boolean);

//   for (const para of paragraphs) {
//     const candidate = buf ? `${buf}\n\n${para}` : para;

//     if (candidate.length > maxSize && buf) {
//       pieces.push(buf);
//       buf = para;
//     } else {
//       buf = candidate;
//     }
//   }

//   if (buf) pieces.push(buf);

//   return pieces;
// }
