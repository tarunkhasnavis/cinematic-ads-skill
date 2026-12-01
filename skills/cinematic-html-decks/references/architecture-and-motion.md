# Runtime architecture and choreography

Use this for controllers, timing, transitions, and product walkthroughs. Distinguish studied architecture patterns from the independently written starter. The current starter incorporates geometric transitions and shared-object fixes from product-launch iteration; it is not reference-site source.

## Responsibilities

The original loads six ordered sections, each with markup, scoped CSS, and lifecycle hooks. Its shell loads sections, fits the stage, navigates, drives transitions, and calls registered renderers. Brand tokens and a separate product UI kit provide appearance. The deck adapter registers fonts, globe/number renderers, and product assets.

For a short deck, four files suffice, as in the starter: `index.html`, `deck.css`, `deck.js`, `world.js`. For a substantial deck, separate:

```text
configuration: section order, fonts, visual registries
shell: layout + navigation + lifecycle + clock + controls
transition registry: duration + build start + shared geometry
background: draw(frame)
section: markup + scoped styles + optional enter/settle/leave
device system: frame + screen + scripted interaction sequence
```

Low-specificity base styles such as `:where(.slide)` let sections override appearance without specificity contests. Avoid every section redefining global headings or owning its own animation loop.

## One fitted rectangle

For logical size `W × H` and CSS viewport `vw × vh`:

```text
cssScale = min(vw/W, vh/H)
left = (vw - W*cssScale)/2
top  = (vh - H*cssScale)/2
physicalScale = cssScale * cappedDPR
```

Round physical dimensions and offsets consistently. The source centers margins on integer device pixels and caps DPR at 2. Framed mode limits both scene and content to the stage; full mode extends the background to the viewport while retaining centered content. The cap and full-bleed choice are tunable.

Convert the shader's bottom-left framebuffer coordinates to the DOM's top-left stage coordinates using [canvas-effects.md](canvas-effects.md). Use this same fit for masks and pointer conversion. A fixed stage preserves composition but makes text small on a phone. If mobile reading matters, add a readable outline/scroll view or a responsive composition rather than stretching x and y independently.

## Lifecycle and time

Model dormant → entering → settled → leaving → dormant. A crossing may display outgoing and incoming slides together, but explicitly assign interaction ownership.

On entry, mount cached visuals, reset local state, start cues and the slide clock. Settle time is the latest of transition completion, cue completion, and custom scene build completion. On settle, begin ambient pulses and product walkthroughs. On exit, cancel callbacks/animations, remove frame hooks, reset temporary styles/screens, and hide/inert the slide.

The original exposes `enter/settle/leave`, `.is-in/.is-settled`, and a draw registry whose mounted objects implement `draw(slideAge, physicalScale, still)` and declare `end`. Preserve those responsibilities even when names differ.

Use one scheduler and a frame record such as:

```js
// Suggested interface, not a claim about the starter's API.
{ now, delta, fromIndex, toIndex, transitionProgress, fromAge, toAge, fit, reducedMotion }
```

Use explicit units. Derive complex reveals from absolute slide age, so a skipped build or direct seek draws the same frame. Particle identity/birth/lifetime can determine position without advancing an accumulated simulation.

The source clamps long frame deltas and sometimes skips background redraws at rest. It still schedules requestAnimationFrame under reduced motion, although drawing stops. The starter improves on this by stopping recurring frames in reduced/still mode and pausing its logical clock in hidden tabs. Do not attribute that improvement to the original.

Keep scheduling in one guarded function: request a frame only when none is pending. A navigation triggered by autoplay inside render can otherwise schedule one frame while the outer tick schedules another. Recheck this invariant after automatic slide changes, not only manual navigation. Autoplay uses scene age and settle/read time rather than independent timers; manual navigation stops it, and it stops at the final scene.

When CSS keyframes, Web Animations, and JS coexist, define how all clocks pause or seek. Hidden-tab behavior alone does not keep them synchronized. For complex capture, drive paused Web Animations with explicit `currentTime`, or use a consistent CSS play-state policy.

## Build beats without moving the layout

The original `data-b` language supports rise, drop, left, right, grow, fade, type, and count; absolute times, relative offsets, simultaneous cues, duration, and distance. Its defaults are a 0.14-second stagger, 0.5-second arrival, and 24-unit travel. Those are observed values, not universal timing rules.

The starter uses `.cue`, `data-at` and `data-duration` in seconds. `data-cinematic` distinguishes headline/photo/line treatment; `data-move` selects dimensional or directional arrival. Transition choice and anchor belong to each scene. Do not paste the original source's `data-b` values into the starter and assume they work. Read the starter markup for its current configurable scene and palette attributes.

