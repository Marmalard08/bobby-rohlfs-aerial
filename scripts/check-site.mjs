import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const html = fs.readFileSync(path.join(root, "docs", "index.html"), "utf8");
const required = [
  "Bobby Rohlfs Aerial",
  "937-570-9844",
  "tel:+19375709844",
  "Bobbyrohlfs8@gmail.com",
  "mailto:Bobbyrohlfs8@gmail.com",
  "Contact for a quote",
  "FAA Part 107",
  "instrument rating",
  "DJI Mini 2",
  "Troy",
  "Dayton",
  "Miami Valley",
  "Tipp City",
  "Piqua",
  "Sidney",
  "Vandalia",
  "Huber Heights",
  "Springfield",
  "application/ld+json",
  "LocalBusiness",
  "og:image",
  "twitter:card",
  "srcset=",
  "loading=\"lazy\"",
  "fetchpriority=\"high\"",
];

const problems = [];
for (const needle of required) {
  if (!html.includes(needle)) problems.push(`missing: ${needle}`);
}
const quoteLinks = html.match(/<a class="quote"[^>]*>Contact for a quote<\/a>/g) || [];
if (quoteLinks.length !== 2) problems.push(`expected 2 quote links, found ${quoteLinks.length}`);
const h1s = html.match(/<h1[\s>]/g) || [];
if (h1s.length !== 1) problems.push(`expected 1 h1, found ${h1s.length}`);
if (!html.includes('lang="en"')) problems.push("missing lang=en");
if (!html.includes('href="#content"')) problems.push("missing skip link");
if (!html.includes('content="index, follow"')) problems.push("missing index,follow robots meta");
if (/noindex|nofollow/i.test(html)) problems.push("found noindex or nofollow");
if (!html.includes('"@type":"LocalBusiness"')) problems.push("JSON-LD is not LocalBusiness");
if (!html.includes("<header") || !html.includes("<main") || !html.includes("<footer") || !html.includes("<nav")) {
  problems.push("missing a landmark");
}
if (html.includes("google-site-verification") && !html.includes('content=""')) {
  problems.push("unexpected search console tag; leave searchConsoleVerification empty until Google issues a code");
}
if (/\$\s?\d/.test(html) || /testimonial|years of experience|lorem ipsum/i.test(html)) {
  problems.push("found disallowed marketing copy");
}
const robots = fs.existsSync(path.join(root, "docs", "robots.txt"))
  ? fs.readFileSync(path.join(root, "docs", "robots.txt"), "utf8")
  : "";
const sitemap = fs.existsSync(path.join(root, "docs", "sitemap.xml"))
  ? fs.readFileSync(path.join(root, "docs", "sitemap.xml"), "utf8")
  : "";
if (!robots) problems.push("missing robots.txt");
if (!/Allow:\s*\//.test(robots) || /Disallow:\s*\//.test(robots)) problems.push("robots.txt does not allow all");
if (!sitemap) problems.push("missing sitemap.xml");
const canonical = html.match(/rel="canonical" href="([^"]+)"/);
if (!canonical || !canonical[1].startsWith("https://")) problems.push("canonical is not an absolute https URL");
if (canonical && !sitemap.includes(`<loc>${canonical[1]}</loc>`)) problems.push("sitemap loc does not match the canonical URL");
if (canonical && !robots.includes(canonical[1].replace(/\/$/, "") + "/sitemap.xml") && !robots.includes("Sitemap:")) {
  problems.push("robots.txt is missing a Sitemap line");
}
if (!fs.existsSync(path.join(root, "docs", "favicon.svg"))) problems.push("missing favicon.svg");

const photosDir = path.join(root, "docs", "photos");
const webps = fs.existsSync(photosDir)
  ? fs.readdirSync(photosDir).filter((name) => name.endsWith(".webp"))
  : [];
if (webps.length < 24) {
  console.warn(`WARNING: only ${webps.length} webp files in the build (expected 24). Photographs were not unpacked.`);
}

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log("Site check passed.");
