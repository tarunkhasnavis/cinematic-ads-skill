# Canvas backgrounds, transitions, and a surface-aligned globe

Use this reference when a deck needs brand-matched procedural backgrounds, coordinated shader/DOM transitions, or a dotted globe. These are implementation patterns derived from inspected code, not a requirement to use canvas for every visual. Keep text, UI, and meaningful diagrams in HTML/SVG when that gives better layout and editing. The evidence boundary and original URLs are in [source-findings.md](source-findings.md).

## Coordinate agreement comes before effects

Choose one logical stage size and position every layer against it. The inspected deck uses a 1440 × 810 stage, uniformly scaled into the viewport. A shader draws in physical framebuffer pixels; CSS positions foreground objects in logical stage units.

Pass the stage's physical-pixel offset `(left, top)`, physical pixels per logical unit `scale`, and framebuffer height `height` to the background. For a fragment at `(fragX, fragY)`, whose origin is bottom-left:

```text
stageX = (fragX - left) / scale
stageY = (height - fragY - top) / scale
```

Calculate the DOM transform, framebuffer dimensions, clip boundaries, and these shader parameters from the same layout measurement. Do not independently round the HTML and canvas positions. In a full-bleed mode, stage coordinates outside the nominal rectangle can continue the background; in a framed mode, clip both layers to the same rectangle. Test aspect ratios as well as device-pixel ratios.

## A procedural field can replace many animated shapes

For repeated rings or hexagonal contours, evaluate a scalar field for each pixel instead of creating hundreds of objects. For displacement `(x, y)` from an origin:

```text
circleField = sqrt(x*x + y*y)
hexField = max(abs(x), 0.5*abs(x) + sqrt(3)/2*abs(y))
```

The second field has hexagonal level sets. It is a useful radial measure, not a full Euclidean signed-distance function. Its geometry is what produces consistently aligned vertical and 30° edges.

Turn either field `d` into repeated contours:

```text
phase = d / spacing - direction * (speedInPeriods * clock + transitionAdvance)
cycleDistance = abs(fract(phase) - 0.5)
pixelDistance = cycleDistance / max(fwidth(phase), epsilon)
coverage = 1 - smoothstep(innerEdge, outerEdge, pixelDistance)
```

`fwidth` converts a change in field value into an approximate screen-pixel footprint. This keeps the hairlines readable as the stage scales. Multisample antialiasing alone does not solve thin procedural contours inside a full-screen triangle. Fade line coverage near the origin when a dense knot would distract from a logo or headline.

Separate three kinds of time:

- A continuous clock advances the contour phase without restarting on every slide.
- Per-slide age controls the reveal and the recurring highlight wave.
- Transition progress controls scene replacement and a temporary phase advance.

The observed transition advance moves the pattern through two periods. It creates an impression of forward motion; it is not a 3D camera zoom. If a design needs real enlargement, transform sample coordinates around a chosen anchor instead.

## Give the field a quiet base and a local highlight

Blend the background color toward the slide's ink by line coverage multiplied by a small base strength. Avoid making the entire background equally bright during a transition.

A traveling highlight can use a radial Gaussian:

```text
wavePosition = repeatedWavePhase * travelDistance
wave = exp(-square(d - wavePosition) / widthSquared)
brightness = 1 + boost * max(wave * phaseFade * started, transitionWake)
lineAlpha = coverage * baseStrength * brightness * ambientMultiplier
```

Use `max` rather than addition when the moving wave and transition wake should share one maximum emphasis. Fade a repeating wave before its phase wraps, otherwise the reset can appear as a flash. For an inward wave, define the initial radius and wrap behavior explicitly; merely reversing time changes where the first cycle starts.

A delayed reveal can propagate from the origin independently of the recurring wave:

```text
reveal = smoothstep(0, softness, revealSpeed * (slideAge - delay) - d)
```

This lets a logo arrive first and release the background motion on a later beat.

## Scene profiles learned from the Cashew revision

The independent starter offers rings, organic lobes and grazing flow lines. A small profile controls origin, spacing, squeeze, bend and intensity. Vary these with the composition: a hub can radiate from the shared object; a directional scene can use long currents; a close product view can keep a quieter region behind its copy. Do not assign a different field merely to create arbitrary variety.

Combine a stable base contour with a broader caustic sweep and a finite slide-entry pulse. Keep continuous ambient time separate from scene age so the field does not restart abruptly at every cut. Tune contrast against both actual headings and small qualifiers at final scale. The first Cashew pass was too timid; turning the shader into an almost invisible texture did not deliver the requested cinematic feel. The correction was stronger scene-dependent contrast and coordinated crossings, not maximum brightness everywhere.

