"use server";

import { joinWaitlist, type WaitlistJoinResult } from "@fj/db";

export async function submitWaitlist(
  _prev: WaitlistJoinResult | null,
  formData: FormData,
): Promise<WaitlistJoinResult> {
  const email = String(formData.get("email") ?? "");
  const name = String(formData.get("name") ?? "");
  return joinWaitlist({ email, name });
}
