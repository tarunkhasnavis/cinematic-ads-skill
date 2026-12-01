# turn your product repo into motion ads

I started with Cashew’s website, a few lines of copy, and a presentation I liked. I wanted to see whether the same animation techniques could make good product ads.

The first versions had too much text. Several were basically the same ad with different products. Some had entire scenes that looked busy without explaining anything.

The useful part was working through those mistakes. We ended up with shorter copy, clearer visual stories, and a reusable skill for a coding agent. The package includes an HTML animation starter and a script that exports MP4s for X and Meta.

If you have a product repo, a website, or a deck, you probably already have much of the material you need: a visual identity, product screens, and a reason someone would use it.

Here’s how I’d turn that into an ad.

## what you need

- A coding agent that can read files, run commands, and inspect rendered pages.
- Your product’s branding, approved copy, and a few useful screens or images.
- The [cinematic-html-decks skill and export kit](../README.md).
- Node.js 22 or newer, Chromium through Playwright, and FFmpeg with `ffprobe` for video export.

You can start with a repo, but you don’t need one. A deck with accurate product information and assets can be enough. The agent still has to understand the product and choose what to show.

The included example is **Stillroom**, a fictional photo-editing product. Its original artwork lets you try the workflow without borrowing Cashew’s brand assets.

[![Stillroom example: a fixed headline above two edits of the same image](../exports/stillroom-x-square-poster.png)](../exports/stillroom-x-square.mp4)

[Watch the runnable example](../exports/stillroom-x-square.mp4).

## step 1: give the agent the product, not just an adjective

“Make it cinematic” was not a sufficient brief.

Give the agent the actual fonts, colors, screenshots, product behavior, and audience. If it has repo access, ask it to identify the relevant UI and assets before designing. If you give it a deck, tell it which claims are current.

Then choose one thing the ad should communicate.

For one Cashew ad, we landed on:

> Using AI to shop?
>
> Earn cash for it.

That gave the animation a job. Show the assistant connection, then show what getting cash back looks like.

It also made editing easier. A scene either helped explain that idea or it could go.

## step 2: make the motion show something happening

One of the better changes was replacing a generic product scene with a card that rises into view and shows the price changing, followed by the cash-back amount.

The viewer follows the same object through the sequence. They don’t have to work out how three unrelated images connect.

That principle travels well:

- A writing app can turn a rough paragraph into a useful revision.
- A scheduling app can move an available time into a confirmed meeting.
- A photo tool can compare two edits and keep the selected version.

These are different stories, even if they use the same animation code.

