import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export type WaitlistJoinResult =
  { ok: true } | { ok: false; error: "missing_config" | "invalid_email" | "request_failed" };

/** Same check the approved landing script used. */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function supabaseUrl(): string | undefined {
  const value = process.env.SUPABASE_URL?.trim() || process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  return value || undefined;
}

function supabaseAnonKey(): string | undefined {
  const value =
    process.env.SUPABASE_ANON_KEY?.trim() || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  return value || undefined;
}

/** True when an anon insert can be attempted. Does not open a connection. */
export function waitlistConfigured(): boolean {
  return Boolean(supabaseUrl() && supabaseAnonKey());
}

function anonClient(): SupabaseClient | null {
  const url = supabaseUrl();
  const key = supabaseAnonKey();
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/**
 * Insert one waitlist row as the anon role so the RLS insert policy applies.
 * Uses the same Supabase client factory as the job store. Never throws:
 * missing keys and request failures come back as a result.
 */
export async function joinWaitlist(input: {
  email: string;
  name?: string | null;
}): Promise<WaitlistJoinResult> {
  const email = input.email.trim().toLowerCase();
  const trimmedName = input.name?.trim() ?? "";
  const name = trimmedName ? trimmedName.slice(0, 200) : null;

  if (!EMAIL.test(email) || email.length > 320) {
    return { ok: false, error: "invalid_email" };
  }

  const client = anonClient();
  if (!client) return { ok: false, error: "missing_config" };

  try {
    const { error } = await client.from("waitlist").insert({ email, name });
    if (!error || error.code === "23505") return { ok: true };
    return { ok: false, error: "request_failed" };
  } catch {
    return { ok: false, error: "request_failed" };
  }
}
