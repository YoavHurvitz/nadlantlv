// GENERATED from assets/illustrations/states/empty.svg by scripts/gen-illustrations.mjs. Do not edit.
import { Illustration, type IllustrationProps } from "../Illustration";

/** מצב ריק — עוד אין מפה — Empty map frame. A faint unused route waits to be drawn. No mascot, no shrug. */
export function StateEmpty(props: IllustrationProps) {
  return (
    <Illustration viewBox="0 0 240 180" ratio={0.75000} defaultTitle="מצב ריק — עוד אין מפה" {...props}>
      <rect x="20" y="20" width="200" height="140" strokeWidth="1.5" stroke="var(--mki-ink)" strokeLinecap="round" strokeLinejoin="round" fill="none" /><rect x="26" y="26" width="188" height="128" strokeWidth="1.1" stroke="var(--mki-gold)" strokeLinecap="round" strokeLinejoin="round" fill="none" /><path d="M56 120 C 90 120, 100 70, 128 70 S 160 124, 192 96" strokeWidth="1.1" strokeDasharray="1.2 8" opacity="0.55" stroke="var(--mki-ink)" strokeLinecap="round" strokeLinejoin="round" fill="none" /><circle cx="56" cy="120" r="5" strokeWidth="1.1" opacity="0.55" stroke="var(--mki-ink)" strokeLinecap="round" strokeLinejoin="round" fill="none" /><circle cx="192" cy="96" r="7" strokeWidth="1.1" opacity="0.55" stroke="var(--mki-ink)" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Illustration>
  );
}
StateEmpty.slug = "empty" as const;
StateEmpty.group = "states" as const;
