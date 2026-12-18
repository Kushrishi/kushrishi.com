// On Vercel builds only, add the cookie-free Vercel Web Analytics script to the
// static browser tools in public/examples, which Next.js serves as plain files
// outside the app layout. Local builds and tests leave the files untouched.
import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { join } from "node:path";

if (process.env.VERCEL !== "1") process.exit(0);

const tag = '<script src="/_vercel/insights/script.js" defer></script>';
const walk = dir => readdirSync(dir).flatMap(name => {
  const path = join(dir, name);
  return statSync(path).isDirectory() ? walk(path) : path.endsWith(".html") ? [path] : [];
});

for (const file of walk("public/examples")) {
  const html = readFileSync(file, "utf8");
  if (html.includes("/_vercel/insights/script.js") || !html.includes("</head>")) continue;
  writeFileSync(file, html.replace("</head>", `${tag}\n</head>`));
  console.log(`analytics: tagged ${file}`);
}
