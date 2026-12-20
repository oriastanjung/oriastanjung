import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { buildTiles } from "./cards.mjs";
import { loadFonts } from "./fonts.mjs";
import { deriveStats, fetchSnapshot } from "./github.mjs";
import { fetchQuote } from "./quotes.mjs";
import { renderReadme } from "./readme.mjs";
import { svgCard } from "./svg.mjs";
import { THEMES, innerWidth } from "./theme.mjs";

const PROFILE_FILE = new URL("../data/profile.json", import.meta.url);
const SNAPSHOT_FILE = new URL("../data/stats.json", import.meta.url);
const CARD_DIR = new URL("../dist/cards/", import.meta.url);
const README_FILE = new URL("../../README.md", import.meta.url);
const MAX_CARD_BYTES = 150 * 1024;

const readPreviousSnapshot = () => readFile(SNAPSHOT_FILE, "utf8").then(JSON.parse, () => null);

async function loadQuote() {
  try {
    return await fetchQuote();
  } catch (error) {
    const previous = await readPreviousSnapshot();
    if (!previous?.quote) throw error;
    console.warn(`Quote fetch failed, keeping the previous quote: ${error.message}`);
    return previous.quote;
  }
}

async function loadSnapshot(profile) {
  if (process.argv.includes("--offline")) return (await readPreviousSnapshot()) ?? Promise.reject(new Error("--offline needs data/stats.json"));
  const token = process.env.GH_TOKEN;
  if (!token) throw new Error("GH_TOKEN is not set. Run with GH_TOKEN=$(gh auth token) or pass --offline.");
  const snapshot = { ...(await fetchSnapshot(profile, token)), quote: await loadQuote() };
  await writeFile(SNAPSHOT_FILE, `${JSON.stringify(snapshot, null, 2)}\n`);
  return snapshot;
}

const profile = JSON.parse(await readFile(PROFILE_FILE, "utf8"));
const snapshot = await loadSnapshot(profile);
const tiles = buildTiles({ profile, snapshot, stats: deriveStats(snapshot) });

await loadFonts();
await mkdir(CARD_DIR, { recursive: true });
const written = new Set();

for (const tile of tiles) {
  const svgs = {};
  for (const theme of Object.values(THEMES)) {
    const card = tile.draw(theme);
    svgs[theme.name] = await svgCard({ w: innerWidth(tile.slot), title: tile.alt, ...card });
  }
  tile.themed = svgs.light !== svgs.dark;
  tile.version = createHash("sha256").update(svgs.light + svgs.dark).digest("hex").slice(0, 8);
  tile.file = (theme) => (tile.themed ? `${tile.key}-${theme}-${tile.version}.svg` : `${tile.key}-${tile.version}.svg`);
  const files = tile.themed ? { [tile.file("light")]: svgs.light, [tile.file("dark")]: svgs.dark } : { [tile.file("light")]: svgs.light };
  for (const [name, svg] of Object.entries(files)) {
    const bytes = Buffer.byteLength(svg);
    if (bytes > MAX_CARD_BYTES) throw new Error(`${name} is ${bytes} bytes, over the ${MAX_CARD_BYTES} byte budget`);
    await writeFile(new URL(name, CARD_DIR), svg);
    written.add(name);
  }
}

for (const name of await readdir(CARD_DIR)) if (!written.has(name)) await rm(new URL(name, CARD_DIR));
await writeFile(README_FILE, renderReadme(tiles));
console.log(`Wrote ${written.size} cards and README.md`);
