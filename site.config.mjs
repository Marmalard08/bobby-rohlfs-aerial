/**
 * Business details live here. The page title, copy, links, and
 * schema.org markup are generated from this file.
 */
export const site = {
  name: "Bobby Rohlfs Aerial",
  owner: "Bobby Rohlfs",
  locality: "Troy",
  region: "OH",
  phoneDisplay: "937-570-9844",
  phoneTel: "+19375709844",
  email: "Bobbyrohlfs8@gmail.com",
  aircraft: "DJI Mini 2",
  /**
   * Public site URL, no trailing slash.
   * Used for canonical, Open Graph, sitemap, and JSON-LD.
   * Replace this when the site moves to a lasting host.
   */
  url: "https://72de722538b70c.app.lhr.life",
  /**
   * Google Search Console HTML-tag verification.
   * Leave this empty until Search Console gives you a code.
   * Paste only the content value, not a made-up token.
   */
  searchConsoleVerification: "",
  tagline:
    "Aerial photo and video for property and construction in Troy, Dayton, and the Miami Valley.",
  serviceAreaSentence:
    "Service area: Troy, Dayton, Tipp City, Piqua, Sidney, Vandalia, Huber Heights, Springfield, and the surrounding Miami Valley.",
  areas: [
    { type: "City", name: "Troy" },
    { type: "City", name: "Dayton" },
    { type: "AdministrativeArea", name: "Miami Valley" },
    { type: "City", name: "Tipp City" },
    { type: "City", name: "Piqua" },
    { type: "City", name: "Sidney" },
    { type: "City", name: "Vandalia" },
    { type: "City", name: "Huber Heights" },
    { type: "City", name: "Springfield" },
  ],
};

export function pageTitle() {
  return `Drone & Aerial Photography in Troy & Dayton, Ohio | ${site.name}`;
}

export function pageDescription() {
  return "Aerial drone photography and video in Troy and Dayton, Ohio. Property listings and construction progress across the Miami Valley. Contact for a quote.";
}
