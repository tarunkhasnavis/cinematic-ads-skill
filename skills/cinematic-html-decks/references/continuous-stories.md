# Continuous scene choreography

Use this mode for a continuous product narrative, editorial scrollytelling, or a timed sequence whose objects evolve across chapters. It extends the discrete deck starter; it does not replace it. The same story can be driven by scrolling, chapter controls, or playback. Choose the input that fits the requested viewing experience.

## Story state before effects

Expand the scene table only where continuity needs it:

| Chapter | Claim / evidence | Entity IDs | Representation change | Progress beats | Readable landing |
|---|---|---|---|---|---|
| Neutral example | Compare two saved objects | `item-a`, `item-b` | Collection tiles → aligned comparison | Arrange → inspect → select | Both labels and comparison fields visible |
| Next chapter | Organize the selected object | `item-b`, `collection-1` | Comparison choice → collection member | Carry → place → hold | Selected item remains recognizable |

Keep **entities**, **representations**, and **story state** distinct. An entity is the same purchase, member, quote, or data point throughout. A representation is its current card, object, mark, label, or receipt row. Story state records what actually changed: a selection, grouping, request, or verified result. Moving an object is not evidence that a transaction completed.

For each representation, author its entity ID, anchor, crop/pose, visibility interval, semantic owner, and destination. A quote can become a small source card; an overview chart can become a docked orientation map; individual dots can regroup while retaining their IDs. Preserve the same values and selection across these changes. An aggregate may replace individual marks, but should not silently change their count or meaning. Recompute representation geometry on resize without changing the underlying entities or reader position.

Use a persistent visual only when it gains meaning in the next chapter. Do not carry an unrelated illustration merely to avoid a cut. When the same entity has simultaneous representations, designate one interactive/accessibility owner and keep decorative clones inert and hidden from assistive technology.

## One progress owner, several possible inputs

Define chapter ranges and beat ranges explicitly. Derive DOM, SVG, canvas, camera, text, and navigation state from the same normalized progress value. Avoid separate scroll triggers, physics clocks, autoplay timers, and CSS animations each advancing the narrative independently. A physical simulation may have its own bounded time step, but its entry, sampling, and completion still belong to the story controller.

For a pinned scroll chapter, map the scroll distance over its travel region to `[0, 1]`; guard a zero-length range on small viewports. Use the actual measured stage and font-ready element geometry. A sticky stage can use `100svh`, but its height and reading distance remain composition choices. Keep DOM order meaningful without pinning and allow normal page scrolling; do not trap wheel or touch input to force a sequence.

On resize, retain `{chapterId, localProgress}`, remeasure, then restore that position in the new geometry. Do not assume the old scroll pixel or old viewport fraction represents the same story beat. At an exact chapter boundary, use one documented owner; the supplied helper assigns it to the incoming chapter. Keep the final endpoint in the final chapter.

Chapter controls and playback must write through the same controller. A user scroll, key navigation, or chapter click takes over from playback; playback pauses while hidden and stops at the final landing. Preserve native keyboard and link behavior. Direct chapter links, history, and a settled reduced-motion reading path should work without requiring a successful canvas renderer.

The optional [progress.mjs](../assets/story-kit/progress.mjs) module supplies pure segment lookup, bounded local progress, reverse mapping from chapter/local position, and numeric keyframe sampling. It owns no DOM, scroll, time, animation loop, or renderer. [example.mjs](../assets/story-kit/example.mjs) shows a neutral entity with collection, comparison, and organized representations. Copy/adapt these files only when useful. Run its checks with `node --test assets/story-kit/progress.test.mjs` from the skill folder. These checks cover math/state invariants, not browser behavior.

| Helper | Contract |
|---|---|
| `createStoryProgress([{id, start, end}, …])` | Compile unique chapter IDs with contiguous ranges covering `[0, 1]`; `.at(p)` returns chapter ID, index, and local progress; `.progressFor(id, local)` maps back after remeasurement. |
| `segmentProgress(p, start, end)` | Clamp one named beat's local progress to `[0, 1]`; the range must have positive length. |
| `createKeyframeTrack([{at, value: {x, y, …}}, …])` | Return a pure sampler of matching numeric properties. Keys increase; values hold before/after the track. Equal poses at successive keys create reading holds. |
| `smoothstep(p)` / `clamp01(p)` | Optional bounded easing / input clamp. Ease a local beat once; do not independently re-ease DOM and canvas geometry. |

