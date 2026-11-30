# Bobby Rohlfs Aerial

Single-page site for Bobby Rohlfs, a Part 107 remote pilot in Troy, Ohio. Aerial photo and video for property listings and construction progress. No prices are listed.

The business name, phone, email, service area, and public URL live in `site.config.mjs`. Change them there.

## Run locally

```bash
npm install
npm run dev
```

The dev server listens on port 4327.

## Photographs

Portfolio files belong in `public/photos/`, named from `portfolio/manifest.json`:

- `{slug}-800.webp`
- `{slug}-1600.webp`
- `{slug}.jpg` for the two hero images

`npm run unpack` reads Bobby's archive (`portfolio-images.tar.gz`, or `/agent/uploads/portfolio-images.tar_b9f9.gz`) and fills those paths from `manifest.json`, including the alt text.

## Build

```bash
npm run build
```

The static site is written to `docs/`. GitHub Pages can publish that folder from the `main` branch. Asset paths are relative, so the same build also works at a domain root.

`robots.txt` allows all crawlers. `sitemap.xml`, the canonical link, Open Graph tags, and the LocalBusiness JSON-LD all use `url` from `site.config.mjs`. Set that to the live address before you build, with no trailing slash. The page sends `index, follow`. It does not send `noindex`.

GitHub Pages on the connected account `Marmalard08` could not be created from this environment: the GitHub connection can read the account but cannot create a repository, and the GitHub CLI is not logged in. An anonymous Netlify deploy is password-protected and sends `noindex`. The current `url` is a temporary public address for this machine. When you have a lasting host, change `url` and run `npm run build` again. Publish the `docs/` folder. For GitHub Pages, use the `main` branch and the `/docs` folder.

## Google Search Console

The site does not include a verification code. Add one only after Search Console gives it to you:

1. In [Google Search Console](https://search.google.com/search-console), add the live URL as a property.
2. Choose the HTML tag method.
3. Copy the `content` value from the meta tag Google shows. Do not invent a code, and do not paste the whole tag.
4. In `site.config.mjs`, set `searchConsoleVerification` to that value.
5. Run `npm run build` and publish `docs/` again.
6. Back in Search Console, click Verify.

When the field is empty, the built page has no `google-site-verification` tag. After you paste a real code, the build adds:

```html
<meta name="google-site-verification" content="the code from Search Console" />
```