When adapting the starter, change the HTML title (used by navigation as the deck name), metadata, main/slide labels, footer numbers, speaker notes, and illustrative content as well as visible headlines. The controls derive their count from actual sections, but authored footers do not. Keep the background/ink/accent palette centralized and shared by CSS and canvas. After changing palette tokens at runtime, explicitly refresh the renderer without adding another clock.

Author final layout first. Animate opacity/transforms around it. Separate transform ownership with wrappers or independent transform properties, so a rise does not erase a product rotation. Keep final animation state consistent with the base style.

Preserve animated number footprints. The source measures glyphs before making digit wheels, retains hidden final digits as spacers, and restores plain text afterward. A simpler option is a fixed-width region with tabular numbers. Preserve units/separators/precision and expose the final value accessibly without announcing every frame.

## Starter authoring contract

The fictional Aperture example has five scenes; actual slide count is derived from the sections. Replace its content and brand for each project.

| Attribute / API | Meaning |
|---|---|
| `.slide[data-theme]` | `paper`, `night` or `mist` in the sample; map to CSS theme tokens |
| `data-scene` | `rings`, `lobes` or `flow` procedural field |
| `data-focus="x y"` | Logical field origin |
| `data-profile="spacing squeeze bend intensity"` | Optional field shape/strength override |
| `data-transition` | `iris`, `diagonal`, `shutter` or `ribbon` into this scene |
| `data-anchor="x y"` | Transition origin; falls back to field focus |
| `.cue[data-at][data-duration]` | Start/duration in seconds |
| `data-cinematic` | `headline`, `photo` or `line`; default content treatment otherwise |
| `data-move` | `up`, `scale`, `fan-left` or `fan-right` entrance |
| `data-carry` | Matching identity on source and target elements |
| `CinematicDeck.refreshPalette()` | Reread CSS themes for HTML fallback and canvas without another clock |

Central `--theme-<name>-ground/ink/accent/strength` tokens feed per-slide `--ground`, `--ink`, `--accent` and `--field-strength`. Change these and fonts/artwork to adapt branding; do not keep separate hardcoded shader colors. `DeckWorld` is the renderer; `CinematicDeck` owns navigation and shared time. The starter tests use its diagnostics, while browser QA can read the root DOM status attributes.

`CinematicDeck.go(number)` is one-based; `replay()`, `play()` and `pause()` control the existing clock. Its read-only `state.age` is milliseconds. In contrast, `DeckWorld.draw({time, fromScene, toScene, age, fromAge, transitionFrame, still})` uses seconds for time/ages and zero-based scene indices. Keep that boundary explicit when extending the runtime. `DeckWorld.resize(cssWidth, cssHeight, dpr)` handles framebuffer scaling; the shell owns CSS positioning.

## Two renderings of one geometric event

The original transition record contains duration, build start, a GLSL body, and a corresponding DOM wipe or transform. Both receive the same `k`, easing, anchor parameters, and viewport bounds in stage units.

For a vertical reveal, calculate `boundaryY = lerp(bottom, top, ease(k))`. The shader selects its scene by signed distance to this line. Clip the arriving DOM to the same region and departing DOM to its complement. A narrow shader highlight and wider wake can reinforce the boundary. Compute easing once in JS when possible instead of solving the same curve in every fragment.

| Narrative relationship | Useful geometry |
|---|---|
| Detail becomes subject | Rounded rectangle grows from that object |
| Central idea opens out | Circle or hexagon expands from an anchor |
| Several inputs introduced | A few staggered strips |
| Change in direction | Oblique half-plane |
| Same product, next action | Stable frame with screen push/fade |
| New chapter | Quiet field fade or simple wipe |

Choose a small vocabulary. Original named moves are authored for particular content; random variation weakens that link. Separate headline timing from masking: the source commonly finishes old words near 40% and starts new ones near 60%. Tune to reading density.

Clean temporary masks, clipping, transforms, and opacity on completion/cancellation. Rapid navigation must follow a deliberate policy: finish then move to latest request, or cancel/rebase from a known state. Guard asynchronous callbacks with a generation token. The original settles an in-progress move before starting the next one; the starter has its own latest-request behavior.

The starter now supplies four geometric moves. Its geometry frame contains `kind`, eased `progress`, `center`, `edge`, `line`, `bandEdges` and `softness`. JS computes the values once; SVG-style CSS clip paths and the WebGL uniforms consume that same frame. The outgoing path is the even-odd complement of the incoming path. Do not separately ease, recalculate anchors or round the shader boundary.

