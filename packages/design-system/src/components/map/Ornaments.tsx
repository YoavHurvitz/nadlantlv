import type { ReactNode } from "react";
import { CartoucheMark, CompassRose } from "../../illustrations";
import { cx } from "../../lib/cx";

/** The compass rose. It never spins; the needle is still. */
export function Compass({ size = 84, className }: { size?: number; className?: string }) {
  return <CompassRose size={size} className={cx("mkds-compass", className)} />;
}

/** Title cartouche: the engraved double frame with an HTML title inside (Frank Ruhl) and an optional line (Amatic). */
export function Cartouche({
  title,
  line,
  size = 280,
  className,
}: {
  title: ReactNode;
  line?: ReactNode;
  size?: number;
  className?: string;
}) {
  return (
    <div className={cx("mkds-cartouche", className)} style={{ width: size }}>
      <CartoucheMark size={size} />
      <div className="mkds-cartouche__text">
        <p className="mkds-cartouche__title">{title}</p>
        {line ? <p className="mkds-cartouche__line">{line}</p> : null}
      </div>
    </div>
  );
}
