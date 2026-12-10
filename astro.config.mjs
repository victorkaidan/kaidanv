import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import fs from 'node:fs';
import path from 'node:path';
import siteConfig from './src/data/site-config';

// Collect URL paths of draft entries at config-load time so the sitemap
// integration can omit them. We don't have access to astro:content here, so we
// read frontmatter directly with a minimal regex (no gray-matter dependency).
// Projects and Leadership share the same draft semantics and URL-from-slug
// mapping, so one scanner covers both.
function collectDraftPaths(dir, urlBase) {
    const paths = new Set();
    if (!fs.existsSync(dir)) return paths;
    for (const file of fs.readdirSync(dir)) {
        if (!/\.(md|mdx)$/.test(file)) continue;
        const raw = fs.readFileSync(path.join(dir, file), 'utf-8');
        const fm = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
        if (fm && /^\s*draft:\s*true\s*$/m.test(fm[1])) {
            paths.add(`${urlBase}/${file.replace(/\.(md|mdx)$/, '')}`);
        }
    }
    return paths;
}

// Password-protected pages (gated by a Pages Function in functions/): listed
// on the site, but kept out of the sitemap like drafts.
const privatePaths = ['/projects/sisense-ai-assistant'];

const draftPaths = new Set([
    ...collectDraftPaths('src/content/projects', '/projects'),
    ...collectDraftPaths('src/content/leadership', '/leadership'),
    ...privatePaths
]);

// https://astro.build/config
export default defineConfig({
    site: siteConfig.website,
    // The Thoughts & methods section opens on its default article, The Shared
    // Loop (Victor, 2026-11-05). 302, not 301: the default may change, and a
    // permanent redirect would stay cached in returning visitors' browsers.
    // In production Cloudflare answers from public/_redirects; this entry
    // covers `npm run dev` and leaves a meta-refresh page in the build.
    redirects: {
        '/leadership': { status: 302, destination: '/leadership/shared-loop/' }
    },
    vite: {
        plugins: [tailwindcss()],
        // Dev server only: pre-bundle medium-zoom at startup. It is imported
        // only by the case-study pages, so otherwise Vite discovers it mid-
        // session, re-optimizes, and a page still holding the old hash gets
        // "504 Outdated Optimize Dep" - click-to-zoom then silently stops
        // working on localhost. Production builds are not affected.
        optimizeDeps: {
            include: ['medium-zoom']
        }
    },
    integrations: [
        mdx(),
        sitemap({
            filter: (page) => {
                for (const draftPath of draftPaths) {
                    if (page.includes(`${draftPath}/`) || page.includes(draftPath)) return false;
                }
                return true;
            }
        })
    ]
});
