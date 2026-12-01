---
name: cinematic-html-decks
description: Create cinematic browser decks, continuous product stories, and short motion-ad creative for X or Meta from product facts, repositories, or supplied decks. Use for branded HTML presentations and video-ad authoring with deterministic export; ordinary slide editing or PowerPoint-only work does not require this runtime.
---

# Cinematic HTML Decks

Build a presentation whose words, images and motion make the same point. The default is a visually ambitious, branded presentation with concise factual copy and deliberate scene choreography. Adapt the techniques learned from the studied references to the user's subject; their palettes, assets, slogans, and interaction modes are not universal templates.

For a practical example of the design decisions behind this kit, read [case-study-lessons.md](references/case-study-lessons.md). Apply its storytelling lessons to the target product's own brand and capabilities.

## Choose the presentation mode

- **Discrete deck:** use for a slideshow, keynote, or explicitly slide-based brief. Keep the working starter's navigation, transition registry, and local scene ages; follow the deck workflow below.
- **Continuous story:** use when the brief calls for connected chapters, persistent objects changing roles, or a scroll-led editorial experience. Read [continuous-stories.md](references/continuous-stories.md) for progress ownership, representation identity, selective physical scenes, and pacing. Its small [story progress kit](assets/story-kit/progress.mjs) is independent of the deck runtime. Scroll is one input option; a timed launch sequence can use the same authored progress model.
- **Motion ad:** use for a short product video, paid-social creative, or X/Meta ad brief. Read [motion-ads.md](references/motion-ads.md). It covers distinct product stories, fixed-copy layouts, the `window.CinematicAd` render contract, and the self-contained [ad kit](assets/ad-kit). Build the requested creative and export; campaign setup, publication, and ad performance are separate work.
- **Existing application or storyboard only:** honor that format. Reuse the relevant choreography without installing a second navigation shell or implementing an unrequested runtime. Do not turn every cinematic request into a 3D scene or a scrolling page.

## Start with the claim, not the slogan

Honor the requested format and existing project. This starter produces a browser deck, not editable PowerPoint or Google Slides. Ask only for missing content, audience or constraints that materially affect the result. If the user requests only an outline or storyboard, deliver that stage; copying and running the starter is for implementation work.

Read [copy-and-story.md](references/copy-and-story.md) before outlining a new deck or rewriting marketing copy. Give each scene a concrete action, claim or fact that its main visual can demonstrate. Cut interchangeable taglines, ornamental eyebrows/footers, and captions that repeat the headline. Omit decorative diagonal arrows and arbitrary wordmark pills by default; retain functional arrows and genuine brand-defined badges. Keep necessary qualifications beside the relevant claim. Put explanation in speaker notes when it belongs to the spoken presentation, not when hiding it would mislead.

Map the story before styling:

| Scene | Concrete claim | Evidence or dominant visual | Reveal order | Continuity / transition |
|---|---|---|---|---|
| Example | Compare two shortlisted photos | The same photos in a comparison view | Photos → comparison → selection | Carry the selected image into the share view |

Use supplied facts and assets; label illustrative UI and values. Do not invent rates, adoption figures or product capabilities to make a sparse slide look finished. Short copy must still explain the product. A fixed word count or a forced percentage cut is not a success criterion.

When the input is a product repository or existing deck, inspect the relevant product flow, approved screenshots/assets, and brand rules before writing a hook. Choose one supported action the audience can see. A repository supplies evidence and materials; it does not automatically establish every marketing claim. For several ad variants, choose a distinct product story and visual demonstration for each, rather than only changing color, wording, or the same recurring prop.

## Start from the working cinematic defaults

For a new standalone discrete deck, copy [assets/starter](assets/starter) into the output directory, then adapt that copy. The starter includes a matching DOM/WebGL transition registry, shared-element carry, staged entrances, replay, optional autoplay and deterministic captures. Its fictional sample demonstrates concrete product actions; replace all sample content, artwork, metadata and labels for the user's deck. Keep the reusable mechanics, not the sample branding. For continuous stories, use the dedicated reference rather than stretching the slide controller into a competing scroll controller.

Use a small, deliberate motion vocabulary. In a deck, geometric changes and shared objects are the normal starting point; in a continuous story, persistent objects and their changing representations can own the transition. A sequence of generic fades with a decorative canvas underneath is insufficient. Choose iris, diagonal, shutter or ribbon by the relationship between discrete scenes. A quiet cut/fade is still useful for a pause, a dense explanation or a user-requested restrained style. Every deck need not use every effect.

