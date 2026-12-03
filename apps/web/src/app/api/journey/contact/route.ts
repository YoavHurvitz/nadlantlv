import { createJobStore, viewTokenMatches } from "@fj/db";

import { isUuid } from "@/lib/album-server";
import { normalizeContact, type ContactChannel } from "@/lib/contact";
import { readViewToken } from "@/lib/view-cookie";

export const dynamic = "force-dynamic";

/**
 * Stores an email or a phone with the draft so the family can come back.
 * This route does not send mail and does not open WhatsApp.
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    familyId?: unknown;
    channel?: unknown;
    value?: unknown;
  } | null;
  const familyId = typeof body?.familyId === "string" ? body.familyId : "";
  const channel: ContactChannel | null =
    body?.channel === "email" || body?.channel === "whatsapp" ? body.channel : null;
  const raw = typeof body?.value === "string" ? body.value : "";
  if (!isUuid(familyId) || !channel) {
    return Response.json({ error: "invalid" }, { status: 400 });
  }
  const parsed = normalizeContact(channel, raw);
  if (!parsed.ok) return Response.json({ error: "contact" }, { status: 400 });

  try {
    const store = createJobStore();
    const token = await readViewToken(familyId);
    const access = await store.getFamilyAccess(familyId);
    if (!token || !access?.viewTokenHash || !viewTokenMatches(token, access.viewTokenHash)) {
      return Response.json({ error: "unauthorized" }, { status: 401 });
    }
    await store.saveFamilyContact(familyId, { channel, value: parsed.value });
    return Response.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "save failed";
    return Response.json({ error: message }, { status: 500 });
  }
}
