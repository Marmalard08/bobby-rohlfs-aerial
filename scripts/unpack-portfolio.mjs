/**
 * Copy Bobby's portfolio archive into public/photos and portfolio/manifest.json.
 *
 * Looks for the archive at:
 *   /agent/uploads/portfolio-images.tar_b9f9.gz
 *   /agent/uploads/portfolio-images.tar.gz
 *   ./portfolio-images.tar.gz
 *   an explicit path passed as the first argument
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const candidates = [
  process.argv[2],
  "/cursor/stores/bot/siteworks/portfolio-images.tar.gz",
  "/home/ubuntu/.cursor/projects/agent-repos-tmp-583ce971f711ca44/uploads/portfolio-images.tar_f520.gz",
  "/agent/uploads/portfolio-images.tar_b9f9.gz",
  "/agent/uploads/portfolio-images.tar.gz",
  path.join(root, "portfolio-images.tar.gz"),
].filter(Boolean);

const archive = candidates.find((candidate) => fs.existsSync(candidate));
if (!archive) {
  console.error("Portfolio archive not found. Looked in:");
  for (const candidate of candidates) console.error("  " + candidate);
  process.exit(1);
}

const temp = fs.mkdtempSync(path.join("/tmp", "portfolio-"));
execFileSync("tar", ["-xzf", archive, "-C", temp]);

function walk(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else files.push(full);
  }
  return files;
}

const files = walk(temp);
const manifestFile = files.find((file) => path.basename(file) === "manifest.json");
if (!manifestFile) {
  console.error("manifest.json was not in the archive.");
  process.exit(1);
}

const raw = JSON.parse(fs.readFileSync(manifestFile, "utf8"));
const list = Array.isArray(raw) ? raw : raw.images || raw.photos || raw.items;
if (!Array.isArray(list)) {
  console.error("manifest.json did not contain an image list.");
  process.exit(1);
}

function slugOf(item, index) {
  const explicit = item.slug || item.id || item.key || item.name;
  if (explicit) return String(explicit).replace(/\.(webp|jpe?g)$/i, "");
  const file = item.file || item.src || item.path || "";
  const base = path.basename(String(file), path.extname(String(file)));
  return base.replace(/-(800|1600)$/, "") || `photo-${index + 1}`;
}

const photosDir = path.join(root, "public", "photos");
fs.mkdirSync(photosDir, { recursive: true });

function findFile(slug, width, ext) {
  const wanted = new Set([
    `${slug}-${width}.${ext}`,
    `${slug}_${width}.${ext}`,
    `${width}/${slug}.${ext}`,
    `${slug}.${ext}`,
  ]);
  return files.find((file) => {
    const rel = path.relative(temp, file).split(path.sep).join("/");
    const base = path.basename(file);
    if (ext === "jpg" && width === "full") {
      return base === `${slug}.jpg` || base === `${slug}.jpeg` || rel.endsWith(`/${slug}.jpg`);
    }
    return [...wanted].some((name) => base === name || rel.endsWith(`/${name}`) || rel.endsWith(name));
  });
}

const images = list.map((item, index) => {
  const slug = slugOf(item, index);
  const category = String(item.category || item.kind || "").toLowerCase();
  const alt = item.alt || item.altText || item.description;
  if (!alt) {
    console.error(`Missing alt text for ${slug}`);
    process.exit(1);
  }
  if (category !== "property" && category !== "construction") {
    console.error(`Unexpected category "${category}" for ${slug}`);
    process.exit(1);
  }
  const hero = Boolean(item.hero || item.isHero || item.heroFlag);
  const primary = Boolean(item.primary) || slug === "downtown-dusk-courthouse-river";

  const pairs = [
    ["1600", "webp", `${slug}-1600.webp`],
    ["800", "webp", `${slug}-800.webp`],
  ];
  for (const [width, ext, destName] of pairs) {
    const source = findFile(slug, width, ext);
    if (!source) {
      console.error(`Missing ${width}px ${ext} for ${slug}`);
      process.exit(1);
    }
    fs.copyFileSync(source, path.join(photosDir, destName));
  }
  if (hero) {
    const jpg = findFile(slug, "full", "jpg") || files.find((file) => {
      const base = path.basename(file).toLowerCase();
      return base.startsWith(slug.toLowerCase()) && (base.endsWith(".jpg") || base.endsWith(".jpeg"));
    });
    if (jpg) fs.copyFileSync(jpg, path.join(photosDir, `${slug}.jpg`));
  }

  return { slug, category, alt, hero, ...(primary ? { primary: true } : {}) };
});

if (!images.some((image) => image.primary)) {
  const hero = images.find((image) => image.hero) || images[0];
  hero.primary = true;
}

fs.writeFileSync(
  path.join(root, "portfolio", "manifest.json"),
  JSON.stringify({ images }, null, 2) + "\n",
);

console.log(`Unpacked ${images.length} photographs from ${archive}`);
for (const image of images) {
  console.log(`  ${image.category}${image.hero ? " hero" : ""}${image.primary ? " primary" : ""}  ${image.slug}`);
  console.log(`    ${image.alt}`);
}