Serve over HTTP, for example `python3 -m http.server 8765 --bind 127.0.0.1 --directory /absolute/output-directory`. In an existing application, adapt the mechanics without adding a second navigation shell. Publication requires that scope in the user's request.

Read [architecture-and-motion.md](references/architecture-and-motion.md) for controller APIs, masks, timing, capture and shared-object handoff. Read [visual-recipes.md](references/visual-recipes.md) for composition, connectors, materials and perspective. Read [canvas-effects.md](references/canvas-effects.md) when tuning or changing the shader. [source-findings.md](references/source-findings.md) separates inspected original behavior from independently authored improvements; consult it for fidelity questions.

## Preserve the visual and runtime contracts

1. **One coordinate system.** Derive stage fit, framebuffer size and mask geometry from one measurement. A 1440 × 810 stage is the starter default, not a required aspect ratio. Letterboxing preserves composition; add an alternate reading layout if phone readability is part of the brief.
2. **Brand before effects.** Establish typography, ground/ink/accent/surface tokens and image treatment from the user's brand. Feed the shader from the same palette. Cinematic does not mean black backgrounds, neon, metallic cards or glow everywhere.
3. **Scale and contrast.** Vary compositions around a dominant visual: oversized type, a close product view, full-height photography, a diagram, layered paper or a full-bleed closing. Give real assets room to work. Avoid making every scene the same text-left/card-right layout.
4. **Semantic foreground.** Keep claims, labels and numbers in HTML, explicit connectors in SVG and decorative fields in canvas. Lay out the final frame first; animate around it without changing wrapping or shifting neighboring elements. Separate entrance transforms from the object's base rotation.
5. **One time and geometry owner.** Compute eased transition geometry once and pass the same boundary to both DOM masks and shader composition. Clip incoming and outgoing content to complementary regions. Use a narrow edge and soft wake for emphasis; exit old headlines before new ones compete. Preserve the original and incoming scene ages separately.
6. **Continuity with a clean landing.** Match a repeated photo, card or device by identity. Carry its size, center, crop and rotation—not just its axis-aligned bounding box. Blend changed surface styling and hand off to the real target before removing the overlay, so depth/occlusion also matches. Clear the overlay on replay, cancellation and rapid navigation.
7. **Visible but subordinate canvas.** Author scene-specific origins, field shapes and intensity. Contours, caustic sweeps and entry pulses should reinforce the scene, remain visible at presentation size and leave text readable. Stable final frames matter as much as the crossing.

## Make it presentable

- Own rapid next/previous, direct hash entry and browser history. Arrow/Home/End/replay shortcuts should work from navigation controls; retain native Space/Enter button/link activation and exclude editable fields.
- Use one guarded frame scheduler, including autoplay. Hidden tabs pause the clock. Still/reduced modes complete content and schedule no recurring frames; observe preference changes. Inactive scenes are hidden and inert.
- Provide replay and, for a watchable launch sequence, Play/Pause. Autoplay uses the same clock, gives scenes time to read and stops at the end. Manual navigation takes control.
- Cache geometry/programs/uniform locations, cap framebuffer resolution and recover readable HTML if WebGL fails. Profile before making performance claims; a single draw can still be expensive.
- Provide static print styling when relevant; a PDF is not editable slide output.

## Verify what the audience sees

Run relevant syntax/runtime checks and inspect the served result. Review every unique or changed scene at rest, each used transition during its crossing, and shared objects immediately before and after handoff. Deterministic `from` + `t` captures help expose seams, disappearing content and last-frame snaps that settled screenshots miss.

Exercise rapid navigation, replay, direct hashes/history, shortcuts with a control focused, autoplay completion if provided, another viewport shape, still/reduced behavior and fallback as applicable. Check for multiple interactive scenes, stale carry overlays, duplicate schedulers, headline collisions, clipping, unreadable qualifiers and browser errors. Distinguish browser observations from mock tests and unexercised cases.

Do one final copy pass: could this line be pasted into an unrelated product deck unchanged? Does it add a fact, action or necessary context? Remove filler before adding more decoration. Preserve evidence and plain-language controls.

Deliver the files and a usable preview or launch command, with checks and material limits. For a skill update, provide the installed `SKILL.md` path and an example invocation.
