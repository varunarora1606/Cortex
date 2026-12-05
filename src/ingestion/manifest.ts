import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export interface ManifestEntry {
  hash: string;
  chunkIds: string[];
  updatedAt: string;
}

export type Manifest = Record<string, ManifestEntry>;

const MANIFEST_PATH = path.resolve("storage", "manifest.json");

export function hashContent(content: string): string {
  return createHash("sha256").update(content).digest("hex");
}

export async function loadManifest(): Promise<Manifest> {
  try {
    const data = await readFile(MANIFEST_PATH, "utf-8");
    return JSON.parse(data) as Manifest;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return {};
    }

    throw error;
  }
}

export async function saveManifest(manifest: Manifest): Promise<void> {
  await mkdir(path.dirname(MANIFEST_PATH), { recursive: true });

  await writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2), "utf-8");
}
