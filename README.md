# Vishnu V Unnikrishnan · Portfolio

A recruiter-focused portfolio that combines three CVs (AI Engineer, Data Analyst, Software Developer) into one site. A **role lens** re-tailors the page for each role, and every role has its own link to send to recruiters:

| Link | Opens on |
| --- | --- |
| `/` | Overall profile |
| `/ai` | AI Engineer view and CV |
| `/data` | Data Analyst view and CV |
| `/dev` | Software Developer view and CV |

Case studies: `/work/shopassist`, `/work/fraudshield`, `/work/documind`, `/work/ecommerce-analytics`.

## Tech

- [Astro](https://astro.build) 7, TypeScript, plain CSS with design tokens. The site is fully static: no server, no database.
- Fonts are self-hosted (Fraunces, Geist, Geist Mono), so there are no third-party font requests.
- JavaScript is used only for the role lens, project list toggle, mobile menu, copy button, contact form, demo wake-up, the command palette and the case-study demos. Without JavaScript every page still works (the palette button and demos are hidden).
- **Command palette:** press Ctrl+K (⌘K on Mac) or the Search button to jump to sections, role views and case studies, download a CV or copy contact details. Commands live in `src/components/CommandPalette.astro`.
- **Live GitHub activity:** the home page shows a contribution graph and the most recently pushed public repositories, fetched from GitHub at build time (`src/lib/github.ts`). No token reaches the browser. If GitHub was unreachable during the build, or the snapshot is more than a day old, the browser fetches the public repository list itself (cached for the session); if that fails too, the build snapshot and a link to the profile stay. The graph follows the role colour, and the developer view shows the full list.
- **Case-study demos:** each case study has a small interactive, clearly labelled illustrative demo in `src/components/demos/`. They use made-up data and run entirely in the browser.
- Tests: Playwright browser tests and axe accessibility checks, on desktop and mobile, in light and dark mode.

Tailwind was planned in the blueprint but left out: the design system is small enough that plain CSS tokens are simpler and add no dependency.

## Project structure

```
public/
  cv/              the three CV PDFs (replace these files to update the CVs)
  images/          photo used in structured data
  og.png           share preview image (1200 x 630)
  _headers         security and caching headers for Cloudflare Pages
src/
  assets/          profile photo (optimised to WebP at build time)
  components/      Header, Hero, RoleLens, ProofStrip, Work, GitHubActivity, Experience, Skills, Contact, Footer, Icon, Home
  lib/github.ts    build-time GitHub fetch (repositories and contribution calendar)
  content/
    profile.ts     ALL site content: contact details, roles, projects, experience, skills, education
    work/          the four case studies in Markdown
  layouts/         BaseLayout (meta tags, Open Graph, Person structured data)
  pages/           index, [role] (ai, data, dev), work/[slug], 404, robots.txt
  scripts/         role lens and entrance animation
  styles/          global.css: colours, type scale, spacing tokens
tests/             site.spec.ts, features.spec.ts, github.spec.ts, fixtures/
```

## Editing content

Almost everything lives in `src/content/profile.ts`:

- **Visa, availability, phone, email:** the `site` object at the top. When the visa changes, update `visa` and `visaShort`.
- **A new project:** add an entry to `projects`. `order` sets its position in each view; leave a view out to hide it there.
- **A new case study:** add a Markdown file to `src/content/work/` with the same front matter as the others, and set `caseStudy: true` on the project.
- **New CVs:** replace the PDFs in `public/cv/` and keep the file names.
- Update `site.updated` so the footer date is right.

## Run it locally

Requires Node.js 22 or later.

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # type check + build to dist/
npm run preview    # serve the built site
npm test           # browser tests; run `npx playwright install chromium` once before the first run
```

## Environment variables

Copy `.env.example` to `.env` for local use, and set the same values in the hosting dashboard.

| Variable | Needed | What it does |
| --- | --- | --- |
| `SITE_URL` | Yes, once you know the final address | Used for canonical links, sitemap and share previews. Defaults to `https://me.visxnu.workers.dev`. |
| `GITHUB_TOKEN` | Recommended, build only | Any GitHub token with **no scopes** (a fine-grained token with public read access). Avoids GitHub's 60-requests-an-hour limit on shared build machines and gives exact contribution counts. Set it as a **build secret**; it is never sent to the browser. Without it the build reads the public profile instead and still works. |
| `GITHUB_FIXTURE` | Tests only | Path to a JSON snapshot used instead of the network (`tests/fixtures/github.json`). |
| `GITHUB_OFFLINE` | Optional | Set to `1` to skip GitHub during local builds. |
| `PUBLIC_WEB3FORMS_KEY` | Optional | Sends contact-form messages to your inbox through [Web3Forms](https://web3forms.com) (free). Without it, the form opens the visitor’s email app with the message filled in. The key is designed to be public. |

## Deploy to Cloudflare (free)

The repo includes `wrangler.jsonc`, which serves the built `dist/` folder as static assets on Cloudflare Workers. No server code runs.

1. In the [Cloudflare dashboard](https://dash.cloudflare.com), go to **Workers & Pages → Create → Import a repository**, and choose `visxnu/vishnu-portfolio`.
2. Build command: `npm run build`. Deploy command: `npx wrangler deploy`.
3. Under **Settings → Build → Variables and secrets**, add `SITE_URL` = your site address (for example `https://me.visxnu.workers.dev`), and optionally `PUBLIC_WEB3FORMS_KEY`. Then redeploy.
4. Every push to `main` redeploys automatically.
5. The GitHub section is a snapshot from the last build, refreshed in the browser when older than a day. To keep the contribution graph current too, add a daily rebuild: in Cloudflare, create a deploy hook under **Settings → Build → Deploy hooks** (if offered for your project), then add its URL as the `CF_DEPLOY_HOOK_URL` repository secret on GitHub. The included `rebuild.yml` workflow calls it every day and does nothing without the secret.

Cloudflare Pages also works: framework preset **Astro**, build command `npm run build`, output directory `dist`.

### Contact form setup (2 minutes)

1. Go to [web3forms.com](https://web3forms.com), enter the email address that should receive messages, and copy the access key it sends you.
2. Add it as `PUBLIC_WEB3FORMS_KEY` in Cloudflare Pages, then redeploy.

## Notes

- The ShopAssist and FraudShield demos run on Render’s free tier, which sleeps. The site pings both demos in the background when the project list comes into view, and tells visitors the first load can take up to a minute.
- The E-commerce analytics and A/B test projects have no public code yet; the site says so. Add `repo` links in `profile.ts` when they are published.
