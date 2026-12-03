import type { ReactNode } from "react";
import { cx } from "../../lib/cx";

export interface MapCanvasProps {
  /** viewBox size of the map artboard. Routes, pins and marks use these coordinates. */
  width?: number;
  height?: number;
  /** Accessible description of the whole map (say when routes are samples). */
  label: string;
  /** Faint water-line graticule (hair, water colour). */
  graticule?: boolean;
  /** Optional sea polygons / coast paths drawn under the routes. */
  ground?: ReactNode;
  /** A raster base map (engraved paper) placed under everything, in the same coordinates. */
  baseImage?: string;
  /** Double frame: ink outer, gold inner. */
  framed?: boolean;
  /** HTML overlays (Compass, Cartouche, PlaceCard) positioned over the map. */
  overlay?: ReactNode;
  children?: ReactNode;
  className?: string;
}

/** Paper ground for every map. Maps are never mirrored in RTL: geography keeps its real orientation. */
export function MapCanvas({
  width = 800,
  height = 520,
  label,
  graticule = true,
  ground,
  baseImage,
  framed = true,
  overlay,
  children,
  className,
}: MapCanvasProps) {
  const lines: ReactNode[] = [];
  if (graticule) {
    for (let y = 40; y < height; y += 40)
      lines.push(<line key={`h${y}`} x1="0" x2={width} y1={y} y2={y} />);
    for (let x = 80; x < width; x += 80)
      lines.push(<line key={`v${x}`} y1="0" y2={height} x1={x} x2={x} />);
  }
  return (
    <figure
      className={cx("mkds-map", framed && "mkds-map--framed", className)}
      dir="ltr"
      style={{ aspectRatio: `${width} / ${height}` }}
    >
      <svg
        className="mkds-map__svg"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={label}
        preserveAspectRatio="xMidYMid meet"
      >
        <rect width={width} height={height} fill="var(--mk-paper)" />
        {baseImage ? (
          <image
            href={baseImage}
            width={width}
            height={height}
            preserveAspectRatio="xMidYMid slice"
          />
        ) : null}
        {graticule ? <g className="mkds-map__graticule">{lines}</g> : null}
        {ground}
        {children}
      </svg>
      {overlay ? <div className="mkds-map__overlay">{overlay}</div> : null}
    </figure>
  );
}
