// Bakes the menu cut-out photographs (transparent WebP with jagged alpha
// edges) onto a warm dark studio backdrop so they sit cleanly in cards in
// both themes. The underlying dish photography is unchanged.
// Run from the repository root: bun run tools/prep-assets.mjs
import sharp from "sharp";
import { copyFile, readFile, readdir, unlink } from "node:fs/promises";
import path from "node:path";

const MENU_DIR = path.join("public", "assets", "img", "menu");
const BACKDROP = { width: 900, height: 600, channels: 3, background: "#171310" };

const files = (await readdir(MENU_DIR)).filter(
  (f) => f.toLowerCase().endsWith(".webp") && !f.includes(".tmp."),
);

for (const file of files) {
  const fullPath = path.join(MENU_DIR, file);
  // Read fully into memory first: sharp keeps path inputs open, which blocks
  // overwriting the source file on Windows.
  const source = await readFile(fullPath);
  const flattened = await sharp({
    create: BACKDROP,
  })
    .composite([{ input: source, gravity: "centre" }])
    .webp({ quality: 88 })
    .toBuffer();
  const tempPath = `${fullPath}.tmp.webp`;
  await sharp(flattened).toFile(tempPath);
  // Windows cannot rename over the source file while other processes may
  // have it open, so copy over it and remove the temp instead.
  await copyFile(tempPath, fullPath);
  await unlink(tempPath);
  console.log(`flattened ${file}`);
}
console.log(`done: ${files.length} menu photographs`);
