import { Doc } from "./loader";
import { hashContent, Manifest } from "./manifest";

export type DocumentDiff = {
  added: Doc[];
  changed: Doc[];
  unchanged: Doc[];
  deleted: string[];
};

export function compareDocuments(docs: Doc[], manifest: Manifest): DocumentDiff {
    const diff: DocumentDiff = {
        added: [],
        changed: [],
        deleted: [],
        unchanged: []
    }

    const currentSources = new Set(docs.map(doc => doc.source))

    for (const doc of docs) {
        const currentHash = hashContent(doc.content)
        const previous = manifest[doc.source]

        if (!previous) {
            diff.added.push(doc)
        } else if (previous.hash != currentHash) {
            diff.changed.push(doc)
        } else {
            diff.unchanged.push(doc)
        }
    }

    for (const source of Object.keys(manifest)){
        if(!currentSources.has(source)) {
            diff.deleted.push(source)
        }
    }

    return diff
}