Use the same CSS-derived ground/ink/accent palette as the DOM. On a crossing, sample outgoing and incoming profiles with their own ages and blend them by the shared signed boundary. Add an antialiased narrow rim and a soft wake whose intensity fades at the endpoints. Once the crossing is complete, skip evaluation of the outgoing field. Treat profile values and colors as art direction for the target brand, not universal defaults.

## Keep the transition contract small and shared

One full-screen pass can evaluate the outgoing and incoming scenes and composite them. The inspected implementation assembles one shader per transition from common helpers, a small transition body, and a common output stage. A fresh implementation can use a registry or another composition mechanism; preserve the responsibilities rather than its source layout.

| Input | Meaning |
|---|---|
| Stage fit | Framebuffer offset, scale, and height |
| Scene A/B palette | Background and ink for each slide |
| Scene A/B definition | Field kind, intensity, origin, reveal delay |
| Scene A/B age | Time since each slide became active |
| Progress and clock | Transition progress and continuous ambient time |
| Transition parameters | A few geometric values specific to this move |
| Outgoing-present flag | Whether an outgoing scene needs evaluation |

The transition body produces the following outputs:

```text
incomingWeight
samplePositionA, samplePositionB
ambientMultiplier, transitionWake, transitionAdvance
premultipliedEdgeColor, edgeAlpha
```

Then evaluate both scenes at their respective sample positions, blend by `incomingWeight`, and place the premultiplied edge over the result. Do not multiply premultiplied edge RGB by alpha a second time.

For a wipe defined by a signed distance `boundaryDistance` in logical stage units, the same geometry can drive:

```text
incomingWeight = clamp(boundaryDistance * scale + 0.5, 0, 1)
wake = exp(-square(boundaryDistance) / wakeWidthSquared)
edgeCoverage = narrowBand(abs(boundaryDistance) * scale)
```

The DOM layer must receive the same eased progress and boundary geometry in that frame. Text is not automatically part of the canvas composition. A shader-only wipe cannot reveal HTML correctly. Where a visual boundary is difficult to express as a CSS clip, use a coordinated text exit/entrance interval instead of pretending the layers share a mask.

Use the same cubic Bézier curve on both sides. A shader implementation must invert the Bézier x-coordinate before evaluating y; evaluating y at raw progress gives a different curve. The reference solved x with eight Newton iterations. A robust fresh implementation can calculate eased progress once in JavaScript and share it, or use a validated lookup table, when per-pixel solving is unnecessary. Check endpoints and small derivatives.

## Verified values versus tuning choices

These are values found in the inspected deck, not universal defaults. Units are logical stage units unless stated otherwise.

| Parameter | Verified reference value | What changing it affects |
|---|---:|---|
| Logical stage | 1440 × 810 | Composition and scale mapping |
| Contour spacing | 104 | Background density |
| Base line strength | 20/255, about 7.84% | Contrast before slide ambient scaling |
| Normal phase speed | 0.1 periods/second | About 10.4 units/second with that spacing |
| Origin fade interval | 40–150 | Empty space around the origin |
| Highlight cycle | 7.5 seconds | Ambient rhythm |
| Highlight travel | 1800 per cycle | Outward speed of 240 units/second |
| Maximum highlight multiplier | 3.2× | Peak contour emphasis |
| Delayed reveal | 600 units/second, 160-unit soft edge | How the field follows an entrance beat |
| Transition phase advance | Two contour periods | Perceived push during a move |
| Curves | `(0.2,0,0,1)`, `(0.45,0,0.15,1)`, `(0.32,0.72,0,1)` | Ease-out, traveling transition, device-like movement |

For a new deck, first tune field contrast against actual text at final scale, then spacing, then motion. Treat these values as a coherent reference composition rather than a preset to paste into unrelated branding.

## A dotted globe does not require WebGL

The inspected globe uses Canvas2D with custom pixel filling. Choose this approach when dot geometry and antialiasing need precise control and its measured CPU cost is acceptable. A GPU implementation can use the same projection and ellipse math for larger scenes.

### Build geometry once

1. Load independently sourced coastline polygons with appropriate provenance and licensing. Do not copy the reference deck's packed map payload.
2. Rasterize polygons into a flat longitude/latitude mask. An even-odd fill can preserve holes; make its behavior agree with the chosen dataset's polygon topology.
3. Sample latitude rows. Use longitude samples proportional to `cos(latitude)` so rows near the poles contain fewer points. Offset alternating rows by half a sample to approximate hexagonal packing.
4. Keep points whose projected mask alpha exceeds a chosen land threshold.
5. Store unit-sphere coordinates and fixed animation attributes in a typed array. Reuse them between frames and globe instances when appropriate.

