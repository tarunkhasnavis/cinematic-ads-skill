# Composition and effect recipes

Use the recipe that expresses the slide's claim. These are explanations and independent implementation patterns, not effects that every deck must display.

## Compose a keynote scene

The source uses large quiet areas, stable alignment, and a few dominant objects. On its 1440 × 810 stage: ordinary heading 84 units with 0.95 line height, hero heading 135, supporting copy 30, labels 21, captions 15. These are reference scale, not mandatory type choices. Fit the user's actual words and check readability at the intended display size.

Start with one focal point and one supporting structure. Useful compositions include a large statement, text/product split, short comparison, central hub with sources, large metric with context, and chapter card. Alternate deliberately; do not turn every slide into equal cards.

For a cinematic launch deck, make scale do some work: a tall photo can fill one side, a selected object can move into a later UI, and a full-bleed frame can close the sequence. Layered paper or a tilted photo strip adds depth when it suits the brand. These are alternatives to a row of equal cards, not an eight-slide formula. Retain some quiet frames so the strongest reveal has contrast.

Write and review the concrete claim before styling; see [copy-and-story.md](copy-and-story.md). Do not add a tagline just to fill open space. Empty space can give the visual or a necessary qualification room to read.

Define ground/ink/muted/accent/surface/hairline tokens, radii, type roles, and easing. Derive shader palettes from the same source. Reserve the accent for meaning or attention; contours should be quieter than labels. Keep recurring objects aligned between related slides. Author the finished composition before its motion.

## Flow diagrams

Use one SVG with the stage viewBox. Draw each connection as a persistent quiet path plus another path of identical geometry for a traveling pulse. Normalize `pathLength` when uniform timing is useful; animate a short dash and a long gap using dash offset.

Sequence sources, shared destination, then consequence. Time a receiving pulse/halo to the connector's arrival. The inspected slide 23 uses this grammar: several inputs converge on one platform and then a downstream object. Negative delays stagger ambient pulses, but activate them after the scene settles.

Do not imply live activity with decorative counts or flows. The source's animated supply example explicitly labels its amounts as illustrative. Preserve that distinction in new decks.

## Metallic surfaces

A card usually needs a restrained broad gradient, a narrow edge/inset highlight, and one occasional crossing light. Keep text outside the strongest highlight. A small angle change and related highlight movement can imply material without heavy blur.

For a coin/disc, isolate a conic-gradient highlight to a thin radial-mask rim. Use a separate translucent diagonal gradient on its face. Start recurring motion after entry, and choose a readable neutral pose under reduced motion. Consistent lighting and clear edges communicate thickness better than large shadows on every object.

## CSS device volume

The inspected kit stacks rounded rectangles at separate z positions inside a perspective container with `transform-style: preserve-3d`. It adds front, back, buttons, screen, and camera pieces. A custom scale unit expresses dimensions once. The glare follows the same yaw variable as the rotation.

```text
scene with perspective
  pose wrapper: translate + rotateX/Y/Z
    rounded edge slices: translateZ + depth shade
    rear surface: negative z, backward-facing
    front surface: positive z, rounded clipping
      screen content
      subtle glare driven by yaw
```

Put clipping/opacity/filter effects on the intended inner surface; some properties flatten a 3D subtree. Use small rotations that preserve screen legibility. Groups should share a camera/parent pose rather than bob independently. An elaborate hardware model is unnecessary when the story is a chart beside it.

Use readable wait/tap/push/caption sequences for product demos. See [architecture-and-motion.md](architecture-and-motion.md) for shared-device transitions and screenshot choreography.

## Fire attached to a reveal

The original reserve scene combines a dimensional CSS/SVG block, a clipped burning edge, a WebGL2 flame pass, and point-sprite embers. Clip and shader share edge position, roughness, and slide time. The block still reveals without WebGL.

To implement independently:

1. Define logical block bounds, depth offset, and progress as a function of slide age.
2. Add small spatial/temporal sine terms to the moving edge. Sample it into the block's clip polygon; send the same parameters to the shader.
3. Form flame tongues from repeating pointed profiles with heights modulated by smooth seeded noise. Lean them as they rise; shade through the chosen accent toward a restrained bright center.
4. Scissor to the event's bounding region. Convert top-origin stage coordinates to bottom-origin framebuffer coordinates consistently.
5. Compute ember positions from index, birth time, lifetime, and age. GPU points or `gl_VertexID` can avoid per-frame particle uploads and support deterministic capture.
6. Keep alpha conventions consistent. Premultiplied RGB pairs with `ONE, ONE_MINUS_SRC_ALPHA`. Guard zero intensity/lifetime and keep `smoothstep` edges ordered; descending coverage is `1 - smoothstep(low, high, x)`.

The source draws one flame triangle and two ember populations of 240 and 70 points. Counts and cyan color are local art direction, not universal defaults. Its shader demonstrates a technique; do not transplant it unexamined.

## Perspective planes and roads

The fork scene projects flat strips into SVG quadrilaterals. For a ground plane tilted away, a scale factor has the form `focal / (focal + depth*sin(tilt))`. Apply it around a shared vanishing point and keep the vertical projection consistent with CSS-transformed labels.

This suffices for roads, bands, slabs, and lane markings on one plane. Derive edges/dashes from common world coordinates. Animate ground distance then project; if constant screen speed is needed, invert projection before choosing the ground distance. Fade near the horizon where features collapse below one pixel. Keep labeled alternatives readable.

## Globe labels

Use the exact projection from [canvas-effects.md](canvas-effects.md) to expose `spot(pointId, time) → [x,y,z]` to HTML labels. Retain point identity as the globe rotates. Choose points well inside the visible hemisphere, account for full label width/height when avoiding collisions, and limit lifetimes. Seed selection for reproducible capture. An illustrative pin should not imply a real customer/activity at that coordinate.

## Diagnose the finish

Inspect start → headline → main object → explanatory connection → finished frame → idle motion. Diagnose hierarchy and timing before adding effects. If the deck feels flat, first increase the scale and continuity of its real visuals, vary the composition, and give the scene boundary a clear shape. If it feels noisy, reduce competing motion or field contrast. Shorten redundant copy while preserving the conditions that make it accurate.

When a deck feels disconnected, check common anchors, shared perspective, matching shader/DOM boundaries, synchronized arrivals, and idle motion beginning after the message is assembled. These choices explain much of the studied deck's finish.
