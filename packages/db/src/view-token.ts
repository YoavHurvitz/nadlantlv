import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

/** A bearer token for one family. The hash is what the store keeps. */
export function mintViewToken(): { token: string; hash: string } {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: hashViewToken(token) };
}

export function hashViewToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function viewTokenMatches(token: string, hash: string): boolean {
  if (!token || !/^[0-9a-f]{64}$/.test(hash)) return false;
  const actual = Buffer.from(hashViewToken(token), "hex");
  const expected = Buffer.from(hash, "hex");
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}
