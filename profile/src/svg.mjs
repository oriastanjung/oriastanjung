import { TRACKING, family, fontFaceCss } from "./fonts.mjs";
import { GUTTER } from "./theme.mjs";

const round = (value) => +value.toFixed(2);

export const escapeXml = (value) =>
  String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const unescapeXml = (value) =>
  value.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");

export function text(x, y, value, { role = "body", size = 14, fill, anchor = "start", upper = false }) {
  const content = upper ? String(value).toUpperCase() : value;
  const spacing = round(TRACKING[role] * size);
  const anchorAttr = anchor === "start" ? "" : ` text-anchor="${anchor}"`;
  return `<text x="${round(x)}" y="${round(y)}" font-family="${family(role)}" font-size="${size}" letter-spacing="${spacing}" fill="${fill}"${anchorAttr}>${escapeXml(content)}</text>`;
}

export const lines = (x, y, rows, lineHeight, options) =>
  rows.map((row, index) => text(x, y + index * lineHeight, row, options)).join("");

export const rect = (x, y, w, h, fill, extra = "") =>
  `<rect x="${round(x)}" y="${round(y)}" width="${round(w)}" height="${round(h)}" fill="${fill}"${extra}/>`;

export const rule = (x1, y1, x2, y2, stroke) =>
  `<path d="M${round(x1)} ${round(y1)}L${round(x2)} ${round(y2)}" stroke="${stroke}" stroke-width="1"/>`;

export const enter = (content, delay, kind = "rise") =>
  `<g class="${kind}" style="animation-delay:${delay.toFixed(2)}s">${content}</g>`;

export function stagger(step = 0.07, start = 0) {
  let delay = start - step;
  return () => (delay += step);
}

export function arrow(x, y, size, stroke) {
  const a = size * 0.3;
  const cx = x + size / 2, cy = y + size / 2;
  return `<path d="M${round(cx - a)} ${round(cy + a)}L${round(cx + a)} ${round(cy - a)}M${round(cx - a * 0.4)} ${round(cy - a)}H${round(cx + a)}V${round(cy + a * 0.4)}" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="square"/>`;
}

const MOTION_CSS = `
.rise{animation:rise .8s cubic-bezier(.16,1,.3,1) both}
.fade{animation:fade .9s cubic-bezier(.16,1,.3,1) both}
.grow{transform-box:fill-box;transform-origin:bottom;animation:grow .9s cubic-bezier(.16,1,.3,1) both}
.wipe{transform-box:fill-box;transform-origin:left;animation:wipe 1s cubic-bezier(.16,1,.3,1) both}
.blink{transform-box:fill-box;transform-origin:center;animation:blink 5s 2s infinite}
@keyframes rise{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
@keyframes fade{from{opacity:0}to{opacity:1}}
@keyframes grow{from{transform:scaleY(0)}to{transform:none}}
@keyframes wipe{from{transform:scaleX(0)}to{transform:none}}
@keyframes blink{0%,94%,100%{transform:none}97%{transform:scaleY(.1)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}`;

function textByRole(markup) {
  const collected = {};
  for (const [, role, content] of markup.matchAll(/font-family="OG-(\w+)"[^>]*>([^<]*)<\/text>/g)) {
    collected[role] = (collected[role] ?? "") + unescapeXml(content);
  }
  return collected;
}

export async function svgCard({ w, h, title, background, stroke, body }) {
  const outerW = w + GUTTER * 2, outerH = h + GUTTER * 2;
  const fonts = await fontFaceCss(textByRole(body));
  const border = stroke ? ` stroke="${stroke}" stroke-width="1"` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${outerW}" height="${outerH}" viewBox="0 0 ${outerW} ${outerH}" role="img" aria-label="${escapeXml(title)}">
<title>${escapeXml(title)}</title>
<style>${fonts}${MOTION_CSS}</style>
<defs><clipPath id="card"><rect width="${w}" height="${h}"/></clipPath></defs>
<g transform="translate(${GUTTER} ${GUTTER})">
<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" fill="${background}"${border}/>
<g clip-path="url(#card)">${body}</g>
</g>
</svg>
`;
}
