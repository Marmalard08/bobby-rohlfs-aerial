import { defineConfig } from "vite";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { site, pageTitle, pageDescription } from "./site.config.mjs";

const root = path.dirname(fileURLToPath(import.meta.url));
const pagesBase = "/bobby-rohlfs-aerial/";

function publicUrl(relativePath) {
  return `${pagesBase}${String(relativePath).replace(/^\.?\//, "")}`;
}
const manifestPath = path.join(root, "portfolio", "manifest.json");
const photosDir = path.join(root, "public", "photos");

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
  });
}

function readSize(filePath) {
  if (!fs.existsSync(filePath)) return null;
  const buf = fs.readFileSync(filePath);
  if (buf.length >= 12 && buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") {
    const chunk = buf.toString("ascii", 12, 16);
    if (chunk === "VP8X" && buf.length >= 30) {
      return { width: 1 + buf.readUIntLE(24, 3), height: 1 + buf.readUIntLE(27, 3) };
    }
    if (chunk === "VP8 " && buf.length >= 30) {
      return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
    }
    if (chunk === "VP8L" && buf.length >= 25) {
      const bits = buf.readUInt32LE(21);
      return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
    }
  }
  if (buf.length > 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    let offset = 2;
    while (offset + 8 < buf.length) {
      if (buf[offset] !== 0xff) {
        offset += 1;
        continue;
      }
      const marker = buf[offset + 1];
      if (marker === 0xd8 || marker === 0xd9) {
        offset += 2;
        continue;
      }
      const length = buf.readUInt16BE(offset + 2);
      if (marker >= 0xc0 && marker <= 0xc3) {
        return { height: buf.readUInt16BE(offset + 5), width: buf.readUInt16BE(offset + 7) };
      }
      offset += 2 + length;
    }
  }
  return null;
}

function loadImages() {
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  return manifest.images.map((image) => {
    const webp1600 = `photos/${image.slug}-1600.webp`;
    const webp800 = `photos/${image.slug}-800.webp`;
    const jpg = `photos/${image.slug}.jpg`;
    const size =
      readSize(path.join(photosDir, `${image.slug}-1600.webp`)) ||
      readSize(path.join(photosDir, `${image.slug}-800.webp`)) ||
      readSize(path.join(photosDir, `${image.slug}.jpg`)) ||
      { width: 1600, height: 1067 };
    return {
      ...image,
      webp1600,
      webp800,
      jpg: fs.existsSync(path.join(photosDir, `${image.slug}.jpg`)) ? jpg : null,
      hasWebp: fs.existsSync(path.join(photosDir, `${image.slug}-1600.webp`)),
      width: size.width,
      height: size.height,
    };
  });
}

function pictureHtml(image, { sizes, eager }) {
  const alt = escapeHtml(image.alt);
  const srcset = `${publicUrl(image.webp800)} 800w, ${publicUrl(image.webp1600)} 1600w`;
  const fallback = publicUrl(image.jpg || image.webp800);
  const loading = eager ? "" : ' loading="lazy"';
  const priority = eager ? ' fetchpriority="high"' : "";
  const webp = `<source type="image/webp" srcset="${srcset}" sizes="${sizes}">`;
  return `<picture>${webp}<img src="${fallback}" alt="${alt}" width="${image.width}" height="${image.height}"${loading}${priority} decoding="async"></picture>`;
}

function renderPortfolio(images) {
  return images
    .map((image, index) => {
      const label = image.category === "construction" ? "Construction" : "Property";
      return `<button class="tile" type="button" data-index="${index}" data-category="${escapeHtml(image.category)}" data-alt="${escapeHtml(image.alt)}" data-full="${publicUrl(image.webp1600)}"${image.jpg ? ` data-fallback="${publicUrl(image.jpg)}"` : ""}>
        ${pictureHtml(image, { sizes: "(min-width: 980px) 33vw, (min-width: 640px) 50vw, 100vw", eager: false })}
        <span class="tile-label">${label}</span>
        <span class="tile-fallback">${escapeHtml(image.alt)}</span>
      </button>`;
    })
    .join("\n");
}

function renderHero(image) {
  if (!image) return "";
  return pictureHtml(image, { sizes: "100vw", eager: true });
}