All progress inputs must be finite. The helpers do not infer entity identity or semantic state from pose, choose accessibility ownership, restore scroll pixels, or implement a renderer. The controller must do those jobs explicitly.

## Make each scene transformation causal

Plan anticipation → action → consequence → landing when the action needs those beats. A moving object may open the next chapter by filling the view or becoming its surface; a card may become a row in an existing interface. The transition then explains what happened rather than merely revealing another slide.

Use scene-local holds: some progress intervals change nothing so the audience can read or inspect. Keep required copy complete in those intervals. Delay new claims until the visual evidence has arrived; remove competing old headlines before a camera move or representation handoff. Vary density and scale across chapters instead of repeating equal cards with different labels.

Author the decisive static frames before connecting them. Match source and target geometry after fonts load, and inspect the intermediate representation as well as both endpoints. A persistent world does not excuse clipping errors, stretched artwork, illegible text, or a late jump when ownership returns to the destination DOM.

## Choose physical scenes selectively

Use real 3D only when camera movement, depth, material, lighting, or object interaction explains something the simpler representation cannot convey as clearly. Use bounded physics when accumulation, collision, or settling carries the argument. A single purposeful physical chapter can sit among quiet HTML, SVG, and Canvas2D chapters; a product introduction need not become a 3D experience.

Decide whether a scene needs perspective only (often CSS/SVG), an actual lit camera/mesh scene, or simulation. Do not describe a 2D transform as a verified physical model. Conversely, do not add a 3D dependency merely to make a tile rotate. If a renderer or physics library is needed, choose and load it for the target project; this kit deliberately contains no vendor bundle.

For a physical chapter, define its entry state, named progress beats, camera/target poses, focal object identity, handoff representation, and final resting state. Lazy-load expensive renderers when appropriate. Seed any randomness. For scrubbing and deterministic captures, prefer authored trajectories or replay a fixed-step seeded simulation from a known checkpoint; advancing only the latest frame delta will give different results on backward seeks. Cap catch-up work and provide a readable settled fallback instead of blocking navigation.

Stop rendering when offscreen, the document is hidden, the final state is reached, or simulated bodies sleep. Wake only for a new visible state. Dispose of observers, loops, simulations, and GPU resources when their owner is removed. Reduced motion should show the explanation's completed state, not a frozen object obscuring the claim. Do not imply measured performance until the authored scene has been profiled on its target viewport/device.

## Pacing and stop rules

Quiet reading beats create contrast for rare spectacular beats. Allocate holds according to actual copy and visual inspection, not an identical duration per chapter. A short factual comparison may need a longer hold than an elaborate but self-explanatory reveal. Design one strong action at a time; keep unrelated ambient movement still while it plays.

Before adding another effect, identify the missing explanatory or visual job. If the chapter already has a clear claim, dominant object, meaningful transformation, and readable landing, refine timing or geometry rather than adding another layer. Stop motion at a stable result. Loop only when looping serves the brief and the content remains intelligible at any arrival point.

The chapter is ready when its state survives forward and backward seeking, the object handoff is coherent, all required copy is readable, and rest/reduced/fallback states communicate the same claim. If those fail, simplify the choreography before increasing scene complexity.

## Verify the continuous path

Inspect each chapter's entry, action, handoff, and landing at fixed progress values. Test jumps across several chapters, backward seeks, direct links/history, resizing mid-chapter, keyboard controls, user interruption of playback, and autoplay completion if provided. Check for duplicate entity representations, changing counts, stale selections, incorrect focus ownership, and an orientation map that disagrees with the chapter.

Force reduced motion and renderer failure in the browser; inspect a narrower viewport and the unpinned reading order. Confirm offscreen/hidden/sleep/final states stop recurring work. Browser-check measured geometry and scroll restoration; pure math tests cannot establish layout, shader compilation, frame rate, or touch behavior. Record which cases were actually exercised.

## Provenance and limits

These additions abstract the [Instinct reference study](https://www.brace.so/blog/the-instinct-behind-instinct): pinned scroll stages, a quote becoming its measured source card, a chart changing from centerpiece to orientation widget, persistent audience members regrouping, a Three.js camera/material scene, and a bounded Matter.js card pile. The study inspected deployed bundles and representative rendered chapters, not original author source or a complete mobile/accessibility/performance audit.

The reusable lesson is causal continuity across different representations. The reference's narrative, marketing claims, typography, blue palette, cannon, media, and production code are not included or required. The helper here is independently authored, neutral, and dependency-free.
