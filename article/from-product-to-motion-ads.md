# turn your product repo into motion ads

I made motion ads for Cashew with a coding agent. Each ad is a small webpage: change the copy, swap an image, adjust the animation, then export it as a video. I packaged what worked into a [reusable skill](https://github.com/tarunkhasnavis/cinematic-ads-skill), with export presets for X and Meta.

The first versions had too much text. Several “different” ads were the same animation with another product dropped in. They moved, but they didn’t explain much.

The useful change was keeping one clear claim on screen while the product did something beside it. That’s the approach I’d start with.

Here’s **Stillroom**, a separate fictional photo-editing example included in the repo. It compares two edits and keeps one:

[![Stillroom: a fixed headline above two edits of the same image](../exports/stillroom-x-square-poster.png)](../exports/stillroom-x-square.mp4)

[Watch the 12-second demo](../exports/stillroom-x-square.mp4).

## 1. give the agent your existing product

Install the skill:

```bash
npx skills add tarunkhasnavis/cinematic-ads-skill --skill cinematic-html-decks
```

Then point your coding agent at your product repo. Ask it to find the logo, fonts, colors, useful screens, and the actual flow you want to show. A website or deck can also supply those materials.

That’s why a repo is a useful starting point: the agent can work from the product you’ve already built. You’re choosing which part to explain, with your existing UI and branding available to show it.

## 2. pick one sentence and one product action

For Cashew, one version kept this on screen:

> Already shopping with AI?
>
> Get cash back for it.

Below it, a product card rose into view, showed the price changing, then revealed the cash-back amount. Following the same card made the sequence easier to understand.

I liked keeping the copy fixed because the point was still readable halfway through the animation. The movement could focus on explaining the product.

For your ad, choose an action your product supports: select a photo, resolve a comment, compare an option. If you want another concept, change the story you’re showing. Swapping the headline and accent color gave us too many repetitive versions.

## 3. export it and watch it on your phone

The kit turns the HTML timeline into individual frames, then assembles the MP4. You can pause any moment to inspect the copy and transitions.

To try the bundled example, install Node.js and FFmpeg using the [setup guide](../README.md), then run:

```bash
git clone https://github.com/tarunkhasnavis/cinematic-ads-skill.git
cd cinematic-ads-skill
npm ci
npx playwright install chromium
npm run export -- --html examples/index.html --preset all
npm run verify -- --all
```

You’ll get square, portrait Feed, and vertical versions. Give each shape its own composition. Watch the actual exports at phone size: can you read the message, follow the action, and understand the result? The [platform guide](../docs/platform-export.md) covers placement requirements and upload details.

## the prompt

```text
Use cinematic-html-decks to make a 12-second ad for [product].
Read [repo, website or deck] and use its branding and product assets.
Audience: [who]. Supported benefit: [one concrete benefit].

Keep a short headline and benefit visible while one product action
plays beside or below them. Carry the same object through its changes.
Make the result readable and the story understandable without sound.

Compose X square and Meta vertical versions. Deliver editable HTML,
MP4s, posters, and separate post copy. Inspect the exports and tell
me what you checked.
```

Format inspired by [Imran Jami’s webpage-to-video walkthrough](https://x.com/imranjami/status/2127103955398541554).
