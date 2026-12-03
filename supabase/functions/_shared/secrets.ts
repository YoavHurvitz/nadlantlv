/** Env wins. Vault is the fallback. The map lives for one request, not the isolate. */

export const VAULT_SECRET_NAMES = {
  FJ_DISPATCH_SECRET: "fj_dispatch_secret",
  FAL_KEY: "fal_key",
  EUROPEANA_API_KEY: "europeana_api_key",
} as const;

export type SecretLookup = (key: string) => Promise<string>;

export function createSecretCache(deps: {
  env: (key: string) => string | undefined;
  vault: (vaultName: string) => Promise<string>;
}): SecretLookup {
  const cache = new Map<string, string>();
  return async (key) => {
    const fromEnv = deps.env(key)?.trim() ?? "";
    if (fromEnv) return fromEnv;
    const cached = cache.get(key);
    if (cached !== undefined) return cached;
    const vaultName = VAULT_SECRET_NAMES[key as keyof typeof VAULT_SECRET_NAMES];
    if (!vaultName) {
      cache.set(key, "");
      return "";
    }
    const value = (await deps.vault(vaultName)).trim();
    cache.set(key, value);
    return value;
  };
}
