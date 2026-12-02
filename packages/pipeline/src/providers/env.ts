export function requiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

export function assertPublicImageUrl(imageUrl: string): void {
  if (/^https?:\/\//i.test(imageUrl)) return;
  throw new Error(
    "This provider needs a public http(s) image URL. Put the file in Supabase Storage, or leave MEDIA_PROVIDER=stub for local files.",
  );
}
