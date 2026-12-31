import { createHash } from "node:crypto";
import { CompactEncrypt, compactDecrypt } from "jose";
import type { Ranked } from "./learning";
import { preview, type Result } from "./shortlist";
import { FREE } from "./plan";

// The guest can unlock a saved list without running the search again or storing
// their shortlist on our servers. Only the server can expand a sealed row.
function key() {
  if (!process.env.AUTH_SECRET) throw new Error("Missing server key");
  return createHash("sha256").update("nest:result:v1:").update(process.env.AUTH_SECRET).digest();
}

export async function protectRows(rows: Ranked[], prior: number): Promise<Result[]> {
  return Promise.all(rows.map(async (row, i) => {
    if (i + prior < FREE.results) return row;
    const sealed = await new CompactEncrypt(Buffer.from(JSON.stringify(row)))
      .setProtectedHeader({ alg: "dir", enc: "A256GCM" }).encrypt(key());
    return preview(row, crypto.randomUUID(), sealed);
  }));
}

export async function openRow(sealed: string): Promise<Ranked> {
  const { plaintext } = await compactDecrypt(sealed, key(), { keyManagementAlgorithms: ["dir"], contentEncryptionAlgorithms: ["A256GCM"] });
  return JSON.parse(Buffer.from(plaintext).toString());
}
