import type { Plugin } from "vite";

/** The pages Google may show. The private spaces and the password pages are left out. */
const PAGES = [
  "", "about", "committee", "gallery", "events", "news", "services", "guide", "faculties", "documents", "faq", "contact",
  "census", "marketplace", "opportunities", "alumni", "partners", "temoignages", "calendrier", "urgences", "soutenir",
  "rdc", "rdc-timeline", "confidentialite",
];

/**
 * Writes the address of the site for Google and for shared links. It comes from SITE_DOMAIN, given when the site is
 * put online (deploy/.env). Without it, the pages are complete but name no address.
 */
export const siteAddress = (domain = process.env.SITE_DOMAIN): Plugin => {
  const site = domain && domain !== "localhost" ? `https://${domain}` : "";
  return {
    name: "site-address",
    apply: "build",
    transformIndexHtml: () => [
      { tag: "meta", attrs: { property: "og:image", content: `${site}/partage.jpg` }, injectTo: "head" as const },
      ...(site ? [{ tag: "meta", attrs: { property: "og:url", content: `${site}/` }, injectTo: "head" as const }] : []),
    ],
    generateBundle() {
      const robots = ["User-agent: *", "Allow: /", "Disallow: /portal", "Disallow: /president", "Disallow: /reinitialiser-mot-de-passe/"];
      if (site) {
        robots.push(`Sitemap: ${site}/sitemap.xml`);
        const urls = PAGES.map((page) => `  <url><loc>${site}/${page}</loc></url>`).join("\n");
        this.emitFile({ type: "asset", fileName: "sitemap.xml", source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n` });
      }
      this.emitFile({ type: "asset", fileName: "robots.txt", source: `${robots.join("\n")}\n` });
    },
  };
};
