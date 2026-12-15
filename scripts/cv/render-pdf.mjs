// Print the CV and résumé to PDF from /cv/pdf/*, which read lib/cv.ts and lib/work.ts.
// Usage: npm run build && npm run start, then
//   npm run cv -- [BASE_URL]
// Writes public/Kush-Rishi-Academic-CV.pdf, public/Kush-Rishi-Engineering-Resume.pdf
// and data/cv/rendered.json, a hash of the text each PDF was printed from. A browser
// test compares that hash with the live pages, so CI fails if a fact or project
// result changes and the PDFs were not rendered again.
import { chromium } from "@playwright/test";
import { PDFDocument } from "pdf-lib";
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";

const base = process.argv[2] || "http://127.0.0.1:3012";
const root = new URL("../..", import.meta.url).pathname;
const docs = [
  { id: "academic", route: "/cv/pdf/academic", out: "public/Kush-Rishi-Academic-CV.pdf", maxPages: 2, title: "Kush Rishi, Curriculum Vitae" },
  { id: "resume", route: "/cv/pdf/resume", out: "public/Kush-Rishi-Engineering-Resume.pdf", maxPages: 1, title: "Kush Rishi, Engineering Résumé" },
];

// Chromium writes its user agent as Creator and no Author. Set the document
// properties a reader or applicant-tracking system shows.
async function withProperties(bytes, title) {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false });
  doc.setTitle(title, { showInWindowTitleBar: true });
  doc.setAuthor("Kush Rishi");
  doc.setSubject(title);
  doc.setCreator("kushrishi.com");
  doc.setProducer("Chromium print to PDF");
  doc.setLanguage("en");
  return Buffer.from(await doc.save({ useObjectStreams: false }));
}

const sheetText = () => {
  const main = document.querySelector("main.sheet");
  return `${main.dataset.footer}\n${main.textContent.replace(/\s+/g, " ").trim()}`;
};

const browser = await chromium.launch({ executablePath: process.env.PORTFOLIO_CHROMIUM || undefined });
const page = await browser.newPage();
await page.emulateMedia({ media: "print" });
const record = {};
for (const d of docs) {
  await page.goto(base + d.route, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  const text = await page.evaluate(sheetText);
  const pdf = await page.pdf({
    preferCSSPageSize: true,
    printBackground: true,
    tagged: true,
    outline: true,
  });
  const pages = (pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length;
  if (pages > d.maxPages) throw new Error(`${d.out} has ${pages} pages, limit ${d.maxPages}`);
  writeFileSync(join(root, d.out), await withProperties(pdf, d.title));
  record[d.id] = { route: d.route, pdf: d.out.replace("public", ""), pages, sha256: createHash("sha256").update(text).digest("hex") };
  console.log(d.out, pages, "page(s)");
}
await browser.close();
mkdirSync(join(root, "data/cv"), { recursive: true });
writeFileSync(join(root, "data/cv/rendered.json"), JSON.stringify(record, null, 2) + "\n");