We also studied how [Brace presented Instinct](https://www.brace.so/blog/the-instinct-behind-instinct): how an object can stay recognizable while its role, scale, or surrounding scene changes. That became part of the skill’s guidance for connected chapters and product stories.

The skill carries those decisions forward: keep the brand, give each scene a purpose, carry important objects between states, and leave enough time to understand the result. It doesn’t prescribe Cashew’s colors or a particular shader for every product.

## step 3: decide whether the words should move at all

Some of our ads introduce the hook, then reveal the benefit. We also made versions where the message stays on screen the whole time:

> Already shopping with AI?
>
> Get cash back for it.

The animation happens below or beside it.

I like this option for a feed because someone can arrive halfway through and still read the point. That’s a design choice, not a claim that it will outperform a sequential ad.

For a first attempt, use one clear headline, one benefit, and one visible product action. You can add scenes when they earn their place.

## step 4: build a page you can pause at any moment

The animation is a small web page. HTML can handle readable type and UI; SVG can handle connectors; canvas or WebGL can handle backgrounds and other effects.

For exporting, the important part is that the page can draw any moment directly. The kit uses this interface:

```js
window.CinematicAd = {
  duration: 12,
  render(timeSeconds, { width, height, preset }) {
    // Draw the complete state for this time and layout.
  }
};
```

Everything visible needs to follow that time. That includes counters, particles, transitions, and any animated shader uniforms. A free-running CSS animation can look fine in a browser and still land in the wrong place during export.

The example also accepts `?t=4.5` to hold a frame at 4.5 seconds. Check the opening, the middle of a transition, the readable result, and the ending.

Look for things a technical check won’t catch: text that takes too long to read, a card that hides the headline, a number that changes before its label arrives, or a transition that creates a visible seam.

If a frame is confusing when paused, more motion probably won’t explain it.

## step 5: export frames, then make the video

The exporter opens the local page in Chromium, calls the render function for each frame, and sends those frames to FFmpeg. At 30 frames per second, the 12-second example is 360 frames.

It isn’t recording your screen in real time. A slower computer takes longer to export; it doesn’t change the animation’s timing.

From the downloaded repository:

```bash
npm ci
npx playwright install chromium
npm test
npm run export -- --html examples/index.html --preset all
npm run verify -- --all
```

Install FFmpeg and `ffprobe` first if they are missing. The [setup guide](../README.md) has the prerequisites and the exact file outputs.

The kit produces H.264 MP4s with `yuv420p` pixel format and fast-start metadata. The example is silent; the message works without sound. You can add an audio track separately when the creative needs one.

The [reference tutorial by Imran Jami](https://x.com/imranjami/status/2127103955398541554) is a good explanation of the page-to-frames-to-video approach. I’ve used that tutorial structure here and added the product briefing, design decisions, and reusable skill from our Cashew work.

## step 6: compose for the placement

The package includes three practical starting presets:

| Export | Canvas | Starting use |
| --- | --- | --- |
| `x-square` | 1080 × 1080 | Square video creative for X |
| `meta-feed` | 1080 × 1350 | A portrait Feed composition |
| `meta-vertical` | 1080 × 1920 | A vertical Stories/Reels composition |

These are our presets, not a statement that every placement has the same requirements. The [platform guide](../docs/platform-export.md) links the official guidance checked on December 1, 2026 and explains where recommendations differ.

Make a layout for each shape. A square card arrangement might need to become one large image and a smaller selection rail in portrait. Shrinking the entire square ad into a vertical canvas wastes the space you just gained.

Keep important words and controls clear of the platform’s interface. Check the actual placement previews before publishing, including crops and overlays. The exporter can check a file’s dimensions and encoding; it can’t approve an ad for you.

## step 7: write the post around the video

The creative is only part of the ad. It will sit beside post text, an account name, and the platform’s own controls.

For Cashew, one accompanying line was:

> Using AI to shop? Connect your assistant to Cashew and get cash back.

That gives the reader context while the animation demonstrates the benefit. Keep the destination link in the appropriate ad field and review the complete placement, not just the exported file. The [platform guide](../docs/platform-export.md) covers the X and Meta setup steps.

Then test a useful difference: one hook against another, or a fixed headline against a sequential reveal. Keep other variables steady enough to learn something. Our work here produced creative and a repeatable workflow; it didn’t establish which ad converts best.

## make your own

Install the full skill folder, including its assets and references. Copying only `SKILL.md` leaves out the starter and exporter. The [README](../README.md) explains installation and includes a small example you can run before adapting your product.

Give your coding agent this brief:

```text
Use the cinematic-html-decks skill to make a short product ad.

Product: [name]
Sources: [local repo, website, or deck]
Audience: [who should care]
One benefit: [the concrete thing they get]
Approved claims: [what we can support]
Assets: [logo, fonts, screenshots, images]
Destination: [landing page]
Placements: [X square / Meta Feed / Meta Stories or Reels]

First inspect the supplied product material. Identify a real product
action that demonstrates the benefit. Use our branding and accurate
copy; ask together for any missing facts that block the work.

Create a 12-second concept with a headline and benefit visible
throughout. Put the narrative animation beside or below the text.
Carry the same product object through its changes. Keep the words
short enough to read on a phone, and make it work without sound.

Build a local HTML page using the export kit's CinematicAd API.
All animation must be driven by the supplied time. Include ?t=
inspection and compose each requested aspect ratio deliberately.

Inspect stills at the start, during transitions, at the result,
and at the ending. Export the MP4s, run the verifier, and inspect
the decoded video frames as well as the source page.

Return the editable source, MP4s, posters, accompanying post copy,
and a brief account of what you checked. Stop before publishing
or buying ads.
```

The part I’d spend time on is the sentence and the product action. Once those work together, the animation has something useful to do.
