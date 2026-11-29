import { Router } from "express";
import { env } from "../config/env.js";
import { Product } from "../models/Product.js";

const router = Router();

const baseUrl = (): string =>
  (env.FRONTEND_URL.split(",")[0] ?? "").trim().replace(/\/$/, "");

router.get("/robots.txt", (_req, res) => {
  res
    .type("text/plain")
    .send(
      `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /cart\nDisallow: /checkout\nDisallow: /order\nDisallow: /api/\nSitemap: ${baseUrl()}/sitemap.xml\n`,
    );
});

router.get("/sitemap.xml", async (_req, res) => {
  const base = baseUrl();
  const pages = ["/", "/privacy", "/terms", "/shipping-returns"];
  const products = await Product.find({ visible: true })
    .select("slug updatedAt")
    .lean();
  const urls = [
    ...pages.map((p) => `  <url><loc>${base}${p}</loc></url>`),
    ...products.map(
      (p) =>
        `  <url><loc>${base}/product/${encodeURIComponent(p.slug)}</loc><lastmod>${p.updatedAt.toISOString()}</lastmod></url>`,
    ),
  ];
  res
    .type("application/xml")
    .send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>`,
    );
});

export default router;