function jsonLd(images) {
  const url = site.url.replace(/\/$/, "");
  const hero = images.find((image) => image.primary) || images.find((image) => image.hero) || images[0];
  const imageUrl = hero ? `${url}/${hero.jpg || hero.webp1600}` : url;
  const data = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": `${url}/#business`,
    name: site.name,
    description: pageDescription(),
    url: `${url}/`,
    image: imageUrl,
    telephone: site.phoneTel,
    email: site.email,
    address: {
      "@type": "PostalAddress",
      addressLocality: site.locality,
      addressRegion: site.region,
      addressCountry: "US",
    },
    areaServed: site.areas.map((area) => {
      if (area.type === "City") {
        return {
          "@type": "City",
          name: area.name,
          containedInPlace: { "@type": "State", name: "Ohio" },
        };
      }
      return { "@type": area.type, name: area.name };
    }),
    founder: { "@type": "Person", name: site.owner },
  };
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

function writeCrawlFiles() {
  const url = site.url.replace(/\/$/, "");
  fs.mkdirSync(path.join(root, "public"), { recursive: true });
  fs.writeFileSync(
    path.join(root, "public", "robots.txt"),
    `User-agent: *\nAllow: /\n\nSitemap: ${url}/sitemap.xml\n`,
  );
  fs.writeFileSync(
    path.join(root, "public", "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>${url}/</loc>\n  </url>\n</urlset>\n`,
  );
}

function sitePlugin() {
  return {
    name: "bobby-rohlfs-site",
    buildStart() {
      writeCrawlFiles();
    },
    transformIndexHtml: {
      order: "pre",
      handler(html) {
        const images = loadImages();
        const hero = images.find((image) => image.primary) || images.find((image) => image.hero) || images[0];
        const url = site.url.replace(/\/$/, "");
        const title = pageTitle();
        const description = pageDescription();
        const ogImage = hero ? `${url}/${hero.jpg || hero.webp1600}` : `${url}/`;
        const verification = String(site.searchConsoleVerification || "").trim();
        if (verification && !/^[\w.:-]{8,128}$/.test(verification)) {
          throw new Error("searchConsoleVerification must be the code from Google Search Console.");
        }
        const searchConsole = verification
          ? `<meta name="google-site-verification" content="${escapeHtml(verification)}" />`
          : "";
        const preload = hero?.hasWebp
          ? `<link rel="preload" as="image" href="${publicUrl(hero.webp1600)}" imagesrcset="${publicUrl(hero.webp800)} 800w, ${publicUrl(hero.webp1600)} 1600w" imagesizes="100vw" type="image/webp" fetchpriority="high">`
          : "";
        const missing = images.filter((image) => !image.hasWebp).length;
        if (missing) {
          this.warn(`${missing} portfolio photo${missing === 1 ? "" : "s"} missing from public/photos. Run npm run unpack when the archive is available.`);
        }
        return html
          .replaceAll("__TITLE__", escapeHtml(title))
          .replaceAll("__DESCRIPTION__", escapeHtml(description))
          .replaceAll("__URL__", escapeHtml(`${url}/`))
          .replaceAll("__OG_IMAGE__", escapeHtml(ogImage))
          .replaceAll("__OG_ALT__", escapeHtml(hero?.alt || site.name))
          .replaceAll("__PRELOAD__", preload)
          .replaceAll("__SEARCH_CONSOLE__", searchConsole)
          .replaceAll("__JSON_LD__", jsonLd(images))
          .replaceAll("__NAME__", escapeHtml(site.name))
          .replaceAll("__OWNER__", escapeHtml(site.owner))
          .replaceAll("__TAGLINE__", escapeHtml(site.tagline))
          .replaceAll("__PHONE__", escapeHtml(site.phoneDisplay))
          .replaceAll("__PHONE_TEL__", escapeHtml(site.phoneTel))
          .replaceAll("__EMAIL__", escapeHtml(site.email))
          .replaceAll("__LOCALITY__", escapeHtml(site.locality))
          .replaceAll("__AIRCRAFT__", escapeHtml(site.aircraft))
          .replaceAll("__AREA__", escapeHtml(site.serviceAreaSentence))
          .replaceAll("__HERO__", renderHero(hero))
          .replaceAll("__PORTFOLIO__", renderPortfolio(images));
      },
    },
  };
}

export default defineConfig({
  base: pagesBase,
  plugins: [sitePlugin()],
  server: { host: "0.0.0.0", port: 4327, strictPort: true, allowedHosts: true },
  preview: { host: "0.0.0.0", port: 4327, strictPort: true, allowedHosts: true },
  build: { outDir: "docs", emptyOutDir: true },
});