| Move | Incoming signed distance / geometry | Useful relationship |
|---|---|---|
| Iris | `radius - length(point - center)` | An object or central idea expands into the next scene |
| Diagonal | `threshold - dot(normal, point)` | A clear change of direction or chapter |
| Shutters | Alternating left/right horizontal bands; JS sends every band's edge | Several inputs or a graphic change of rhythm |
| Ribbon | `halfWidth - abs(dot(normal, point) - centerProjection)` | A strip expands into a new field or gallery |

Positive distance selects the incoming canvas field. Antialias only the narrow boundary; broad per-slide opacity crossfades would undermine the geometric cut. A bright rim and soft wake share the same distance. Check empty/full coverage, intermediate alignment and complement behavior. The bundled durations/build offsets are tunable examples, not a requirement to make every transition equally slow.

## Product continuity and walkthroughs

Recurring devices occupy consistent boxes. The original can carry matched phones between two slides: both renderings share pose/position while screen contents change. For a fresh implementation, match a `data-carry` identity and measure before the crossing. A rotated element's `getBoundingClientRect()` is an axis-aligned envelope, not its actual width/height: interpolating that envelope with zero rotation stretches the object and causes a last-frame snap. Carry the measured center, unrotated border-box size and rotation separately in stage units. For complex 3D poses, use an explicit pose wrapper/contract rather than pretending a rectangle capture preserves the camera.

Use an inert, aria-hidden overlay with source/target copies when crop, corner shape, colors or contents differ. For opaque surfaces, keep a fully covered base beneath the blend: setting source opacity to `1-m` and target opacity to `m` under CSS source-over produces combined alpha `1-m*(1-m)`, so the background leaks through at mid-blend. Blend toward the target styling over an opaque base (or explicitly composite the pair); during the final beat hand ownership back to the real target so the destination's stacking and occlusion take over before overlay removal. Preserve base rotation separately from entrance transforms. Read geometry before transition, not every frame, and deliberately finish/rebase on resize.

Completion, rapid navigation, replay and reduced-motion changes must restore both originals' visibility and remove every overlay. Inspect just before and after handoff; two correct settled screenshots do not establish continuity. Avoid duplicate interactive controls or cloned IDs.

The original mixes native HTML product UI with real screenshots, then overlays tap regions, cropped pieces, and captions. Coordinates are percentages of the screen. A sequence registers wait/tap/push/state-change steps, preloads screen assets, and resets captions and temporary layers when leaving or restarting. Use the user's approved product screenshots; otherwise label the mockup illustrative. Decorative walkthroughs should not perform real product actions.

## Capture and fallback

The original supports direct hashes, held transition time, settled still mode, notes, fullscreen, and filmstrip. The starter supports direct numeric hashes, keyboard/buttons, replay, Play/Pause, `?autoplay=1`, settled `?still=1`, and deterministic `?from=2&t=.75&clean=1#3` captures. `from` and the hash use one-based slide numbers; `t` is seconds into the crossing. Without `from`, a held capture uses the preceding slide. `clean=1` hides controls. Speaker notes remain markup, not a functioning notes panel. Add presenter tools only when needed.

Choose a predecessor, draw by time and inspect start/middle/end. Capture mode holds the clock even during a crossing; still mode completes the entire scene, including decorative reveals. Neither schedules recurring work. The starter exposes readable root `data-*` status for slide, age, progress, transition, renderer and scheduled-frame state.

Keyboard handling should exclude editable targets. It should not blanket-exclude the deck's navigation buttons: arrows, Home/End and replay still work when those controls have focus. Leave Space/Enter to native activation when a button or link is focused. Exercise both focus cases, browser history, interrupted carry and autoplay completion.

From the copied starter directory, run `node tests/runtime-check.cjs` for navigation, carry coverage/landing, scheduling and geometry invariants, and `node tests/world-check.cjs` for palette/profile, uniform, fallback and renderer lifecycle contracts. The latter deliberately exercises unavailable WebGL and may print its fallback message. These tests cannot prove browser layout, CSS clipping or GLSL compilation. Serve the authored copy and inspect those separately. Record which reduced-motion/fallback cases were mocked and which were actually forced in the browser.

If WebGL fails, preserve the message on a plain background. Reduced motion should complete content. Missing decorative images should leave useful text. Report compile/link errors; consider context restoration for prolonged presentations. Browser-check viewport/navigation states rather than inferring correctness from syntax checks.
