// Builds src/app/favicon.ico (16, 32, 48 px) and src/app/apple-icon.png (180 px) from src/app/icon.svg.
// Run: node scripts/generate-icons.mjs   (only needed when the logo mark changes)
import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

const svg = await readFile(new URL("../src/app/icon.svg", import.meta.url));

// The apple icon gets a solid background and no rounded corners (iOS rounds it itself).
const appleSvg = Buffer.from(
  svg.toString().replace('<rect width="32" height="32" rx="6" fill="#F2B705"/>', '<rect width="32" height="32" fill="#F2B705"/>'),
);
await writeFile(new URL("../src/app/apple-icon.png", import.meta.url), await sharp(appleSvg, { density: 1200 }).resize(180, 180).png().toBuffer());

// ICO with embedded PNG frames (supported by every current browser).
const sizes = [16, 32, 48];
const pngs = await Promise.all(sizes.map((s) => sharp(svg, { density: 600 }).resize(s, s).png().toBuffer()));
const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0); // reserved
header.writeUInt16LE(1, 2); // type: icon
header.writeUInt16LE(sizes.length, 4);
let offset = 6 + 16 * sizes.length;
const entries = sizes.map((s, i) => {
  const e = Buffer.alloc(16);
  e.writeUInt8(s, 0); // width
  e.writeUInt8(s, 1); // height
  e.writeUInt8(0, 2); // palette
  e.writeUInt8(0, 3); // reserved
  e.writeUInt16LE(1, 4); // colour planes
  e.writeUInt16LE(32, 6); // bits per pixel
  e.writeUInt32LE(pngs[i].length, 8);
  e.writeUInt32LE(offset, 12);
  offset += pngs[i].length;
  return e;
});
await writeFile(new URL("../src/app/favicon.ico", import.meta.url), Buffer.concat([header, ...entries, ...pngs]));
console.log("favicon.ico and apple-icon.png written");
