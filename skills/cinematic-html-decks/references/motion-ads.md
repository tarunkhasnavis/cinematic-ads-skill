# Product motion ads and deterministic export

Use for short product-video or X/Meta ad-creative briefs. A motion ad has a timed viewing experience and a video deliverable; a browser deck has navigation and reading holds. Reuse the brand and storytelling techniques, then author the appropriate timeline. A long launch deck is useful source material, not automatically a finished short ad.

## Select the product story

From the supplied repository, deck, or product facts, identify the audience, one supported claim, the action that demonstrates it, useful assets, and a truthful next step. Read only the relevant product context. Use approved/public demo content rather than credentials, private customer records, or incidental browser state.

Draft the copy and a short beat table before effects: **opening premise → visible product action → observable result → closing instruction**, adapting the sequence to the product. Keep a qualifier beside the claim it changes. Label fictional UI and sample numbers; do not turn a requested reward into a confirmed payment or a mock comparison into a verified live offer.

For each requested variant, choose a distinct product story or user decision with its own visual demonstration. Examples might be selecting from a shortlist, organizing saved items, or tracing an answer to its source, but only if the target product supports them. Changing a headline, accent color, or transition on the same scene is a variation of treatment, not a distinct product story.

Make the visual demonstrate the claim: an input enters the actual workflow, the interface changes because of the action, and the result is readable. Decorative particles, perspective, or expensive shaders do not substitute for that evidence. Select the simplest renderer that can express the action well; use the continuous-story reference only when its orchestration is useful.

## Compose for the viewing frame

Use the target brand's type, palette, asset treatment, and layout habits. Omit decorative diagonal arrows and arbitrary wordmark pills by default. Functional arrows and actual brand badges remain appropriate.

One useful option is **fixed complete copy with an adjacent narrative**: the headline stays stationary and readable while the product action plays beside or below it. Protect its space throughout the timeline. Keep the background continuous across the copy and animation regions. Alternatively, use a sequence of full-frame product states when each needs a separate reading beat. Choose deliberately rather than making every variant the same card layout.

Compose each requested aspect ratio. Reflow text, move focal objects, and simplify detail where necessary; do not squeeze a landscape stage into portrait. Keep required claims and qualifiers readable at the intended feed size. Export presets are starting dimensions and encoding choices, not certification that a creative meets every X or Meta placement rule. Check the current requirements for the actual placement before submission.

The bundled [platform export guide](../assets/ad-kit/docs/platform-export.md) records dated official-source checks and distinguishes output choices from placement requirements. Recheck the selected placement and its upload preview when using it.

## Portable ad kit

The [ad kit](../assets/ad-kit) is self-contained inside this skill. Copy that directory into a writable project/output directory before customizing it. Its fictional example uses original artwork and local/system fonts; replace the example's copy and visuals with the user's product. Keep its deterministic renderer and export mechanics as useful. The kit has no dependency on a repository above the skill folder.

From the copied ad-kit directory:

```sh
npm ci
npx playwright install chromium
npm test
npm run export -- --html examples/index.html --preset all
npm run verify -- --all
```

`npm run preview` starts a local preview server and prints both a playback URL and a held-frame inspection URL. Stop that server when review is complete. Node.js 22 or newer is required by this kit.

The export command accepts a local HTML file and writes to `exports/`. Choose `x-square`, `meta-feed`, or `meta-vertical` instead of `all` for one preset. FFmpeg/ffprobe must be available on `PATH`. The default export is silent video without an audio stream; `--silent-audio` adds silent AAC when the chosen delivery workflow needs it. It does not add narration or music. Install/runtime requirements and exact preset definitions are in the bundled `package.json` and exporter code.

| Named export preset | Frame size | Frame rate |
|---|---|---|
| `x-square` | 1080 × 1080 | 30 fps |
| `meta-feed` | 1080 × 1350 | 30 fps |
| `meta-vertical` | 1080 × 1920 | 30 fps |

These are the kit's authored presets. Review composition and current placement requirements independently before uploading.

The exporter blocks remote network access. Keep needed images, fonts, and other resources local, and preload them before drawing. A local HTML input is not a license to copy third-party media or a claim that an authenticated product page can be captured safely.

## Renderer contract

Expose one absolute-time renderer:

```js
window.CinematicAd = {
  duration: 12, // finite, positive seconds for this authored example
  ready: assetsReady, // optional Promise for local fonts/images/setup
  render(timeSeconds, { width, height, preset }) {
    // Draw the entire requested frame at this absolute time and pixel size.
    // May return a Promise; the exporter awaits it.
  },
};
```

`duration` is authored content length, not an elapsed clock. `render` must reconstruct a frame from its arguments: calling time 8, then 2, then 8 must give the same frame at time 8. Keep entity IDs, counts, selection state, number formats, and crops consistent. Clamp out-of-range times to the appropriate endpoint and reject nonfinite input. Seed randomness. Use fixed-step replay/checkpoints or authored paths for physical motion; do not depend on the previous captured frame.

The bundled exporter accepts durations greater than zero and no longer than 180 seconds, with a whole number of frames at the selected frame rate. This is a tool boundary, not a platform duration rule.

Derive every animated property from the same time. Pause CSS/Web Animations and explicitly seek them, or calculate their state directly. Await any asynchronous render work before resolving. Render at the supplied width and height with the chosen composition; the export preset is not an invitation to stretch text independently on each axis.

Support a query such as `examples/index.html?preset=meta-vertical&t=6` for inspection. When `t` is provided, render that held frame after readiness and schedule no recurring animation. Normal preview playback may call the same renderer from one clock, pause when hidden, and stop or loop only as the authored brief requires. Controls should not appear in captured frames.

For an existing deck, build an explicit timed ad adaptation that implements this contract. The deck starter's transition-capture `?from=…&t=…#…` uses time inside one crossing and is a different interface; do not pass it off as a complete-video renderer.

## Review the actual output

Inspect the opening, each claim and product action, every crossing/handoff, and the final hold in each aspect ratio. Check fixed-copy readability at arbitrary arrival points, UI/number consistency, crop changes, clipping, blank frames, temporary overlays, and premature result confirmations. Review the exported video as well as the HTML preview.

Run the kit's verification command on the exported files. Confirm duration, dimensions, codec/pixel format, frame rate, and the intended audio-stream behavior; inspect contact sheets or held captures and watch the result. Automated metadata checks cannot establish legibility, persuasive quality, claims accuracy, or ad performance.

Deliver editable source, the requested video files, a preview or contact sheet, exact regeneration commands, and factual checks/limits. Distinguish authored, exported, visually reviewed, and actually tested in a campaign. Do not promise one-click speed or conversion gains without evidence. Publishing, campaign setup, targeting, spending, and performance measurement require their own user scope.
