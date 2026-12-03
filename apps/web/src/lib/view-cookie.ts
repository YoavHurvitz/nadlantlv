import { cookies } from "next/headers";

const MAX_AGE = 60 * 60 * 24 * 60;

export function viewCookieName(familyId: string): string {
  return `fj_view_${familyId}`;
}

export async function readViewToken(familyId: string): Promise<string | null> {
  const jar = await cookies();
  const value = jar.get(viewCookieName(familyId))?.value ?? "";
  return value.length >= 20 && value.length <= 200 ? value : null;
}

export async function writeViewToken(familyId: string, token: string): Promise<void> {
  const jar = await cookies();
  jar.set(viewCookieName(familyId), token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}
