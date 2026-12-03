/** Email, or a phone stored as E.164. Nothing is sent to a provider. */

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type ContactChannel = "email" | "whatsapp";

export function normalizeContact(
  channel: ContactChannel,
  raw: string,
): { ok: true; value: string } | { ok: false } {
  const text = raw.trim();
  if (channel === "email") {
    return EMAIL.test(text) ? { ok: true, value: text } : { ok: false };
  }
  const compact = text.replace(/[\s()-]/g, "");
  if (/^0[2-9]\d{7,8}$/.test(compact)) {
    return { ok: true, value: `+972${compact.slice(1)}` };
  }
  if (/^\+9720[2-9]\d{7,8}$/.test(compact)) {
    return { ok: true, value: `+972${compact.slice(5)}` };
  }
  if (/^\+[1-9]\d{7,14}$/.test(compact)) return { ok: true, value: compact };
  return { ok: false };
}
