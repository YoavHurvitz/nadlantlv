import type { CSSProperties, ReactNode, SVGProps } from "react";
import { color } from "../tokens";

/** Structure colour: ink on paper, on-ink on night/navy, sepia for a faded or unused state. */
export type IllustrationTone = "ink" | "sepia" | "onInk";
/** Route and endpoints. Wine is the only strong accent; sepia for an unused route. */
export type IllustrationAccent = "wine" | "sepia";
/** Frames, rings, foil. */
export type IllustrationMetal = "gold" | "goldFoil";
/** Inner surfaces. */
export type IllustrationSurface = "paper" | "parchment" | "navyCloth" | "night";

export interface IllustrationProps extends Omit<
  SVGProps<SVGSVGElement>,
  "color" | "ref" | "children"
> {
  /** Width in px (number) or any CSS length. Height follows the artwork's aspect ratio.
   *  "auto" sets no inline size, so a class can size it by width OR height. */
  size?: number | string;
  /** Accessible name. Without it the mark is decorative (aria-hidden), which is the default:
   *  the HTML text next to an illustration carries the meaning. */
  title?: string;
  tone?: IllustrationTone;
  accent?: IllustrationAccent;
  metal?: IllustrationMetal;
  surface?: IllustrationSurface;
}

const TONE: Record<IllustrationTone, string> = {
  ink: color.ink,
  sepia: color.sepia,
  onInk: color.onInk,
};
const SURFACE: Record<IllustrationSurface, string> = {
  paper: color.paper,
  parchment: color.parchment,
  navyCloth: color.navyCloth,
  night: color.night,
};

interface BaseProps extends IllustrationProps {
  viewBox: string;
  ratio: number;
  defaultTitle: string;
  children: ReactNode;
}

/** Shared frame for every generated illustration. Colours are CSS variables limited to brand tokens. */
export function Illustration({
  viewBox,
  ratio,
  defaultTitle,
  size = 160,
  title,
  tone = "ink",
  accent = "wine",
  metal = "gold",
  surface = "paper",
  style,
  className,
  children,
  ...rest
}: BaseProps) {
  // size="auto": no inline width, so a class (or the parent) sizes the mark; height follows the ratio.
  const width = size === "auto" ? undefined : typeof size === "number" ? `${size}px` : size;
  const vars = {
    "--mki-ink": TONE[tone],
    "--mki-wine": accent === "wine" ? color.wine : color.sepia,
    "--mki-gold": metal === "gold" ? color.gold : color.goldFoil,
    "--mki-water": color.water,
    "--mki-sepia": color.sepia,
    "--mki-paper": SURFACE[surface],
    "--mki-parchment": surface === "paper" ? color.parchment : SURFACE[surface],
    "--mki-sea": color.sea,
    width,
    height: width === undefined ? undefined : "auto",
    aspectRatio: `${1 / ratio}`,
    ...style,
  } as CSSProperties;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={viewBox}
      fill="none"
      className={["mkds-illu", className].filter(Boolean).join(" ")}
      style={vars}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      focusable="false"
      data-mk-illustration={defaultTitle}
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      {children}
    </svg>
  );
}
