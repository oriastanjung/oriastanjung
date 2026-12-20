import { readFile } from "node:fs/promises";
import opentype from "opentype.js";
import subsetFont from "subset-font";

const FONT_DIR = new URL("../assets/fonts/", import.meta.url);
const WEIGHT = { display: "Black", heading: "SemiBold", body: "Roman", label: "Medium" };
export const TRACKING = { display: -0.045, heading: -0.02, body: -0.005, label: 0.08 };
export const family = (role) => `OG-${role}`;

const faces = {};

export async function loadFonts() {
  for (const [role, weight] of Object.entries(WEIGHT)) {
    const base = `OverusedGroteskRoman-${weight}`;
    const otf = await readFile(new URL(`${base}.otf`, FONT_DIR));
    faces[role] = {
      font: opentype.parse(otf.buffer.slice(otf.byteOffset, otf.byteOffset + otf.byteLength)),
      woff2: await readFile(new URL(`${base}.woff2`, FONT_DIR)),
    };
  }
}

export function width(text, role, size) {
  const value = String(text);
  return faces[role].font.getAdvanceWidth(value, size) + TRACKING[role] * size * Math.max(0, value.length - 1);
}

export function fit(text, role, maxSize, maxWidth) {
  let size = maxSize;
  while (size > 8 && width(text, role, size) > maxWidth) size -= 1;
  return size;
}

function truncate(text, role, size, maxWidth) {
  let value = text;
  while (value.length > 1 && width(`${value}…`, role, size) > maxWidth) value = value.slice(0, -1).trimEnd();
  return `${value}…`;
}

export function wrap(text, role, size, maxWidth, maxLines) {
  const words = String(text).trim().split(/\s+/);
  const lines = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (!current || width(candidate, role, size) <= maxWidth) {
      current = candidate;
      continue;
    }
    lines.push(current);
    current = word;
  }
  lines.push(current);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  kept[maxLines - 1] = truncate(lines.slice(maxLines - 1).join(" "), role, size, maxWidth);
  return kept;
}

export async function fontFaceCss(textByRole) {
  const rules = [];
  for (const [role, text] of Object.entries(textByRole)) {
    const subset = await subsetFont(faces[role].woff2, `${text}…`, { targetFormat: "woff2" });
    rules.push(`@font-face{font-family:${family(role)};src:url(data:font/woff2;base64,${subset.toString("base64")}) format("woff2")}`);
  }
  return rules.join("");
}
