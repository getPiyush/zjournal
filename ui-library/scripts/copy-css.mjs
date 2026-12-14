// Copies src/**/*.css into dist/ with the same relative paths, next to the
// compiled JS that imports them (tsc only emits .js/.d.ts).
import { cpSync, globSync, mkdirSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "src");
const dist = join(root, "dist");

for (const file of globSync("**/*.css", { cwd: src })) {
  const target = join(dist, file);
  mkdirSync(dirname(target), { recursive: true });
  cpSync(join(src, file), target);
  console.log(`copied ${relative(root, join(src, file))} -> ${relative(root, target)}`);
}
