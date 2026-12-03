import { loadDocs } from "./loader.js";
import { loadManifest } from "./manifest.js";
import { compareDocuments } from "./documentDiff.js";

const docs = await loadDocs("./docs");
const manifest = await loadManifest();

const diff = compareDocuments(docs, manifest);

console.log("Added:", diff.added.map((d) => d.source));
console.log("Changed:", diff.changed.map((d) => d.source));
console.log("Unchanged:", diff.unchanged.map((d) => d.source));
console.log("Deleted:", diff.deleted);