// assets/illustrations/**/*.svg → src/illustrations/generated/*.tsx (SVGR-style components).
// Kit colour classes (.ink, .wine, .gold, .water, .sepia, .fill-*) become CSS variables, so the
// colour props can only pick brand tokens. ids are scoped with useId so many copies can share a page.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const pkg = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = path.join(pkg, "assets/illustrations");
const out = path.join(pkg, "src/illustrations/generated");
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

const STROKE = { ink: "ink", wine: "wine", gold: "gold", water: "water", sepia: "sepia" };
const FILL = {
  "fill-ink": "ink",
  "fill-wine": "wine",
  "fill-gold": "gold",
  "fill-paper": "paper",
  "fill-sea": "sea",
  "fill-parchment": "parchment",
};
const ATTR = {
  "stroke-width": "strokeWidth",
  "stroke-dasharray": "strokeDasharray",
  "stroke-linecap": "strokeLinecap",
  "stroke-linejoin": "strokeLinejoin",
  "clip-path": "clipPath",
  "fill-rule": "fillRule",
  "clip-rule": "clipRule",
  "stroke-dashoffset": "strokeDashoffset",
  "stroke-opacity": "strokeOpacity",
  "fill-opacity": "fillOpacity",
  "text-anchor": "textAnchor",
  "font-size": "fontSize",
  "font-family": "fontFamily",
  "xlink:href": "href",
  "transform-origin": "transformOrigin",
};
const pascal = (s) => s.replace(/(^|[-_])([a-z0-9])/g, (_, __, c) => c.toUpperCase());
const esc = (s) => s.replace(/[{}]/g, (c) => `{"${c}"}`);

function convert(svg) {
  const title = (svg.match(/<title[^>]*>([\s\S]*?)<\/title>/) || [])[1] || "";
  const desc = (svg.match(/<desc[^>]*>([\s\S]*?)<\/desc>/) || [])[1] || "";
  const viewBox = svg.match(/<svg[^>]*viewBox="([^"]+)"/)[1];
  let body = svg
    .replace(/<\?xml[^>]*>/, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<style>[\s\S]*?<\/style>/, "")
    .replace(/<title[^>]*>[\s\S]*?<\/title>/, "")
    .replace(/<desc[^>]*>[\s\S]*?<\/desc>/, "")
    .replace(/^[\s\S]*?<svg[^>]*>/, "")
    .replace(/<\/svg>\s*$/, "");
  let usesIds = false;
  body = body.replace(
    /<([a-zA-Z]+)((?:\s+[a-zA-Z0-9:-]+="[^"]*")*)\s*(\/?)>/g,
    (_, tag, attrs, self) => {
      const list = [...attrs.matchAll(/([a-zA-Z0-9:-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]);
      const props = [];
      const keep = [];
      let stroke = null,
        fill = null;
      for (const [k, val] of list) {
        if (k === "class") {
          for (const c of val.split(/\s+/)) {
            if (STROKE[c]) stroke = STROKE[c];
            else if (FILL[c]) fill = FILL[c];
            else if (c) keep.push(c);
          }
          continue;
        }
        if (k === "id") {
          usesIds = true;
          props.push(`id={\`\${uid}${val}\`}`);
          continue;
        }
        if (/url\(#/.test(val)) {
          usesIds = true;
          props.push(`${ATTR[k] || k}={\`${val.replace(/url\(#([^)]+)\)/g, "url(#${uid}$1)")}\`}`);
          continue;
        }
        props.push(`${ATTR[k] || k}="${val}"`);
      }
      if (stroke)
        props.push(
          `stroke="var(--mki-${stroke})"`,
          `strokeLinecap="round"`,
          `strokeLinejoin="round"`,
          fill ? "" : `fill="none"`,
        );
      if (fill) props.push(`fill="var(--mki-${fill})"`);
      if (keep.length) props.push(`className="${keep.join(" ")}"`);
      const tagName = tag === "clipPath" ? "clipPath" : tag;
      return `<${tagName} ${props.filter(Boolean).join(" ")}${self ? " />" : ">"}`;
    },
  );
  body = body.replace(/>([^<]+)</g, (m, text) => (text.trim() ? `>${esc(text)}<` : "><"));
  return { title: title.trim(), desc: desc.trim(), viewBox, body: body.trim(), usesIds };
}

const COMPONENT_NAMES = new Set([
  "PhotoFrame",
  "LanguageSwitch",
  "Cartouche",
  "Compass",
  "Pin",
  "Route",
]);
const registry = [];
for (const group of ["map", "objects", "cities", "states"]) {
  for (const file of fs.readdirSync(path.join(src, group)).sort()) {
    if (!file.endsWith(".svg")) continue;
    const slug = file.replace(/\.svg$/, "");
    // Illustrations whose name would shadow a component (PhotoFrame, LanguageSwitch, Cartouche) get a "Mark" suffix.
    const base = group === "states" ? `State${pascal(slug)}` : pascal(slug);
    const name = COMPONENT_NAMES.has(base) ? `${base}Mark` : base;
    const raw = fs.readFileSync(path.join(src, group, file), "utf8");
    const c = convert(raw);
    const [, , w, h] = c.viewBox.split(/\s+/).map(Number);
    const code = `${c.usesIds ? '"use client";\n\n' : ""}// GENERATED from assets/illustrations/${group}/${file} by scripts/gen-illustrations.mjs. Do not edit.
${c.usesIds ? 'import { useId } from "react";\n' : ""}import { Illustration, type IllustrationProps } from "../Illustration";

/** ${c.title}${c.desc ? ` — ${c.desc.replace(/\*\//g, "")}` : ""} */
export function ${name}(props: IllustrationProps) {
${c.usesIds ? '  const uid = useId().replace(/:/g, "");\n' : ""}  return (
    <Illustration viewBox="${c.viewBox}" ratio={${(h / w).toFixed(5)}} defaultTitle=${JSON.stringify(c.title)} {...props}>
      ${c.body}
    </Illustration>
  );
}
${name}.slug = "${slug}" as const;
${name}.group = "${group}" as const;
`;
    fs.writeFileSync(path.join(out, `${name}.tsx`), code);
    registry.push({ name, slug, group, title: c.title, w, h });
  }
}
const idx = `// GENERATED by scripts/gen-illustrations.mjs. Do not edit.
import type { ComponentType } from "react";
import type { IllustrationProps } from "../Illustration";
${registry.map((r) => `import { ${r.name} } from "./${r.name}";`).join("\n")}

export { ${registry.map((r) => r.name).join(", ")} };

export type IllustrationGroup = "map" | "objects" | "cities" | "states";
export interface IllustrationEntry { name: string; slug: string; group: IllustrationGroup; title: string; width: number; height: number; Component: ComponentType<IllustrationProps> }

export const illustrations: readonly IllustrationEntry[] = [
${registry.map((r) => `  { name: "${r.name}", slug: "${r.slug}", group: "${r.group}", title: ${JSON.stringify(r.title)}, width: ${r.w}, height: ${r.h}, Component: ${r.name} },`).join("\n")}
];

/** City marks by slug ("kharkiv", "tel-aviv" …). Unknown cities use skyline-generic, never a look-alike. */
export const cityMarks: Readonly<Record<string, ComponentType<IllustrationProps>>> = {
${registry
  .filter((r) => r.group === "cities")
  .map((r) => `  "${r.slug.replace(/^skyline-/, "")}": ${r.name},`)
  .join("\n")}
};
`;
fs.writeFileSync(path.join(out, "index.ts"), idx);
console.log(`illustrations: ${registry.length} components → src/illustrations/generated`);
