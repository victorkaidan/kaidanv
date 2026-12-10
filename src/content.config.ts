import { glob } from 'astro/loaders';
import { defineCollection, z, type ImageFunction } from 'astro:content';

const imageSchema = (_image: ImageFunction) =>
    z.object({
        // Plain URL string pointing into public/ (e.g. /uploads/2019/12/cover.png).
        // We don't run frontmatter images through Astro's asset pipeline — the
        // migrated case study images are already sized correctly from WordPress,
        // and BaseHead handles string srcs directly for OG meta.
        src: z.string(),
        alt: z.string().optional()
    });

const seoSchema = (image: ImageFunction) =>
    z.object({
        title: z.string().min(5).max(120).optional(),
        description: z.string().min(15).max(160).optional(),
        image: imageSchema(image).optional(),
        pageType: z.enum(['website', 'article']).default('website')
    });

const blog = defineCollection({
    loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
    schema: ({ image }) =>
        z.object({
            title: z.string(),
            excerpt: z.string().optional(),
            publishDate: z.coerce.date(),
            updatedDate: z.coerce.date().optional(),
            isFeatured: z.boolean().default(false),
            tags: z.array(z.string()).default([]),
            seo: seoSchema(image).optional()
        })
});

const pages = defineCollection({
    loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/pages' }),
    schema: ({ image }) =>
        z.object({
            title: z.string(),
            seo: seoSchema(image).optional()
        })
});

const projects = defineCollection({
    loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/projects' }),
    schema: ({ image }) =>
        z.object({
            title: z.string(),
            // Optional H1 for the project page when it should differ from the
            // name used in listings and "View next" (which keep `title`).
            pageTitle: z.string().optional(),
            // Optional line above the H1 (company · year · domain) and line
            // under it (one sentence on what the product is). Victor,
            // 2026-11-15, first used on the Developer Platform case.
            eyebrow: z.string().optional(),
            subtitle: z.string().optional(),
            // Optional hero under the title, shown in a full-width band
            // (CaseHero.astro). `src` is an image or an .mp4 clip (played
            // like AutoVideo); `poster` is for clips; `background` is the
            // band colour, any CSS colour, black by default. Victor,
            // 2026-11-15, Figma frame 68:428. Pages with a hero also get
            // that frame's header spacing (see pages/projects/[id].astro).
            hero: z
                .object({
                    src: z.string(),
                    poster: z.string().optional(),
                    alt: z.string(),
                    background: z.string().optional(),
                    // Corner radius of the hero media in px; 8 by default
                    // for every case (Victor, 2026-12-10, was 4).
                    radius: z.number().optional()
                })
                .optional(),
            description: z.string().optional(),
            // Optional lines for the hover rail of the project index at the top
            // of every case study: `navSubtitle` (short: the company the work was done at) above
            // `navDescription` (2-3 lines on what the project is and how it
            // ended). The rail falls back to `description` without them.
            navSubtitle: z.string().optional(),
            navDescription: z.string().optional(),
            // Optional card image on /projects/ and in "View next" (Victor,
            // 2026-11-05). Without it the card falls back to seo.image, which
            // stays the social preview either way.
            thumbnail: z.object({ src: z.string(), alt: z.string().optional() }).optional(),
            publishDate: z.coerce.date(),
            isFeatured: z.boolean().default(false),
            // When true, the page still builds at /projects/<slug>/ so the direct
            // link works, but the project is hidden from the listing, featured
            // grid, sitemap, and gets a noindex meta. Use for private case
            // studies you only want to share via a known URL.
            draft: z.boolean().default(false),
            seo: seoSchema(image).optional()
        })
});

const leadership = defineCollection({
    loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/leadership' }),
    schema: ({ image }) =>
        z.object({
            title: z.string(),
            // Optional display subtitle: rendered under the H1 on the article
            // page in a smaller size, and appended to the title (" - subtitle")
            // in the "Read next" link at the bottom of the previous article.
            subtitle: z.string().optional(),
            // Optional short label for the section index at the top of every
            // Leadership page. Kept to one line on a phone so the index doesn't
            // push the article's H1 below the fold. Falls back to `title`.
            navTitle: z.string().optional(),
            // Optional line shown above the description when the entry is
            // hovered in the section index - the part of the full title that
            // the short navTitle leaves out (e.g. "From UI to Intelligence").
            navSubtitle: z.string().optional(),
            description: z.string().optional(),
            publishDate: z.coerce.date(),
            isFeatured: z.boolean().default(false),
            // Same draft semantics as projects: the page still builds at
            // /leadership/<slug>/ so a direct link works, but the entry is hidden
            // from the section listing and sitemap, and gets a noindex meta.
            draft: z.boolean().default(false),
            seo: seoSchema(image).optional()
        })
});

export const collections = { blog, pages, projects, leadership };
