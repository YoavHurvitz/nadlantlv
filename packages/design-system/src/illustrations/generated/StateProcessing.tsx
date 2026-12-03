// GENERATED from assets/illustrations/states/processing.svg by scripts/gen-illustrations.mjs. Do not edit.
import { Illustration, type IllustrationProps } from "../Illustration";

/** מצב עיבוד — הדיו בדרך — A closed dotted route in a gold ring. The processing loop follows the route, never a spinner. */
export function StateProcessing(props: IllustrationProps) {
  return (
    <Illustration viewBox="0 0 240 180" ratio={0.75000} defaultTitle="מצב עיבוד — הדיו בדרך" {...props}>
      <circle cx="120" cy="90" r="66" strokeWidth="0.7" stroke="var(--mki-ink)" strokeLinecap="round" strokeLinejoin="round" fill="none" /><circle cx="120" cy="90" r="54" strokeWidth="1.1" stroke="var(--mki-gold)" strokeLinecap="round" strokeLinejoin="round" fill="none" /><path d="M64 108 C 80 60, 120 50, 150 72 S 184 130, 120 132 S 70 128, 64 108" strokeWidth="2.0" strokeDasharray="1.2 8" pathLength="100" stroke="var(--mki-wine)" strokeLinecap="round" strokeLinejoin="round" fill="none" className="mk-process-route" /><circle cx="64" cy="108" r="6" fill="var(--mki-wine)" className="mk-process-dot" /><circle cx="150" cy="72" r="6" strokeWidth="1.5" stroke="var(--mki-wine)" strokeLinecap="round" strokeLinejoin="round" fill="none" /><circle cx="120" cy="132" r="10" strokeWidth="1.5" stroke="var(--mki-wine)" strokeLinecap="round" strokeLinejoin="round" fill="none" /><circle cx="120" cy="132" r="3" fill="var(--mki-wine)" /><line x1="120" y1="74" x2="120" y2="60" strokeWidth="1.1" stroke="var(--mki-ink)" strokeLinecap="round" strokeLinejoin="round" fill="none" /><circle cx="120" cy="90" r="3" strokeWidth="1.1" stroke="var(--mki-ink)" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Illustration>
  );
}
StateProcessing.slug = "processing" as const;
StateProcessing.group = "states" as const;
