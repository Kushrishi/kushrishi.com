import { copyFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";

// Serve the pinned engine as local ES modules, loaded only when the Atlas is visible.
const require = createRequire(import.meta.url);
const source = dirname(require.resolve("three"));
const target = new URL("../public/atlas/vendor/", import.meta.url);
await mkdir(target, { recursive: true });
await Promise.all([
  copyFile(join(source, "three.core.js"), new URL("three.core.js", target)),
  copyFile(join(source, "three.module.js"), new URL("three.module.js", target)),
  copyFile(join(source, "../LICENSE"), new URL("THREE-LICENSE.txt", target)),
]);
