import "server-only";
import { writeFile, mkdir } from "fs/promises";
import path from "path";

export type StoredFile = { url: string; provider: string; bytes: number; kind: string };
export type PutInput = { buffer: Buffer; filename: string; contentType: string };

export interface StorageDriver {
  put(input: PutInput): Promise<StoredFile>;
}

function kindFromType(contentType: string): string {
  if (contentType.startsWith("image/svg")) return "SVG";
  if (contentType.startsWith("image/")) return "IMAGE";
  if (contentType.startsWith("video/")) return "VIDEO";
  return "DOC";
}

/**
 * MOCK — the Vercel default. Records nothing to disk; returns a deterministic
 * placeholder URL derived from the filename so the UI has something to show and
 * the Media row is real. Swap STORAGE_DRIVER=cloudinary in prod for persistence.
 */
const mockDriver: StorageDriver = {
  async put({ buffer, filename, contentType }) {
    const seed = encodeURIComponent(filename.replace(/\.[^.]+$/, ""));
    return {
      url: `https://placehold.co/600x400?text=${seed}`,
      provider: "mock",
      bytes: buffer.length,
      kind: kindFromType(contentType),
    };
  },
};

/** LOCAL — writes to ./public/uploads. Dev only (Vercel FS is ephemeral). */
const localDriver: StorageDriver = {
  async put({ buffer, filename, contentType }) {
    const dir = process.env.UPLOAD_DIR || path.join(process.cwd(), "public", "uploads");
    await mkdir(dir, { recursive: true });
    const safe = `${Date.now()}-${filename.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    await writeFile(path.join(dir, safe), buffer);
    return {
      url: `/uploads/${safe}`,
      provider: "local",
      bytes: buffer.length,
      kind: kindFromType(contentType),
    };
  },
};

/** CLOUDINARY — stub; wire the SDK when CLOUDINARY_URL is set. Falls back to mock. */
const cloudinaryDriver: StorageDriver = {
  async put(input) {
    // TODO: integrate cloudinary SDK using process.env.CLOUDINARY_URL
    return mockDriver.put(input);
  },
};

const drivers: Record<string, StorageDriver> = {
  mock: mockDriver,
  local: localDriver,
  cloudinary: cloudinaryDriver,
};

export const storage: StorageDriver =
  drivers[(process.env.STORAGE_DRIVER || "mock").toLowerCase()] ?? mockDriver;
