import { Request, Response } from "express";
import { prisma } from "../config/db";
import { siteUrl } from "../utils/mailer";

const xmlEscape = (value: string) => value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!);

const STATIC_PAGES: Array<[string, string]> = [
  ["/", "daily"],
  ["/shop", "daily"],
  ["/about", "monthly"],
  ["/contact", "monthly"],
  ["/faq", "monthly"],
  ["/policies/shipping", "yearly"],
  ["/policies/returns", "yearly"],
  ["/policies/terms", "yearly"],
  ["/policies/privacy", "yearly"],
];

/** sitemap.xml for the storefront. Served by the API and proxied to the storefront domain by the Cloudflare worker. */
export const getSitemap = async (_req: Request, res: Response): Promise<void> => {
  const [products, categories, collections] = await Promise.all([
    prisma.product.findMany({ where: { isActive: true }, select: { slug: true, updatedAt: true } }),
    prisma.category.findMany({ where: { isActive: true, products: { some: { isActive: true } } }, select: { slug: true, updatedAt: true } }),
    prisma.collection.findMany({ where: { isActive: true, products: { some: { isActive: true } } }, select: { slug: true, updatedAt: true } }),
  ]);
  const entry = (path: string, changefreq: string, lastmod?: Date) =>
    `<url><loc>${xmlEscape(siteUrl(path))}</loc>${lastmod ? `<lastmod>${lastmod.toISOString().slice(0, 10)}</lastmod>` : ""}<changefreq>${changefreq}</changefreq></url>`;
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...STATIC_PAGES.map(([path, freq]) => entry(path, freq)),
    ...categories.map((c) => entry(`/category/${c.slug}`, "weekly", c.updatedAt)),
    ...collections.map((c) => entry(`/shop?collection=${encodeURIComponent(c.slug)}`, "weekly", c.updatedAt)),
    ...products.map((p) => entry(`/product/${p.slug}`, "weekly", p.updatedAt)),
    "</urlset>",
  ].join("\n");
  res.set("Content-Type", "application/xml; charset=utf-8");
  res.set("Cache-Control", "public, max-age=3600");
  res.send(xml);
};
