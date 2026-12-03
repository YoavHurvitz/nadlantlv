import assert from "node:assert/strict";
import test from "node:test";

import { createSecretCache } from "../../../supabase/functions/_shared/secrets.ts";

test("env wins, vault fills the whitelist, and one request caches the lookup", async () => {
  const calls: string[] = [];
  const lookup = createSecretCache({
    env: (key) => (key === "FAL_KEY" ? "from-env" : undefined),
    vault: async (name) => {
      calls.push(name);
      if (name === "fj_dispatch_secret") return "from-vault";
      return "";
    },
  });

  assert.equal(await lookup("FAL_KEY"), "from-env");
  assert.equal(await lookup("FJ_DISPATCH_SECRET"), "from-vault");
  assert.equal(await lookup("FJ_DISPATCH_SECRET"), "from-vault");
  assert.equal(await lookup("OPENALEX_API_KEY"), "");
  assert.deepEqual(calls, ["fj_dispatch_secret"]);
});
