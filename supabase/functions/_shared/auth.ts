import type { SecretLookup } from "./secrets.ts";

/** Shared dispatch secret. The service role stays on the server; this header is not a user session. */
export async function authorized(req: Request, lookup: SecretLookup): Promise<boolean> {
  const secret = (await lookup("FJ_DISPATCH_SECRET")).trim();
  if (!secret) return false;
  const header = req.headers.get("x-fj-dispatch") ?? "";
  const token = new URL(req.url).searchParams.get("token") ?? "";
  return same(header, secret) || same(token, secret);
}

function same(left: string, right: string): boolean {
  if (left.length !== right.length || left.length === 0) return false;
  let mismatch = 0;
  for (let index = 0; index < left.length; index += 1) {
    mismatch |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return mismatch === 0;
}
