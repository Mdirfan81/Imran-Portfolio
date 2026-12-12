import fs from "node:fs";
import path from "node:path";
import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

/**
 * SEO plumbing (§10): absolute URLs in index.html, plus sitemap.xml and
 * robots.txt generated from the project files — adding a project file adds
 * its URL, no list to maintain. Set SITE_URL in .env (see .env.example).
 */
function seo(siteUrl: string, hasCv: boolean): Plugin {
  const dir = path.resolve(__dirname, "src/content/projects");
  const slugs = () =>
    fs
      .readdirSync(dir)
      .filter((f) => f.endsWith(".ts"))
      // The slug inside the file is the real URL; the file name can differ.
      .map((f) => {
        const src = fs.readFileSync(path.resolve(dir, f), "utf8");
        return /\bslug:\s*["'`]([^"'`]+)["'`]/.exec(src)?.[1] ?? f.replace(/\.ts$/, "");
      });
  return {
    name: "portfolio-seo",
    transformIndexHtml: (html) =>
      html
        .replaceAll("__SITE_URL__", siteUrl)
        .replace("__CV_LINK__", hasCv ? ' · <a style="color: #38bdf8" href="/cv.pdf">Download CV</a>' : ""),
    generateBundle() {
      const today = new Date().toISOString().slice(0, 10);
      const urls = ["/", ...slugs().map((s) => `/projects/${s}`)];
      this.emitFile({
        type: "asset",
        fileName: "sitemap.xml",
        source:
          `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
          urls.map((u) => `  <url><loc>${siteUrl}${u}</loc><lastmod>${today}</lastmod></url>`).join("\n") +
          `\n</urlset>\n`,
      });
      this.emitFile({
        type: "asset",
        fileName: "robots.txt",
        source: `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`,
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const siteUrl = (env.SITE_URL || "https://mdimrankhan.com").replace(/\/$/, "");
  // Without the file every "Download CV" button becomes "Request CV" (email).
  const hasCv = fs.existsSync(path.resolve(__dirname, "public/cv.pdf"));
  if (!hasCv) console.warn("\n⚠ public/cv.pdf is missing: CV buttons open an email request instead of a download.\n");
  return {
    define: { __HAS_CV__: JSON.stringify(hasCv) },
    plugins: [react(), tailwindcss(), seo(siteUrl, hasCv)],
    build: {
      target: "es2020",
      rollupOptions: {
        output: {
          // three.js and R3F only load with the hero scene or a model viewer.
          // React gets its own chunk: grouping by package name would otherwise
          // drag React into the r3f chunk and preload all of three.js.
          manualChunks(id) {
            // Vite's lazy-import helper must not land in a 3D chunk either.
            if (id.includes("vite/preload-helper") || id.includes("vite/modulepreload-polyfill")) return "react";
            if (!id.includes("node_modules")) return undefined;
            // zustand & co. are shared with R3F; keep them out of the 3D chunk.
            if (/node_modules[\\/](react|react-dom|scheduler|zustand|use-sync-external-store|@babel[\\/]runtime)[\\/]/.test(id))
              return "react";
            if (/node_modules[\\/](three|three-stdlib|three-mesh-bvh)[\\/]/.test(id)) return "three";
            if (/node_modules[\\/]@react-three[\\/]/.test(id)) return "r3f";
            return undefined;
          },
        },
      },
    },
  };
});
