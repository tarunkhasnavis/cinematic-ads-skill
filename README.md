# Cinematic ads skill

Turn product assets into editable HTML motion ads, then export MP4s for X and Meta. Includes the `cinematic-html-decks` agent skill, deck and continuous-story starters, and a deterministic ad export kit.

Read the walkthrough: **[turn your product repo into motion ads](article/from-product-to-motion-ads.md)**.

The skill helps an agent choose a product story, write concrete copy, preserve a brand, and coordinate the animation. It is not an automatic repo-to-ad service. You supply the product facts and assets, review the creative, and choose the placements.

## Install the skill

Install from [tarunkhasnavis/cinematic-ads-skill](https://github.com/tarunkhasnavis/cinematic-ads-skill) with the [Skills CLI](https://www.skills.sh/docs/cli):

```bash
npx skills add tarunkhasnavis/cinematic-ads-skill --skill cinematic-html-decks
```

Choose the agent and installation scope in the CLI. You can also copy the **entire** `skills/cinematic-html-decks` directory into your agent's supported skills location; for Codex, a repository-scoped location is `.agents/skills/cinematic-html-decks`.

The complete skill includes its references, original artwork, deck runtime, story progress helpers, and `assets/ad-kit`. An installed skill can copy that kit into a new project and run its own `npm ci`; it does not need this repository to stay at its original path.

Example request:

```text
Use cinematic-html-decks to make a 12-second ad for this product.
Use the repo's actual branding, product UI and supported claims.
Keep the headline and benefit visible while the product action plays
beside or below them. Compose X square and Meta vertical versions.
Deliver editable HTML, verified MP4s, posters and separate post copy.
```

Read the short [walkthrough](article/from-product-to-motion-ads.md) for the Cashew example and a starter prompt.

## Try the example

**Stillroom** is a fictional photo-editing product. Its 12-second demo keeps the headline visible while the product compares two edits and keeps a selection. It uses original SVG artwork and system fonts; no Cashew assets are required.

[![Stillroom square demo](exports/stillroom-x-square-poster.png)](exports/stillroom-x-square.mp4)

[Watch the square demo](exports/stillroom-x-square.mp4) · [Feed demo](exports/stillroom-meta-feed.mp4) · [Vertical demo](exports/stillroom-meta-vertical.mp4)

### Prerequisites

- Node.js 22+ and npm.
- `ffmpeg` and `ffprobe` on your PATH, with the `libx264` and AAC encoders available. For example, `brew install ffmpeg` on macOS or `sudo apt-get install ffmpeg` on Debian/Ubuntu. See [FFmpeg downloads](https://ffmpeg.org/download.html) for other systems.
- Playwright Chromium, installed below. Linux may need browser system dependencies via `npx playwright install --with-deps chromium`.

Clone the repository to run the example:

```bash
git clone https://github.com/tarunkhasnavis/cinematic-ads-skill.git
cd cinematic-ads-skill
npm ci
npx playwright install chromium
npm test
npm run export -- --html examples/index.html --preset all
npm run verify -- --all
```

The exporter renders each timestamp directly, so encoding time does not determine animation timing. Outputs go to `exports/`. Keep the poster and export manifest with the MP4s.

To render just one placement:

```bash
npm run export -- --html examples/index.html --preset x-square
npm run export -- --html examples/index.html --preset meta-feed
npm run export -- --html examples/index.html --preset meta-vertical
```

The example has a deliberate layout for each shape. `x-square` is 1080 × 1080, `meta-feed` is 1080 × 1350, and `meta-vertical` is 1080 × 1920, at 30 fps. These are project presets; see [current platform guidance and upload steps](docs/platform-export.md) for recommendations, limits, safe areas, and placement previews.

The default output has no audio. `--silent-audio` adds a silent AAC track if an uploader needs one; this is not a universal platform requirement.

### Preview a moment

Start the local preview:

```bash
npm run preview
```

Open the printed URL and add `&t=4.5` to inspect a held frame. Change `preset=x-square` to `preset=meta-feed` or `preset=meta-vertical` to inspect the other compositions. The exporter selects dimensions independently of your browser window.

## Use your own HTML

Your page must expose `window.CinematicAd.duration` and a `render(timeSeconds, { width, height, preset })` method. Rendering must completely derive the visible frame from that time, including canvas effects and counters. Await fonts and images before capturing. Do not rely on a free-running CSS animation or a frame accumulated from a previous call.

```bash
npm run export -- --html path/to/your-ad.html --preset all
```

Use trusted local HTML and keep its assets in the HTML file’s directory or subdirectories; the export server does not serve parent directories. Remote resource requests are blocked. Recompose every requested shape, inspect transitions and holds, and review the actual MP4. See the [motion-ad guide](skills/cinematic-html-decks/references/motion-ads.md) for the full contract and design workflow.

## What is included

| Path | Purpose |
| --- | --- |
| `skills/cinematic-html-decks/` | Self-contained installable skill and starters |
| `scripts/`, `tests/` | Exporter, verifier and checks |
| `examples/` | Original Stillroom example |
| `exports/` | Example MP4s, posters and manifests |
| `article/` | Full article and short launch post |
| `docs/platform-export.md` | X/Meta guidance, checked December 1, 2026 |
| `docs/verification.md` | Actual package verification and limits |
| `docs/publishing.md` | GitHub and article publication handoff |

## Credits and license

The design guidance grew from Cashew creative iterations and studies of the [Cronos keynote](https://super.gamma.app/presentations/cronos-2027-keynote-v2/index.html) and [Brace's Instinct presentation](https://www.brace.so/blog/the-instinct-behind-instinct). The article follows the tutorial structure of [Imran Jami's webpage-to-video post](https://x.com/imranjami/status/2127103955398541554).

The package contains independently authored code, instructions, and neutral sample artwork. It does not include those reference sites' source bundles, brand assets, or Cashew's private project context. See [NOTICE](NOTICE) and [MIT license](LICENSE). Third-party dependencies keep their own licenses.