The reference uses a 1440 × 720 mask, latitude steps of 1.5°, longitudinal arc spacing of approximately 1.732°, and a dot radius equal to 31% of the arc spacing at globe scale. These are density choices, not required geographic resolution.

Keep randomness deterministic. Precompute each point's reveal offset, color-change offset, twinkle phase, and twinkle speed from a fixed seed. A stable hash of point identity and color epoch can choose its next brand. Sampling fresh randomness during every draw produces flicker instead of designed variation.

### Project points and surface orientation

With longitude difference `delta`, latitude `phi`, and view latitude `phi0`, orthographic coordinates on a unit sphere are:

```text
x = cos(phi) * sin(delta)
y = cos(phi0)*sin(phi) - sin(phi0)*cos(phi)*cos(delta)
z = sin(phi0)*sin(phi) + cos(phi0)*cos(phi)*cos(delta)
screen = center + radius * (x, -y)
```

`z` is both a visibility test and the amount of radial foreshortening. The reference culls at `z < 0.05`, slightly before the exact horizon, avoiding nearly singular dot geometry. Its coordinates have no perspective depth divide.

Do not draw each projected point as a camera-facing circle. A small disc lying on the sphere becomes an ellipse. For pixel offset `v` from the projected dot center, decompose `v` into radial and tangential components relative to the globe center:

```text
ellipseDistance = sqrt(tangential*tangential + radial*radial/(z*z))
```

A radius-`r` dot therefore has tangential radius `r` and radial radius `r*z`. It visibly flattens as it approaches the horizon. At the globe center, use a stable arbitrary radial basis because the ellipse is circular there.

For approximately one-pixel antialiasing, use the local gradient magnitude:

```text
gradientMagnitude = sqrt(tangential*tangential + radial*radial/(z*z*z*z))
                    / max(ellipseDistance, epsilon)
coverage = clamp(0.5 + (r - ellipseDistance) / max(gradientMagnitude, epsilon), 0, 1)
```

Handle the exact dot center as fully covered when appropriate rather than dividing two zeros. This derivative adjustment matters: a fixed softness in ellipse coordinates makes the rim inconsistent as dots flatten.

### Rasterize only the work that matters

```text
reuse or resize one ImageData buffer
clear the buffer
for each visible dot:
    project its center and calculate current radius/color/opacity
    visit only its small pixel bounding box
    skip pixels safely outside the ellipse
    write a prepacked color for pixels safely inside
    evaluate distance and coverage only near the edge
publish the buffer with one putImageData call
draw grid lines and sea behind it
draw the outer outline above it
```

The reference uses a `Uint32Array` view for packed RGBA stores. A portable implementation should verify byte order or use explicit byte writes; do not promote the reference's little-endian assumption into an unconditional guarantee. Also decide how overlapping dots blend: direct pixel replacement is appropriate only when spacing and coverage make that acceptable.

`willReadFrequently: true` is a browser hint suited to the map-mask and pixel-buffer workflow; it does not guarantee a particular allocation or speedup. The reference caps the buffer at 1800 × 1800, reuses allocations, and skips mature-animation draws less than 30 ms apart. That threshold is approximately a 33 fps ceiling, despite a nearby comment calling it thirty frames per second. Benchmark the actual target device before adopting either cap.

### Time the globe as part of the slide

The reference eases an initial longitude offset away over 2.9 seconds while continuing a slow rotation. Points fill over 0.4 seconds each; a slide can reveal one brand group at a time. Subsequent color epochs last 40 seconds, with 0.7-second dips around actual color changes. Seeded sinusoidal variation changes intensity slowly rather than changing point positions.

For a new implementation, choose rotation, reveal groups, and color timing to reinforce the slide's spoken sequence. Keep reduced-motion output stable and complete. Freeze both the shader clock and any CPU animation; shortening CSS keyframes alone will not stop these renderers.

## Focused verification

- At multiple viewport shapes and pixel ratios, a shader boundary and its corresponding DOM boundary meet without a seam; hairlines remain roughly one physical pixel.
- Enter, exit, reverse, and directly jump to a slide. No earlier ambient loop or shader state leaks into the new scene.
- Delayed backgrounds remain quiet until their intended beat. Repeated waves wrap without flashes.
- Globe dots retain their surface orientation at the rim, are absent on the rear hemisphere, and have smooth edges near the center and horizon.
- A paused or reduced-motion frame is a coherent final composition. Hidden slides stop consuming animation work.
- Profile the complete foreground/background composition. A single draw call is not proof of low GPU cost, and a typed array is not proof of low CPU cost.
